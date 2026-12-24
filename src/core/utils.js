'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const HOME = process.env.USERPROFILE || process.env.HOME || os.homedir();

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toLocalDate(ms) {
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toLocalHour(ms) {
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return null;
  return d.getHours();
}

function parseTsMs(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return null;
    if (val > 1e14) return Math.floor(val / 1000);
    if (val > 1e11) return Math.floor(val);
    if (val > 1e8) return Math.floor(val * 1000);
    return null;
  }
  const s = String(val).trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) return parseTsMs(Number(s));
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : null;
}

function emptyBucket() {
  return {
    total: 0,
    net: 0,
    input: 0,
    cacheRead: 0,
    cacheWrite: 0,
    output: 0,
    turns: 0,
  };
}

function addBucket(target, delta) {
  target.total += Number(delta.total) || 0;
  target.net += Number(delta.net) || 0;
  target.input += Number(delta.input) || 0;
  target.cacheRead += Number(delta.cacheRead) || 0;
  target.cacheWrite += Number(delta.cacheWrite) || 0;
  target.output += Number(delta.output) || 0;
  target.turns += Number(delta.turns) || 0;
}

function walkFiles(dir, ext, out = [], maxDepth = 6) {
  if (maxDepth < 0 || !dir || !fs.existsSync(dir)) return out;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      walkFiles(full, ext, out, maxDepth - 1);
    } else if (!ext || e.name.endsWith(ext)) {
      out.push(full);
    }
  }
  return out;
}

function tryParseJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function readTailText(filePath, maxBytes = 131072) {
  let fd;
  try {
    const st = fs.statSync(filePath);
    const len = Math.min(st.size, maxBytes);
    const start = Math.max(0, st.size - len);
    const buf = Buffer.alloc(len);
    fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buf, 0, len, start);
    return buf.toString('utf8');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch {}
    }
  }
}

/**
 * Low-memory streaming line iterator for multi-hundred-MB JSONL logs.
 * Reads in 256KB chunks without allocating the whole file as one string.
 */
function forEachLineSync(filePath, onLine) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const CHUNK = 262144;
    const buf = Buffer.allocUnsafe(CHUNK);
    let leftover = '';
    while (true) {
      const bytesRead = fs.readSync(fd, buf, 0, CHUNK, null);
      if (bytesRead <= 0) break;
      const piece = leftover + buf.toString('utf8', 0, bytesRead);
      let start = 0;
      let nl = piece.indexOf('\n', start);
      while (nl !== -1) {
        const line = nl > start && piece.charCodeAt(nl - 1) === 13
          ? piece.slice(start, nl - 1)
          : piece.slice(start, nl);
        if (line.length > 0) onLine(line);
        start = nl + 1;
        nl = piece.indexOf('\n', start);
      }
      leftover = piece.slice(start);
    }
    if (leftover.length > 0) onLine(leftover);
  } catch {
    // Ignore unreadable/rotated files gracefully
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch {}
    }
  }
}

function mergeRows(list) {
  const map = new Map();
  for (const r of list) {
    if (!r || !r.date || !(r.total > 0)) continue;
    const key = `${r.date}::${r.model || 'unknown'}::${r.hasExactNet === false ? 'est' : 'exact'}`;
    if (!map.has(key)) {
      map.set(key, {
        date: r.date,
        model: r.model || 'unknown',
        ...emptyBucket(),
        hasExactNet: r.hasExactNet !== false,
      });
    }
    addBucket(map.get(key), r);
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function sumRowsTotal(rows) {
  let s = 0;
  for (const r of rows || []) s += Number(r.total) || 0;
  return s;
}

/**
 * Derive a clean, privacy-respecting project name from a working directory path.
 * Never returns full filesystem paths to avoid leaking usernames.
 */
function deriveProjectName(cwd, fallback = 'General') {
  if (!cwd || typeof cwd !== 'string') return fallback;
  const normalized = cwd.replace(/\\/g, '/').replace(/\/+$/, '');
  if (!normalized) return fallback;
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length === 0) return fallback;
  const last = parts[parts.length - 1];
  const generic = new Set(['users', 'home', 'desktop', 'documents', 'downloads', 'projects', 'src', 'work', 'code', 'repos', 'workspace']);
  if (generic.has(last.toLowerCase()) || /^[a-z]:$/i.test(last)) {
    return fallback;
  }
  // Decode Claude Code hyphen-encoded project folders (e.g., C--Users-foo-my-app -> my-app)
  if (/^[A-Za-z]--Users-/.test(last)) {
    const segs = last.split('-').filter(Boolean);
    if (segs.length >= 4) return segs.slice(-2).join('-');
    return fallback;
  }
  return last.slice(0, 40);
}

function sanitizeShortTitle(raw, maxLen = 48) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, '[url]')
    .replace(/[A-Za-z]:\\[^\s]+/g, '[path]')
    .replace(/\/(?:Users|home)\/[^\s]+/g, '[path]')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length > maxLen) s = s.slice(0, maxLen - 1) + '…';
  return s;
}

function computeStreak(sortedDates) {
  if (!sortedDates || sortedDates.length === 0) return { current: 0, longest: 0 };
  const set = new Set(sortedDates);
  const ordered = Array.from(set).sort();

  let longest = 1;
  let run = 1;
  for (let i = 1; i < ordered.length; i++) {
    const prev = Date.parse(ordered[i - 1] + 'T00:00:00Z');
    const cur = Date.parse(ordered[i] + 'T00:00:00Z');
    if (cur - prev === 86400000) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const today = toLocalDate(Date.now());
  const yesterday = toLocalDate(Date.now() - 86400000);
  let anchor = set.has(today) ? today : (set.has(yesterday) ? yesterday : null);
  let current = 0;
  if (anchor) {
    let cursor = Date.parse(anchor + 'T00:00:00Z');
    while (set.has(new Date(cursor).toISOString().slice(0, 10))) {
      current++;
      cursor -= 86400000;
    }
  }
  return { current, longest };
}

module.exports = {
  HOME,
  toLocalDate,
  toLocalHour,
  parseTsMs,
  emptyBucket,
  addBucket,
  walkFiles,
  tryParseJsonFile,
  readTailText,
  forEachLineSync,
  mergeRows,
  sumRowsTotal,
  deriveProjectName,
  sanitizeShortTitle,
  computeStreak,
};

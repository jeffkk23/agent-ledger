'use strict';

const fs = require('fs');
const path = require('path');
const {
  HOME,
  toLocalDate,
  toLocalHour,
  parseTsMs,
  walkFiles,
  tryParseJsonFile,
  forEachLineSync,
  mergeRows,
  deriveProjectName,
  sanitizeShortTitle,
} = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

const SCHEMA_VER = 1;

function formatClaudeModel(raw) {
  if (!raw || typeof raw !== 'string') return 'Claude';
  const m = raw.trim().match(/^claude-(opus|sonnet|haiku)-(\d+)(?:[.-](\d+))?/i);
  if (m) {
    const fam = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
    return m[3] !== undefined ? `Claude ${fam} ${m[2]}.${m[3]}` : `Claude ${fam} ${m[2]}`;
  }
  return raw.trim();
}

function scan(ledger) {
  const projRoot = path.join(HOME, '.claude', 'projects');
  if (!fs.existsSync(projRoot)) return 0;

  const files = walkFiles(projRoot, '.jsonl');
  let scanned = 0;

  for (const file of files) {
    let st;
    try { st = fs.statSync(file); } catch { continue; }
    const relKey = path.relative(projRoot, file).replace(/\\/g, '/');
    const key = `claude::${relKey}`;
    const cached = ledger.sessions[key];
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
      continue;
    }

    const msgMap = new Map();
    let firstTitle = '';
    let cwdHint = '';

    forEachLineSync(file, line => {
      if (!firstTitle && line.length < 131072 && line.includes('"type":"user"')) {
        try {
          const o = JSON.parse(line);
          if (!cwdHint && o.cwd) cwdHint = String(o.cwd);
          const content = o.message && o.message.content;
          if (typeof content === 'string') firstTitle = sanitizeShortTitle(content);
          else if (Array.isArray(content)) {
            const t = content.map(c => (c && c.text) || '').join(' ');
            firstTitle = sanitizeShortTitle(t);
          }
        } catch {}
      }
      if (!line.includes('"usage"')) return;

      let inp = 0, cr = 0, cw = 0, out = 0, modelRaw = 'claude-sonnet', tsRaw = null, mid = '';
      if (line.length > 262144) {
        // Fast tail-window regex fallback for huge lines (e.g. embedded base64 images)
        const uIdx = line.lastIndexOf('"usage"');
        const slice = line.slice(Math.max(0, uIdx - 256), uIdx + 1024);
        inp = Number((slice.match(/"input_tokens"\s*:\s*(\d+)/) || [])[1]) || 0;
        cr = Number((slice.match(/"cache_read_input_tokens"\s*:\s*(\d+)/) || [])[1]) || 0;
        cw = Number((slice.match(/"cache_creation_input_tokens"\s*:\s*(\d+)/) || [])[1]) || 0;
        out = Number((slice.match(/"output_tokens"\s*:\s*(\d+)/) || [])[1]) || 0;
        modelRaw = (line.slice(0, 2048).match(/"model"\s*:\s*"([^"]+)"/) || [])[1] || 'claude-sonnet';
        tsRaw = (line.slice(-512).match(/"timestamp"\s*:\s*"([^"]+)"/) || [])[1] || null;
        mid = (line.slice(0, 1024).match(/"id"\s*:\s*"(msg_[^"]+)"/) || [])[1] || `${tsRaw || ''}-${inp + cr + cw + out}`;
      } else {
        let o;
        try { o = JSON.parse(line); } catch { return; }
        if (!cwdHint && o.cwd) cwdHint = String(o.cwd);
        const msg = o.message || {};
        const u = msg.usage || o.usage;
        if (!u || typeof u !== 'object') return;
        inp = Number(u.input_tokens) || 0;
        cr = Number(u.cache_read_input_tokens) || 0;
        cw = Number(u.cache_creation_input_tokens) || 0;
        out = Number(u.output_tokens) || 0;
        modelRaw = msg.model || 'claude-sonnet';
        tsRaw = o.timestamp;
        mid = msg.id || o.uuid || `${o.timestamp || ''}-${inp + cr + cw + out}`;
      }

      const total = inp + cr + cw + out;
      if (total <= 0) return;

      const prev = msgMap.get(mid);
      if (!prev || total >= prev.total) {
        msgMap.set(mid, {
          ts: parseTsMs(tsRaw) || st.mtimeMs,
          model: formatClaudeModel(modelRaw),
          input: inp,
          cacheRead: cr,
          cacheWrite: cw,
          output: out,
          net: inp + cw + out,
          total,
        });
      }
    });

    const rows = [];
    const hours = new Array(24).fill(0);
    for (const rec of msgMap.values()) {
      const date = toLocalDate(rec.ts);
      if (!date) continue;
      const h = toLocalHour(rec.ts);
      if (h !== null) hours[h] += rec.total;
      rows.push({
        date,
        model: rec.model,
        total: rec.total,
        net: rec.net,
        input: rec.input,
        cacheRead: rec.cacheRead,
        cacheWrite: rec.cacheWrite,
        output: rec.output,
        turns: 1,
        hasExactNet: true,
      });
    }

    if (rows.length > 0) {
      const project = deriveProjectName(cwdHint || path.dirname(file), 'General');
      upsertSessionMonotonic(ledger, key, {
        platform: 'claude',
        schemaVer: SCHEMA_VER,
        mtimeMs: st.mtimeMs,
        size: st.size,
        project,
        title: firstTitle || 'Claude Code session',
        hours,
        rows: mergeRows(rows),
      });
      scanned++;
    }
  }
  return scanned;
}

function readQuota(nowMs) {
  const qPath = path.join(HOME, '.claude', 'statusline_rate_limits.json');
  const obj = tryParseJsonFile(qPath);
  if (!obj || !obj.rate_limits) {
    return { id: 'claude', name: 'Claude Code', available: false };
  }
  const rl = obj.rate_limits;
  const fh = rl.five_hour || {};
  const sd = rl.seven_day || {};
  const fhUsed = Number(fh.used_percentage);
  const sdUsed = Number(sd.used_percentage);
  return {
    id: 'claude',
    name: 'Claude Code',
    model: formatClaudeModel(obj.model || ''),
    available: true,
    updatedAtMs: parseTsMs(obj.at) || null,
    fiveHour: Number.isFinite(fhUsed) ? {
      usedPct: Math.round(fhUsed * 10) / 10,
      remainingPct: Math.max(0, Math.round((100 - fhUsed) * 10) / 10),
      resetAtMs: parseTsMs(fh.resets_at),
    } : null,
    weekly: Number.isFinite(sdUsed) ? {
      usedPct: Math.round(sdUsed * 10) / 10,
      remainingPct: Math.max(0, Math.round((100 - sdUsed) * 10) / 10),
      resetAtMs: parseTsMs(sd.resets_at),
    } : null,
  };
}

module.exports = { id: 'claude', name: 'Claude Code', scan, readQuota };

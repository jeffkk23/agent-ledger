'use strict';

const fs = require('fs');
const path = require('path');
const {
  HOME,
  toLocalDate,
  toLocalHour,
  parseTsMs,
  walkFiles,
  forEachLineSync,
  mergeRows,
  deriveProjectName,
  sanitizeShortTitle,
} = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

const SCHEMA_VER = 1;

/**
 * Lightweight read-only scanners for additional coding agents that emit JSONL usage records:
 * - OpenCode (~/.local/share/opencode/storage or ~/.opencode)
 * - WorkBuddy (~/.workbuddy/projects)
 */
function scanJsonlUsageDir(ledger, platform, rootDir, defaultModel) {
  if (!fs.existsSync(rootDir)) return 0;
  const files = walkFiles(rootDir, '.jsonl');
  let scanned = 0;

  for (const file of files) {
    let st;
    try { st = fs.statSync(file); } catch { continue; }
    const key = `${platform}::${path.relative(rootDir, file).replace(/\\/g, '/')}`;
    const cached = ledger.sessions[key];
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
      continue;
    }

    const rows = [];
    const hours = new Array(24).fill(0);
    let firstTitle = '';

    forEachLineSync(file, line => {
      if (line.length > 262144 || !line.includes('tokens')) return;
      let o;
      try { o = JSON.parse(line); } catch { return; }
      const u = (o.message && o.message.usage) || o.usage || o.tokens;
      if (!u || typeof u !== 'object') return;

      const inp = Number(u.input_tokens ?? u.input ?? u.prompt_tokens) || 0;
      const cr = Number(u.cache_read_input_tokens ?? u.cacheRead ?? 0) || 0;
      const cw = Number(u.cache_creation_input_tokens ?? u.cacheWrite ?? 0) || 0;
      const out = Number(u.output_tokens ?? u.output ?? u.completion_tokens) || 0;
      const total = inp + cr + cw + out;
      if (total <= 0) return;

      if (!firstTitle && o.title) firstTitle = sanitizeShortTitle(String(o.title));
      const ts = parseTsMs(o.timestamp || o.createdAt) || st.mtimeMs;
      const date = toLocalDate(ts);
      if (!date) return;
      const h = toLocalHour(ts);
      if (h !== null) hours[h] += total;

      rows.push({
        date,
        model: (o.message && o.message.model) || o.model || defaultModel,
        input: inp,
        cacheRead: cr,
        cacheWrite: cw,
        output: out,
        net: inp + cw + out,
        total,
        turns: 1,
        hasExactNet: true,
      });
    });

    if (rows.length > 0) {
      upsertSessionMonotonic(ledger, key, {
        platform,
        schemaVer: SCHEMA_VER,
        mtimeMs: st.mtimeMs,
        size: st.size,
        project: deriveProjectName(path.dirname(file), 'General'),
        title: firstTitle || `${defaultModel} session`,
        hours,
        rows: mergeRows(rows),
      });
      scanned++;
    }
  }
  return scanned;
}

function scan(ledger) {
  let total = 0;
  total += scanJsonlUsageDir(ledger, 'opencode', path.join(HOME, '.local', 'share', 'opencode'), 'OpenCode');
  total += scanJsonlUsageDir(ledger, 'opencode', path.join(HOME, '.opencode'), 'OpenCode');
  total += scanJsonlUsageDir(ledger, 'workbuddy', path.join(HOME, '.workbuddy', 'projects'), 'WorkBuddy');
  return total;
}

module.exports = { id: 'extra', name: 'OpenCode / WorkBuddy', scan };

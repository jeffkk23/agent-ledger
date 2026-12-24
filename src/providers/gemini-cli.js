'use strict';

const fs = require('fs');
const path = require('path');
const {
  HOME,
  toLocalDate,
  toLocalHour,
  parseTsMs,
  walkFiles,
  mergeRows,
  sanitizeShortTitle,
} = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

const SCHEMA_VER = 1;

/**
 * Read-only scanner for official Google Gemini CLI session logs:
 * ~/.gemini/tmp/<projectHash>/chats/session-*.json
 */
function scan(ledger) {
  const root = path.join(HOME, '.gemini', 'tmp');
  if (!fs.existsSync(root)) return 0;

  const files = walkFiles(root, '.json').filter(f => path.basename(f).startsWith('session-'));
  let scanned = 0;

  for (const file of files) {
    let st;
    try { st = fs.statSync(file); } catch { continue; }
    if (st.size > 30 * 1024 * 1024) continue;

    const key = `gemini-cli::${path.relative(root, file).replace(/\\/g, '/')}`;
    const cached = ledger.sessions[key];
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
      continue;
    }

    let obj;
    try { obj = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
    const messages = Array.isArray(obj && obj.messages) ? obj.messages : [];
    if (messages.length === 0) continue;

    const rows = [];
    const hours = new Array(24).fill(0);

    for (const m of messages) {
      if (!m || typeof m !== 'object') continue;
      const tk = m.tokens;
      if (!tk || typeof tk !== 'object') continue;

      const rawIn = Number(tk.input) || 0;
      const cachedTok = Number(tk.cached) || 0;
      const out = (Number(tk.output) || 0) + (Number(tk.thoughts) || 0);
      const netIn = Math.max(0, rawIn >= cachedTok ? rawIn - cachedTok : rawIn);
      const total = netIn + cachedTok + out;
      if (total <= 0) continue;

      const ts = parseTsMs(m.timestamp || obj.lastUpdated || obj.startTime) || st.mtimeMs;
      const date = toLocalDate(ts);
      if (!date) continue;
      const h = toLocalHour(ts);
      if (h !== null) hours[h] += total;

      rows.push({
        date,
        model: m.model || 'Gemini CLI',
        input: netIn,
        cacheRead: cachedTok,
        cacheWrite: 0,
        output: out,
        net: netIn + out,
        total,
        turns: 1,
        hasExactNet: true,
      });
    }

    if (rows.length > 0) {
      upsertSessionMonotonic(ledger, key, {
        platform: 'gemini-cli',
        schemaVer: SCHEMA_VER,
        mtimeMs: st.mtimeMs,
        size: st.size,
        project: 'Gemini CLI',
        title: 'Gemini CLI session',
        hours,
        rows: mergeRows(rows),
      });
      scanned++;
    }
  }
  return scanned;
}

module.exports = { id: 'gemini-cli', name: 'Gemini CLI', scan };

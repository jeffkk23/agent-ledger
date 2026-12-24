'use strict';

const fs = require('fs');
const path = require('path');
const {
  HOME,
  toLocalDate,
  toLocalHour,
  parseTsMs,
  walkFiles,
  readTailText,
  forEachLineSync,
  mergeRows,
  deriveProjectName,
  sanitizeShortTitle,
} = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

const SCHEMA_VER = 1;

function formatCodexModel(raw) {
  if (!raw || typeof raw !== 'string') return 'Codex GPT';
  const parts = raw.trim().split('-').filter(Boolean);
  if (parts.length >= 2 && parts[0].toLowerCase() === 'gpt') {
    return `GPT-${parts[1]}${parts.length > 2 ? ' ' + parts.slice(2).map(p => p[0].toUpperCase() + p.slice(1)).join(' ') : ''}`;
  }
  return raw.trim();
}

function scan(ledger) {
  const sessRoot = path.join(HOME, '.codex', 'sessions');
  const coveredThreadIds = new Set();
  let scanned = 0;

  if (fs.existsSync(sessRoot)) {
    const files = walkFiles(sessRoot, '.jsonl');
    for (const file of files) {
      let st;
      try { st = fs.statSync(file); } catch { continue; }
      const base = path.basename(file, '.jsonl');
      const idMatch = base.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
      const tid = idMatch ? idMatch[1].toLowerCase() : base;
      coveredThreadIds.add(tid);
      const key = `codex::${tid}`;
      const cached = ledger.sessions[key];
      if (cached && cached.source === 'jsonl' && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
        continue;
      }

      let model = 'Codex GPT';
      let cwdHint = '';
      let prevTot = null;
      const rows = [];
      const hours = new Array(24).fill(0);

      forEachLineSync(file, line => {
        if (line.length < 131072 && line.includes('turn_context')) {
          try {
            const o = JSON.parse(line);
            if (o.payload && o.payload.model) model = formatCodexModel(o.payload.model);
            if (!cwdHint && o.payload && o.payload.cwd) cwdHint = String(o.payload.cwd);
          } catch {}
        }
        if (!line.includes('token_count')) return;
        let o;
        try { o = JSON.parse(line); } catch { return; }
        if (!o.payload || o.payload.type !== 'token_count' || !o.payload.info) return;
        const tot = o.payload.info.total_token_usage;
        if (!tot) return;

        const curIn = Number(tot.input_tokens) || 0;
        const curCached = Number(tot.cached_input_tokens) || 0;
        const curOut = Number(tot.output_tokens) || 0;
        const curTotal = Number(tot.total_tokens) || (curIn + curOut);

        const dIn = prevTot ? Math.max(0, curIn - prevTot.in) : curIn;
        const dCached = prevTot ? Math.max(0, curCached - prevTot.cached) : curCached;
        const dOut = prevTot ? Math.max(0, curOut - prevTot.out) : curOut;
        const dTotal = prevTot ? Math.max(0, curTotal - prevTot.total) : curTotal;
        prevTot = { in: curIn, cached: curCached, out: curOut, total: curTotal };
        if (dTotal <= 0) return;

        const ts = parseTsMs(o.timestamp) || st.mtimeMs;
        const date = toLocalDate(ts);
        if (!date) return;
        const h = toLocalHour(ts);
        if (h !== null) hours[h] += dTotal;

        const netInput = Math.max(0, dIn - dCached);
        rows.push({
          date,
          model,
          total: dTotal,
          net: netInput + dOut,
          input: netInput,
          cacheRead: dCached,
          cacheWrite: Number(tot.cache_write_input_tokens) || 0,
          output: dOut,
          turns: 1,
          hasExactNet: true,
        });
      });

      if (rows.length > 0) {
        upsertSessionMonotonic(ledger, key, {
          platform: 'codex',
          source: 'jsonl',
          schemaVer: SCHEMA_VER,
          mtimeMs: st.mtimeMs,
          size: st.size,
          project: deriveProjectName(cwdHint, 'General'),
          title: `Codex (${model})`,
          hours,
          rows: mergeRows(rows),
        });
        scanned++;
      }
    }
  }

  // Read-only fallback into ~/.codex/state_5.sqlite for archived/pruned threads (Node >= 22 built-in)
  const dbPath = path.join(HOME, '.codex', 'state_5.sqlite');
  let DatabaseSync = null;
  try { ({ DatabaseSync } = require('node:sqlite')); } catch {}
  if (DatabaseSync && fs.existsSync(dbPath)) {
    let db;
    try {
      db = new DatabaseSync(dbPath, { readOnly: true });
      const threads = db.prepare('SELECT id, title, first_user_message, cwd, tokens_used, created_at, updated_at FROM threads WHERE tokens_used > 0').all();
      for (const r of threads) {
        const tid = String(r.id || '').toLowerCase();
        if (!tid || coveredThreadIds.has(tid)) continue;
        const key = `codex::${tid}`;
        if (ledger.sessions[key] && ledger.sessions[key].source === 'jsonl') continue;
        const tok = Number(r.tokens_used) || 0;
        const ts = parseTsMs(r.updated_at || r.created_at);
        const date = toLocalDate(ts);
        if (tok <= 0 || !date) continue;
        upsertSessionMonotonic(ledger, key, {
          platform: 'codex',
          source: 'sqlite',
          schemaVer: SCHEMA_VER,
          project: deriveProjectName(r.cwd || '', 'General'),
          title: 'Codex archived thread',
          hours: new Array(24).fill(0),
          rows: [{
            date,
            model: 'Codex GPT (archived)',
            total: tok,
            net: 0,
            input: 0,
            cacheRead: 0,
            cacheWrite: 0,
            output: 0,
            turns: 1,
            hasExactNet: false,
          }],
        });
        scanned++;
      }
    } catch {
      // Ignore sqlite lock/schema mismatch gracefully
    } finally {
      try { if (db) db.close(); } catch {}
    }
  }

  return scanned;
}

function readQuota() {
  const sessRoot = path.join(HOME, '.codex', 'sessions');
  if (!fs.existsSync(sessRoot)) return { id: 'codex', name: 'OpenAI Codex', available: false };

  const files = walkFiles(sessRoot, '.jsonl')
    .map(f => { try { return { f, mt: fs.statSync(f).mtimeMs }; } catch { return null; } })
    .filter(Boolean)
    .sort((a, b) => b.mt - a.mt)
    .slice(0, 4);

  for (const item of files) {
    const tail = readTailText(item.f, 131072);
    const lines = tail.split(/\r?\n/).reverse();
    for (const line of lines) {
      if (!line.includes('rate_limits')) continue;
      try {
        const o = JSON.parse(line);
        const rl = o.payload && o.payload.rate_limits;
        if (!rl) continue;
        const p = rl.primary || {};
        const s = rl.secondary || {};
        const pUsed = Number(p.used_percent);
        const sUsed = Number(s.used_percent);
        return {
          id: 'codex',
          name: 'OpenAI Codex',
          available: true,
          updatedAtMs: parseTsMs(o.timestamp) || item.mt,
          fiveHour: Number.isFinite(pUsed) ? {
            usedPct: Math.round(pUsed * 10) / 10,
            remainingPct: Math.max(0, Math.round((100 - pUsed) * 10) / 10),
            resetAtMs: parseTsMs(p.resets_at),
          } : null,
          weekly: Number.isFinite(sUsed) ? {
            usedPct: Math.round(sUsed * 10) / 10,
            remainingPct: Math.max(0, Math.round((100 - sUsed) * 10) / 10),
            resetAtMs: parseTsMs(s.resets_at),
          } : null,
        };
      } catch {}
    }
  }
  return { id: 'codex', name: 'OpenAI Codex', available: false };
}

module.exports = { id: 'codex', name: 'OpenAI Codex', scan, readQuota };

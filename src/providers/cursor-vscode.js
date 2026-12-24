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

function getAppDataRoots() {
  const roots = [];
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(HOME, 'AppData', 'Roaming');
    roots.push(
      { ide: 'Cursor', dir: path.join(appData, 'Cursor', 'User', 'globalStorage') },
      { ide: 'VS Code', dir: path.join(appData, 'Code', 'User', 'globalStorage') },
      { ide: 'Windsurf', dir: path.join(appData, 'Windsurf', 'User', 'globalStorage') }
    );
  } else if (process.platform === 'darwin') {
    const appSup = path.join(HOME, 'Library', 'Application Support');
    roots.push(
      { ide: 'Cursor', dir: path.join(appSup, 'Cursor', 'User', 'globalStorage') },
      { ide: 'VS Code', dir: path.join(appSup, 'Code', 'User', 'globalStorage') },
      { ide: 'Windsurf', dir: path.join(appSup, 'Windsurf', 'User', 'globalStorage') }
    );
  } else {
    const cfg = process.env.XDG_CONFIG_HOME || path.join(HOME, '.config');
    roots.push(
      { ide: 'Cursor', dir: path.join(cfg, 'Cursor', 'User', 'globalStorage') },
      { ide: 'VS Code', dir: path.join(cfg, 'Code', 'User', 'globalStorage') },
      { ide: 'Windsurf', dir: path.join(cfg, 'Windsurf', 'User', 'globalStorage') }
    );
  }
  return roots;
}

/**
 * Scan Cline / Roo Code task logs inside VS Code / Cursor / Windsurf globalStorage.
 * Parses `ui_messages.json` api_req_started records which store exact token counts.
 */
function scanClineAndRoo(ledger) {
  let scanned = 0;
  const extensions = [
    { extId: 'saoudrizwan.claude-dev', platform: 'cline', label: 'Cline' },
    { extId: 'rooveterinaryinc.roo-cline', platform: 'cline', label: 'Roo Code' },
  ];

  for (const root of getAppDataRoots()) {
    for (const ext of extensions) {
      const tasksDir = path.join(root.dir, ext.extId, 'tasks');
      if (!fs.existsSync(tasksDir)) continue;
      let taskIds;
      try { taskIds = fs.readdirSync(tasksDir); } catch { continue; }

      for (const tid of taskIds) {
        const uiPath = path.join(tasksDir, tid, 'ui_messages.json');
        if (!fs.existsSync(uiPath)) continue;
        let st;
        try { st = fs.statSync(uiPath); } catch { continue; }

        const key = `${ext.platform}::${ext.extId}::${tid}`;
        const cached = ledger.sessions[key];
        if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
          continue;
        }

        let msgs;
        try {
          if (st.size > 25 * 1024 * 1024) continue;
          msgs = JSON.parse(fs.readFileSync(uiPath, 'utf8'));
        } catch { continue; }
        if (!Array.isArray(msgs)) continue;

        const rows = [];
        const hours = new Array(24).fill(0);

        for (const m of msgs) {
          if (!m || typeof m !== 'object') continue;
          if (m.say !== 'api_req_started' || typeof m.text !== 'string') continue;
          let info;
          try { info = JSON.parse(m.text); } catch { continue; }
          const inp = Number(info.tokensIn) || 0;
          const out = Number(info.tokensOut) || 0;
          const cw = Number(info.cacheWrites) || 0;
          const cr = Number(info.cacheReads) || 0;
          const total = inp + out + cw + cr;
          if (total <= 0) continue;

          const ts = parseTsMs(m.ts) || st.mtimeMs;
          const date = toLocalDate(ts);
          if (!date) continue;
          const h = toLocalHour(ts);
          if (h !== null) hours[h] += total;

          rows.push({
            date,
            model: info.model || `${ext.label} Model`,
            input: inp,
            cacheRead: cr,
            cacheWrite: cw,
            output: out,
            net: inp + cw + out,
            total,
            turns: 1,
            hasExactNet: true,
          });
        }

        if (rows.length > 0) {
          upsertSessionMonotonic(ledger, key, {
            platform: 'cline',
            schemaVer: SCHEMA_VER,
            mtimeMs: st.mtimeMs,
            size: st.size,
            project: ext.label,
            title: `${ext.label} task`,
            hours,
            rows: mergeRows(rows),
          });
          scanned++;
        }
      }
    }
  }
  return scanned;
}

/**
 * Scan Cursor local state.vscdb (read-only via Node >= 22 built-in `node:sqlite`)
 * plus `~/.cursor` JSONL usage logs if present. Gracefully skips on Node < 22 without crashing.
 */
function scanCursor(ledger) {
  let scanned = 0;

  // 1. Optional read-only SQLite scan of Cursor's state.vscdb (bubble/composer token stats)
  let DatabaseSync = null;
  try { ({ DatabaseSync } = require('node:sqlite')); } catch {}

  if (DatabaseSync) {
    const cursorRoot = getAppDataRoots().find(r => r.ide === 'Cursor');
    const vscdb = cursorRoot ? path.join(cursorRoot.dir, 'state.vscdb') : null;
    if (vscdb && fs.existsSync(vscdb)) {
      let st;
      try { st = fs.statSync(vscdb); } catch {}
      const key = 'cursor::state_vscdb';
      const cached = ledger.sessions[key];
      if (st && (!cached || cached.mtimeMs !== st.mtimeMs || cached.size !== st.size || cached.schemaVer !== SCHEMA_VER)) {
        let db;
        try {
          db = new DatabaseSync(vscdb, { readOnly: true });
          const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('cursorDiskKV','ItemTable')").all();
          const rows = [];
          const hours = new Array(24).fill(0);

          if (tables.some(t => t.name === 'cursorDiskKV')) {
            const stmt = db.prepare("SELECT key, value FROM cursorDiskKV WHERE key LIKE 'bubbleId:%' AND value LIKE '%tokenCount%' LIMIT 4000");
            for (const rec of stmt.iterate()) {
              if (!rec || !rec.value) continue;
              let o;
              try { o = JSON.parse(String(rec.value)); } catch { continue; }
              const tc = o.tokenCount;
              if (!tc || typeof tc !== 'object') continue;
              const inp = Number(tc.inputTokens) || 0;
              const out = Number(tc.outputTokens) || 0;
              const total = inp + out;
              if (total <= 0) continue;
              const ts = parseTsMs(o.createdAt || o.timestamp) || st.mtimeMs;
              const date = toLocalDate(ts);
              if (!date) continue;
              const h = toLocalHour(ts);
              if (h !== null) hours[h] += total;
              rows.push({
                date,
                model: (o.modelInfo && o.modelInfo.modelName) || o.model || 'Cursor Agent',
                input: inp,
                cacheRead: 0,
                cacheWrite: 0,
                output: out,
                net: total,
                total,
                turns: 1,
                hasExactNet: true,
              });
            }
          }

          if (rows.length > 0) {
            upsertSessionMonotonic(ledger, key, {
              platform: 'cursor',
              schemaVer: SCHEMA_VER,
              mtimeMs: st.mtimeMs,
              size: st.size,
              project: 'Cursor IDE',
              title: 'Cursor Composer & Chat',
              hours,
              rows: mergeRows(rows),
            });
            scanned++;
          }
        } catch {
          // Ignore locked or incompatible SQLite versions gracefully
        } finally {
          try { if (db) db.close(); } catch {}
        }
      }
    }
  }

  // 2. Also scan ~/.cursor/projects/**/*.jsonl (Cursor CLI / agent transcripts)
  const cursorCliRoot = path.join(HOME, '.cursor', 'projects');
  if (fs.existsSync(cursorCliRoot)) {
    const files = walkFiles(cursorCliRoot, '.jsonl');
    for (const file of files) {
      let st;
      try { st = fs.statSync(file); } catch { continue; }
      const key = `cursor::cli::${path.relative(cursorCliRoot, file).replace(/\\/g, '/')}`;
      const cached = ledger.sessions[key];
      if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) continue;

      const rows = [];
      const hours = new Array(24).fill(0);
      forEachLineSync(file, line => {
        if (line.length > 262144 || (!line.includes('input_tokens') && !line.includes('inputTokens'))) return;
        let o;
        try { o = JSON.parse(line); } catch { return; }
        const u = (o.message && o.message.usage) || o.usage || o.tokenCount;
        if (!u || typeof u !== 'object') return;
        const inp = Number(u.input_tokens ?? u.inputTokens) || 0;
        const cr = Number(u.cache_read_input_tokens ?? u.cacheReadTokens) || 0;
        const cw = Number(u.cache_creation_input_tokens ?? u.cacheWriteTokens) || 0;
        const out = Number(u.output_tokens ?? u.outputTokens) || 0;
        const total = inp + cr + cw + out;
        if (total <= 0) return;
        const ts = parseTsMs(o.timestamp || o.createdAt) || st.mtimeMs;
        const date = toLocalDate(ts);
        if (!date) return;
        const h = toLocalHour(ts);
        if (h !== null) hours[h] += total;
        rows.push({
          date,
          model: (o.message && o.message.model) || o.model || 'Cursor Agent',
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
          platform: 'cursor',
          schemaVer: SCHEMA_VER,
          mtimeMs: st.mtimeMs,
          size: st.size,
          project: deriveProjectName(path.dirname(file), 'Cursor IDE'),
          title: 'Cursor Agent session',
          hours,
          rows: mergeRows(rows),
        });
        scanned++;
      }
    }
  }

  return scanned;
}

function scan(ledger) {
  return scanCursor(ledger) + scanClineAndRoo(ledger);
}

module.exports = { id: 'cursor-vscode', name: 'Cursor / Cline / Roo Code', scan };

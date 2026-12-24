'use strict';

const fs = require('fs');
const path = require('path');
const { HOME, toLocalDate, walkFiles, mergeRows } = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

const SCHEMA_VER = 1;

const RE_TS = /^\[(\d{4}-\d{2}-\d{2})[ T](\d{2}):/;
const RE_MODEL = /"model"\s*:\s*"([^"]+)"/;
const RE_PT = /"prompt_tokens"\s*:\s*(\d+)/;
const RE_CT = /"completion_tokens"\s*:\s*(\d+)/;
const RE_IT = /"input_tokens"\s*:\s*(\d+)/;
const RE_OT = /"output_tokens"\s*:\s*(\d+)/;
const RE_CR = /"cache_read_input_tokens"\s*:\s*(\d+)/;
const RE_CC = /"cache_creation_input_tokens"\s*:\s*(\d+)/;

/**
 * Deduplicates LM Studio cache-read double-counting:
 * LM Studio's Anthropic-compatible logs report `input_tokens` inclusive of `cache_read_input_tokens`.
 */
function normalizeLmStudioUsage(inp, cr, cw, out) {
  const netIn = (cr > 0 && inp >= cr) ? (inp - cr) : inp;
  return {
    input: netIn,
    cacheRead: cr,
    cacheWrite: cw,
    output: out,
    net: netIn + cw + out,
    total: netIn + cr + cw + out,
  };
}

function scanLmStudio(ledger) {
  const logRoots = [
    path.join(HOME, '.lmstudio', 'server-logs'),
    path.join(HOME, '.cache', 'lm-studio', 'server-logs'),
  ];
  let scanned = 0;

  for (const root of logRoots) {
    if (!fs.existsSync(root)) continue;
    const files = walkFiles(root, '.log');
    for (const file of files) {
      let st;
      try { st = fs.statSync(file); } catch { continue; }
      const key = `local::lmstudio::${path.basename(file)}`;
      const cached = ledger.sessions[key];
      if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
        continue;
      }

      let raw;
      try { raw = fs.readFileSync(file, 'utf8'); } catch { continue; }
      const rows = [];
      const hours = new Array(24).fill(0);
      let lastDate = toLocalDate(st.mtimeMs);
      let lastHour = 12;
      let lastModel = 'LM Studio Local';

      for (const line of raw.split(/\r?\n/)) {
        if (!line) continue;
        const tsM = line.match(RE_TS);
        if (tsM) {
          lastDate = tsM[1];
          lastHour = Number(tsM[2]) || 0;
        }
        const mM = line.match(RE_MODEL);
        if (mM) lastModel = mM[1];

        const ptM = line.match(RE_PT) || line.match(RE_IT);
        const ctM = line.match(RE_CT) || line.match(RE_OT);
        if (!ptM && !ctM) continue;

        const inp = ptM ? Number(ptM[1]) : 0;
        const out = ctM ? Number(ctM[1]) : 0;
        const crM = line.match(RE_CR);
        const ccM = line.match(RE_CC);
        const norm = normalizeLmStudioUsage(inp, crM ? Number(crM[1]) : 0, ccM ? Number(ccM[1]) : 0, out);
        if (norm.total <= 0) continue;

        hours[lastHour] += norm.total;
        rows.push({
          date: lastDate,
          model: `${lastModel} (LM Studio)`,
          ...norm,
          turns: 1,
          hasExactNet: true,
        });
      }

      if (rows.length > 0) {
        upsertSessionMonotonic(ledger, key, {
          platform: 'local',
          schemaVer: SCHEMA_VER,
          mtimeMs: st.mtimeMs,
          size: st.size,
          project: 'Local Inference',
          title: `LM Studio (${path.basename(file)})`,
          hours,
          rows: mergeRows(rows),
        });
        scanned++;
      }
    }
  }
  return scanned;
}

function scanOllama(ledger) {
  const candidates = [
    path.join(HOME, '.ollama', 'logs', 'server.log'),
    path.join(process.env.LOCALAPPDATA || '', 'Ollama', 'server.log'),
  ];
  let scanned = 0;

  for (const file of candidates) {
    if (!file || !fs.existsSync(file)) continue;
    let st;
    try { st = fs.statSync(file); } catch { continue; }
    const key = `local::ollama::${path.basename(path.dirname(file))}`;
    const cached = ledger.sessions[key];
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
      continue;
    }

    let raw;
    try { raw = fs.readFileSync(file, 'utf8'); } catch { continue; }
    const rows = [];
    const hours = new Array(24).fill(0);

    for (const line of raw.split(/\r?\n/)) {
      if (!line.includes('prompt_eval_count') && !line.includes('eval_count')) continue;
      const pM = line.match(/prompt_eval_count[=:]\s*(\d+)/);
      const eM = line.match(/eval_count[=:]\s*(\d+)/);
      const inp = pM ? Number(pM[1]) : 0;
      const out = eM ? Number(eM[1]) : 0;
      const total = inp + out;
      if (total <= 0) continue;

      const dM = line.match(/(\d{4}-\d{2}-\d{2})[T ](\d{2})/);
      const date = dM ? dM[1] : toLocalDate(st.mtimeMs);
      const hour = dM ? Number(dM[2]) : 12;
      const mM = line.match(/model[=:]\s*"?([A-Za-z0-9._:/-]+)"?/);
      hours[hour] += total;
      rows.push({
        date,
        model: `${mM ? mM[1] : 'Ollama Local'} (Ollama)`,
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

    if (rows.length > 0) {
      upsertSessionMonotonic(ledger, key, {
        platform: 'local',
        schemaVer: SCHEMA_VER,
        mtimeMs: st.mtimeMs,
        size: st.size,
        project: 'Local Inference',
        title: 'Ollama local server',
        hours,
        rows: mergeRows(rows),
      });
      scanned++;
    }
  }
  return scanned;
}

function scan(ledger) {
  return scanLmStudio(ledger) + scanOllama(ledger);
}

module.exports = {
  id: 'local',
  name: 'Local LLMs (LM Studio / Ollama)',
  scan,
  normalizeLmStudioUsage,
};

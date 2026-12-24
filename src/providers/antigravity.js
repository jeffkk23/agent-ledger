'use strict';

const fs = require('fs');
const path = require('path');
const {
  HOME,
  toLocalDate,
  toLocalHour,
  parseTsMs,
  tryParseJsonFile,
  forEachLineSync,
  mergeRows,
  sanitizeShortTitle,
} = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

const SCHEMA_VER = 1;

function formatGeminiModel(raw) {
  if (!raw || typeof raw !== 'string') return 'Gemini';
  const s = raw.trim();
  if (/\s/.test(s)) return s;
  if (s.toLowerCase().startsWith('gemini-')) {
    return s.split('-').map((p, i) => (i === 0 ? 'Gemini' : /^\d/.test(p) ? p : p[0].toUpperCase() + p.slice(1))).join(' ');
  }
  return s;
}

function readPricingMap() {
  const map = new Map();
  const plPath = path.join(HOME, '.gemini', 'antigravity', 'pricing_ledger_v1.json');
  const obj = tryParseJsonFile(plPath);
  if (!obj || !obj.calls) return map;
  for (const [id, rec] of Object.entries(obj.calls)) {
    const m = rec && (rec.model || rec.modelLabel);
    if (m) map.set(id, formatGeminiModel(String(m)));
  }
  return map;
}

function scan(ledger) {
  let scanned = 0;
  let pricingMap = null;

  for (const subDir of ['antigravity-cli', 'antigravity']) {
    const brainRoot = path.join(HOME, '.gemini', subDir, 'brain');
    if (!fs.existsSync(brainRoot)) continue;
    let convs;
    try { convs = fs.readdirSync(brainRoot); } catch { continue; }

    for (const convId of convs) {
      const tp = path.join(brainRoot, convId, '.system_generated', 'logs', 'transcript.jsonl');
      if (!fs.existsSync(tp)) continue;
      let st;
      try { st = fs.statSync(tp); } catch { continue; }

      const key = `antigravity::${convId}`;
      const cached = ledger.sessions[key];
      if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.schemaVer === SCHEMA_VER) {
        continue;
      }
      if (!pricingMap) pricingMap = readPricingMap();

      const seenSteps = new Set();
      const rows = [];
      const hours = new Array(24).fill(0);
      let firstTitle = '';
      let lastModel = 'Gemini';

      forEachLineSync(tp, line => {
        if (!firstTitle && line.length < 131072 && line.includes('USER_INPUT')) {
          try {
            const o = JSON.parse(line);
            const txt = o.userInput && (o.userInput.userResponse || o.userInput.text);
            if (txt) firstTitle = sanitizeShortTitle(String(txt));
          } catch {}
        }
        if (!line.includes('tokenUsage') && !line.includes('usageMetadata') && !line.includes('inputTokens')) return;
        let o;
        try { o = JSON.parse(line); } catch { return; }

        const stepId = o.stepId || o.callId || o.id;
        if (stepId && seenSteps.has(stepId)) return;
        if (stepId) seenSteps.add(stepId);

        const u = o.tokenUsage || o.usageMetadata || (o.metadata && o.metadata.tokenUsage) || o;
        const inp = Number(u.inputTokens ?? u.promptTokenCount ?? u.input_tokens) || 0;
        const cr = Number(u.cacheReadTokens ?? u.cachedContentTokenCount ?? u.cache_read_input_tokens) || 0;
        const cw = Number(u.cacheWriteTokens ?? u.cache_creation_input_tokens) || 0;
        const out = Number(u.outputTokens ?? u.candidatesTokenCount ?? u.output_tokens) || 0;
        const netIn = Math.max(0, inp >= cr ? inp - cr : inp);
        const total = netIn + cr + cw + out;
        if (total <= 0) return;

        const mapped = (stepId && pricingMap.get(stepId)) || formatGeminiModel(o.model || (o.metadata && o.metadata.model) || lastModel);
        if (mapped) lastModel = mapped;

        const ts = parseTsMs(o.timestamp || o.createdAt || o.time) || st.mtimeMs;
        const date = toLocalDate(ts);
        if (!date) return;
        const h = toLocalHour(ts);
        if (h !== null) hours[h] += total;

        rows.push({
          date,
          model: lastModel,
          total,
          net: netIn + cw + out,
          input: netIn,
          cacheRead: cr,
          cacheWrite: cw,
          output: out,
          turns: 1,
          hasExactNet: true,
        });
      });

      if (rows.length > 0) {
        upsertSessionMonotonic(ledger, key, {
          platform: 'antigravity',
          schemaVer: SCHEMA_VER,
          mtimeMs: st.mtimeMs,
          size: st.size,
          project: subDir === 'antigravity-cli' ? 'Antigravity CLI' : 'Antigravity App',
          title: firstTitle || 'Antigravity session',
          hours,
          rows: mergeRows(rows),
        });
        scanned++;
      }
    }
  }
  return scanned;
}

function readQuota() {
  const qPath = path.join(HOME, '.gemini', 'antigravity-cli', 'agy_quota_cache.json');
  const obj = tryParseJsonFile(qPath);
  if (!obj || !obj.quota) {
    return { id: 'antigravity', name: 'Antigravity / Gemini', available: false };
  }
  const q = obj.quota;
  const fh = q['gemini-5h'] || {};
  const wk = q['gemini-weekly'] || {};
  const fhRem = Number(fh.remaining_fraction);
  const wkRem = Number(wk.remaining_fraction);
  return {
    id: 'antigravity',
    name: 'Antigravity / Gemini',
    model: (obj.model && (obj.model.display_name || obj.model.id)) || 'Gemini',
    available: true,
    updatedAtMs: parseTsMs(obj.at) || null,
    fiveHour: Number.isFinite(fhRem) ? {
      remainingPct: Math.max(0, Math.min(100, Math.round(fhRem * 1000) / 10)),
      usedPct: Math.max(0, Math.min(100, Math.round((1 - fhRem) * 1000) / 10)),
      resetAtMs: parseTsMs(fh.reset_time),
    } : null,
    weekly: Number.isFinite(wkRem) ? {
      remainingPct: Math.max(0, Math.min(100, Math.round(wkRem * 1000) / 10)),
      usedPct: Math.max(0, Math.min(100, Math.round((1 - wkRem) * 1000) / 10)),
      resetAtMs: parseTsMs(wk.reset_time),
    } : null,
  };
}

module.exports = { id: 'antigravity', name: 'Antigravity / Gemini', scan, readQuota };

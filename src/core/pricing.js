'use strict';

/**
 * Transparent public API pricing (USD per 1M tokens) and standard subscription tiers.
 * Used strictly to compute API-equivalent value and subscription payback ROI.
 */

const PROVIDER_META = {
  claude:      { id: 'claude',      name: 'Claude Code',          color: '#d97706', isLocal: false },
  codex:       { id: 'codex',       name: 'OpenAI Codex',         color: '#10b981', isLocal: false },
  antigravity: { id: 'antigravity', name: 'Antigravity / Gemini', color: '#2563eb', isLocal: false },
  'gemini-cli':{ id: 'gemini-cli',  name: 'Gemini CLI',           color: '#0284c7', isLocal: false },
  cursor:      { id: 'cursor',      name: 'Cursor',               color: '#7c3aed', isLocal: false },
  cline:       { id: 'cline',       name: 'Cline / Roo Code',     color: '#f97316', isLocal: false },
  opencode:    { id: 'opencode',    name: 'OpenCode',             color: '#0891b2', isLocal: false },
  workbuddy:   { id: 'workbuddy',   name: 'WorkBuddy',            color: '#ec4899', isLocal: false },
  local:       { id: 'local',       name: 'Local LLMs',           color: '#16a34a', isLocal: true  },
};

// Default API reference rates ($ per 1M tokens)
const MODEL_PRICING_RULES = [
  { match: /opus/i,                rates: { input: 15.0, cacheWrite: 18.75, cacheRead: 1.50, output: 75.0 } },
  { match: /sonnet/i,              rates: { input: 3.0,  cacheWrite: 3.75,  cacheRead: 0.30, output: 15.0 } },
  { match: /haiku/i,               rates: { input: 0.8,  cacheWrite: 1.0,   cacheRead: 0.08, output: 4.0  } },
  { match: /gpt-5|gpt-6|o3|codex/i,rates: { input: 5.0,  cacheWrite: 5.0,   cacheRead: 0.50, output: 20.0 } },
  { match: /gpt-4o-mini|o4-mini/i, rates: { input: 0.6,  cacheWrite: 0.6,   cacheRead: 0.15, output: 2.4  } },
  { match: /gemini.*flash/i,       rates: { input: 0.3,  cacheWrite: 0.3,   cacheRead: 0.075,output: 2.5  } },
  { match: /gemini|neon|hydrogen|helium|carbon/i, rates: { input: 2.0, cacheWrite: 2.0, cacheRead: 0.20, output: 12.0 } },
  { match: /deepseek/i,            rates: { input: 0.55, cacheWrite: 0.55,  cacheRead: 0.14, output: 2.19 } },
];

const PROVIDER_FALLBACK_RATES = {
  claude:      { input: 3.0,  cacheWrite: 3.75, cacheRead: 0.30, output: 15.0 },
  codex:       { input: 5.0,  cacheWrite: 5.0,  cacheRead: 0.50, output: 20.0 },
  antigravity: { input: 2.0,  cacheWrite: 2.0,  cacheRead: 0.20, output: 12.0 },
  'gemini-cli':{ input: 1.25, cacheWrite: 1.25, cacheRead: 0.31, output: 10.0 },
  cursor:      { input: 3.0,  cacheWrite: 3.75, cacheRead: 0.30, output: 15.0 },
  cline:       { input: 3.0,  cacheWrite: 3.75, cacheRead: 0.30, output: 15.0 },
  opencode:    { input: 3.0,  cacheWrite: 3.75, cacheRead: 0.30, output: 15.0 },
  workbuddy:   { input: 1.0,  cacheWrite: 1.0,  cacheRead: 0.10, output: 4.0  },
  local:       { input: 0,    cacheWrite: 0,    cacheRead: 0,    output: 0    },
};

// Equivalent cloud API benchmark for valuing local open-weight inference savings
const LOCAL_SAVINGS_BENCHMARK = {
  conservative: { input: 0.55, cacheWrite: 0.55, cacheRead: 0.07, output: 2.00 },
  mid:          { input: 0.80, cacheWrite: 0.80, cacheRead: 0.08, output: 3.00 },
  frontier:     { input: 2.00, cacheWrite: 2.00, cacheRead: 0.20, output: 10.00 },
};

// Configurable subscription catalog users can toggle in UI
const SUBSCRIPTION_CATALOG = [
  { id: 'claude',      provider: 'claude',      tiers: [
    { key: 'none',   label: 'Not subscribed ($0)', monthlyUsd: 0 },
    { key: 'pro',    label: 'Claude Pro ($20/mo)', monthlyUsd: 20 },
    { key: 'max5x',  label: 'Claude Max 5x ($100/mo)', monthlyUsd: 100 },
    { key: 'max20x', label: 'Claude Max 20x ($200/mo)', monthlyUsd: 200 },
    { key: 'api',    label: 'Pay-as-you-go API', monthlyUsd: 0, payg: true },
  ]},
  { id: 'codex',       provider: 'codex',       tiers: [
    { key: 'none',   label: 'Not subscribed ($0)', monthlyUsd: 0 },
    { key: 'plus',   label: 'ChatGPT Plus ($20/mo)', monthlyUsd: 20 },
    { key: 'pro',    label: 'ChatGPT Pro ($200/mo)', monthlyUsd: 200 },
    { key: 'api',    label: 'Pay-as-you-go API', monthlyUsd: 0, payg: true },
  ]},
  { id: 'antigravity', provider: 'antigravity', tiers: [
    { key: 'none',    label: 'Not subscribed ($0)', monthlyUsd: 0 },
    { key: 'pro',     label: 'Google AI Pro ($20/mo)', monthlyUsd: 20 },
    { key: 'ultra5',  label: 'Google AI Ultra 5x ($99/mo)', monthlyUsd: 99 },
    { key: 'ultra20', label: 'Google AI Ultra 20x ($199/mo)', monthlyUsd: 199 },
  ]},
  { id: 'cursor',      provider: 'cursor',      tiers: [
    { key: 'none',   label: 'Not subscribed ($0)', monthlyUsd: 0 },
    { key: 'pro',    label: 'Cursor Pro ($20/mo)', monthlyUsd: 20 },
    { key: 'proplus',label: 'Cursor Pro+ ($60/mo)', monthlyUsd: 60 },
    { key: 'ultra',  label: 'Cursor Ultra ($200/mo)', monthlyUsd: 200 },
  ]},
];

function resolveRates(provider, model) {
  if (provider === 'local') return PROVIDER_FALLBACK_RATES.local;
  const m = String(model || '');
  for (const rule of MODEL_PRICING_RULES) {
    if (rule.match.test(m)) return rule.rates;
  }
  return PROVIDER_FALLBACK_RATES[provider] || PROVIDER_FALLBACK_RATES.claude;
}

function calcUsdByRates(rates, row) {
  if (!rates || !row) return 0;
  return (
    ((Number(row.input) || 0) * rates.input) +
    ((Number(row.cacheWrite) || 0) * rates.cacheWrite) +
    ((Number(row.cacheRead) || 0) * rates.cacheRead) +
    ((Number(row.output) || 0) * rates.output)
  ) / 1e6;
}

function calcRowUsd(provider, row) {
  if (!row || row.hasExactNet === false || provider === 'local') return 0;
  return calcUsdByRates(resolveRates(provider, row.model), row);
}

function calcLocalSavingsUsd(row, band = 'mid') {
  const rates = LOCAL_SAVINGS_BENCHMARK[band] || LOCAL_SAVINGS_BENCHMARK.mid;
  return calcUsdByRates(rates, row);
}

function getTierInfo(provider, tierKey) {
  const entry = SUBSCRIPTION_CATALOG.find(x => x.provider === provider);
  if (!entry) return { key: 'none', label: 'None ($0)', monthlyUsd: 0 };
  return entry.tiers.find(t => t.key === tierKey) || entry.tiers[0];
}

module.exports = {
  PROVIDER_META,
  SUBSCRIPTION_CATALOG,
  LOCAL_SAVINGS_BENCHMARK,
  resolveRates,
  calcUsdByRates,
  calcRowUsd,
  calcLocalSavingsUsd,
  getTierInfo,
};

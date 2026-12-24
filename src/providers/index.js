'use strict';

const claudeCode = require('./claude-code');
const codex = require('./codex');
const antigravity = require('./antigravity');
const localLlm = require('./local-llm');
const extraAgents = require('./extra-agents');

/**
 * Plugin Registry:
 * Adding a new AI coding tool requires dropping one self-contained scanner module here.
 */
const PROVIDERS = [
  claudeCode,
  codex,
  antigravity,
  localLlm,
  extraAgents,
];

function scanAllProviders(ledger) {
  const stats = {};
  for (const p of PROVIDERS) {
    try {
      stats[p.id] = p.scan(ledger);
    } catch {
      stats[p.id] = 0;
    }
  }
  return stats;
}

function readAllQuotas(nowMs = Date.now()) {
  const quotas = [];
  for (const p of PROVIDERS) {
    if (typeof p.readQuota === 'function') {
      try {
        quotas.push(p.readQuota(nowMs));
      } catch {}
    }
  }
  return quotas;
}

module.exports = {
  PROVIDERS,
  scanAllProviders,
  readAllQuotas,
};

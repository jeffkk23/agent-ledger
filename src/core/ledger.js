'use strict';

const fs = require('fs');
const path = require('path');
const { sumRowsTotal, tryParseJsonFile } = require('./utils');

const DEFAULT_CONFIG = {
  subscriptions: {
    claude: 'pro',
    codex: 'plus',
    antigravity: 'pro',
    cursor: 'none',
  },
  country: 'US',
  handle: 'you (local)',
  currency: 'USD',
  privacyMode: false,
  lang: 'en',
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function atomicDualWrite(primaryPath, backupPath, obj) {
  ensureDir(path.dirname(primaryPath));
  const payload = JSON.stringify(obj, null, 2);
  const tmp = `${primaryPath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, payload, 'utf8');
  fs.renameSync(tmp, primaryPath);
  if (backupPath) {
    try {
      const btmp = `${backupPath}.tmp.${process.pid}.${Date.now()}`;
      fs.writeFileSync(btmp, payload, 'utf8');
      fs.renameSync(btmp, backupPath);
    } catch {}
  }
}

function loadLedger(dataDir) {
  const primary = path.join(dataDir, 'ledger.json');
  const backup = path.join(dataDir, 'ledger.lastgood.json');
  const p = tryParseJsonFile(primary);
  if (p && p.sessions && typeof p.sessions === 'object') return { ledger: p, healthy: true };
  const b = tryParseJsonFile(backup);
  if (b && b.sessions && typeof b.sessions === 'object') return { ledger: b, healthy: true };
  return {
    ledger: { version: 1, updatedAt: null, sessions: {} },
    healthy: !fs.existsSync(primary),
  };
}

function saveLedger(dataDir, ledger, healthy = true) {
  const primary = path.join(dataDir, 'ledger.json');
  const backup = path.join(dataDir, 'ledger.lastgood.json');
  if (!healthy && Object.keys(ledger.sessions || {}).length === 0) return;
  ledger.updatedAt = new Date().toISOString();
  atomicDualWrite(primary, backup, ledger);
}

/**
 * Monotonic upsert: protects historical ledger entries if a coding tool prunes/rotates
 * old logs or is mid-write during a scan.
 */
function upsertSessionMonotonic(ledger, key, nextSess) {
  const prev = ledger.sessions[key];
  if (!prev) {
    ledger.sessions[key] = nextSess;
    return true;
  }
  const prevTot = sumRowsTotal(prev.rows);
  const nextTot = sumRowsTotal(nextSess.rows);
  if (nextTot < prevTot) {
    // Keep previous rows to never lose history, but refresh metadata if needed
    ledger.sessions[key] = {
      ...prev,
      project: nextSess.project || prev.project,
      title: nextSess.title || prev.title,
    };
    return false;
  }
  ledger.sessions[key] = nextSess;
  return true;
}

function loadConfig(dataDir) {
  const cfgPath = path.join(dataDir, 'config.json');
  const raw = tryParseJsonFile(cfgPath);
  if (!raw || typeof raw !== 'object') {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    subscriptions: {
      ...DEFAULT_CONFIG.subscriptions,
      ...(raw.subscriptions || {}),
    },
  };
}

function saveConfig(dataDir, nextCfg) {
  const cfgPath = path.join(dataDir, 'config.json');
  const merged = {
    ...DEFAULT_CONFIG,
    ...nextCfg,
    subscriptions: {
      ...DEFAULT_CONFIG.subscriptions,
      ...(nextCfg && nextCfg.subscriptions ? nextCfg.subscriptions : {}),
    },
  };
  atomicDualWrite(cfgPath, null, merged);
  return merged;
}

module.exports = {
  DEFAULT_CONFIG,
  loadLedger,
  saveLedger,
  upsertSessionMonotonic,
  loadConfig,
  saveConfig,
};

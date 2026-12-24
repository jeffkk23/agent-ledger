'use strict';

const fs = require('fs');
const path = require('path');
const { sumRowsTotal, tryParseJsonFile } = require('./utils');

const DEFAULT_CONFIG = {
  subscriptions: {
    claude: 'none',
    codex: 'none',
    antigravity: 'none',
    cursor: 'none',
  },
  country: 'US',
  handle: 'anon-builder',
  remoteHosts: [],
  leaderboardHubUrl: '',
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
 * Rotation-safe monotonic upsert:
 * - Merges rows by (date, model, exactness) keeping the high-water mark per bucket,
 *   so log rotation (e.g., server.log truncated on a new day) NEVER wipes older days.
 * - If a rotated single-day log restarts smaller than previous total, preserves history.
 */
function upsertSessionMonotonic(ledger, key, nextSess) {
  const prev = ledger.sessions[key];
  if (!prev) {
    ledger.sessions[key] = nextSess;
    return true;
  }

  const prevRows = Array.isArray(prev.rows) ? prev.rows : [];
  const nextRows = Array.isArray(nextSess.rows) ? nextSess.rows : [];
  const prevByKey = new Map();
  for (const r of prevRows) {
    const rk = `${r.date}::${r.model || ''}::${r.hasExactNet === false ? 'est' : 'exact'}`;
    prevByKey.set(rk, r);
  }

  const mergedMap = new Map(prevByKey);
  let rotatedSmaller = false;
  for (const r of nextRows) {
    const rk = `${r.date}::${r.model || ''}::${r.hasExactNet === false ? 'est' : 'exact'}`;
    const old = prevByKey.get(rk);
    if (!old) {
      mergedMap.set(rk, r);
    } else if ((Number(r.total) || 0) >= (Number(old.total) || 0)) {
      mergedMap.set(rk, r);
    } else {
      rotatedSmaller = true;
    }
  }

  const mergedRows = Array.from(mergedMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const mergedTot = sumRowsTotal(mergedRows);
  const prevTot = sumRowsTotal(prevRows);

  ledger.sessions[key] = {
    ...prev,
    ...nextSess,
    rows: mergedRows,
  };
  return !rotatedSmaller && mergedTot >= prevTot;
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

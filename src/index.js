'use strict';

const path = require('path');
const os = require('os');
const { loadLedger, saveLedger, loadConfig, saveConfig } = require('./core/ledger');
const { scanAllProviders, readAllQuotas } = require('./providers');
const { buildReport } = require('./core/analytics');
const { buildDemoState, DEMO_PRESETS } = require('./core/demo-data');

// Store user's private local ledger/config in ~/.agent-ledger so the repo folder stays 100% clean
const DEFAULT_DATA_DIR = path.join(process.env.USERPROFILE || process.env.HOME || os.homedir(), '.agent-ledger');

function runLiveScan({ dataDir = DEFAULT_DATA_DIR, configOverride = null } = {}) {
  const { ledger, healthy } = loadLedger(dataDir);
  const scanStats = scanAllProviders(ledger);
  saveLedger(dataDir, ledger, healthy);

  const config = configOverride || loadConfig(dataDir);
  const sessions = Object.values(ledger.sessions || {});
  const quotas = readAllQuotas(Date.now());

  const report = buildReport({ sessions, quotas, config, mode: 'live' });
  report.meta.scanStats = scanStats;
  return report;
}

function runDemoReport({ preset = 'power', country = 'US', configOverride = null } = {}) {
  const demo = buildDemoState(preset);
  const config = {
    country: (configOverride && configOverride.country) || country || 'US',
    handle: (configOverride && configOverride.handle) || 'you (demo)',
    subscriptions: (configOverride && configOverride.subscriptions) || demo.subscriptions,
  };
  const report = buildReport({
    sessions: demo.sessions,
    quotas: demo.quotas,
    config,
    mode: 'demo',
    presetKey: demo.presetKey,
  });
  report.meta.demoPresets = Object.entries(DEMO_PRESETS).map(([key, v]) => ({ key, label: v.label }));
  return report;
}

module.exports = {
  DEFAULT_DATA_DIR,
  runLiveScan,
  runDemoReport,
  loadConfig,
  saveConfig,
};

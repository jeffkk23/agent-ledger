'use strict';

const path = require('path');
const os = require('os');
const { loadLedger, saveLedger, loadConfig, saveConfig } = require('./core/ledger');
const { scanAllProviders, readAllQuotas, isValidSshTarget } = require('./providers');
const { buildReport } = require('./core/analytics');
const { buildDemoState, DEMO_PRESETS } = require('./core/demo-data');
const { isValidHubUrl, buildStrictPublishPayload, publishToHub, fetchLiveLeaderboard } = require('./core/publish');

// Store user's private local ledger/config in ~/.agent-ledger so the repo folder stays 100% clean
const DEFAULT_DATA_DIR = path.join(process.env.USERPROFILE || process.env.HOME || os.homedir(), '.agent-ledger');

function runLiveScan({ dataDir = DEFAULT_DATA_DIR, configOverride = null, forceRemoteSync = false, liveHubData = null } = {}) {
  const config = configOverride || loadConfig(dataDir);
  const { ledger, healthy } = loadLedger(dataDir);
  const { stats: scanStats, remoteStatuses } = scanAllProviders(ledger, {
    dataDir,
    remoteHosts: config.remoteHosts || [],
    forceRemoteSync,
  });
  saveLedger(dataDir, ledger, healthy);

  const sessions = Object.values(ledger.sessions || {});
  const quotas = readAllQuotas(Date.now());

  const report = buildReport({
    sessions,
    quotas,
    config,
    mode: 'live',
    liveHubData,
    remoteStatuses,
  });
  report.meta.scanStats = scanStats;
  return report;
}

function runDemoReport({ preset = 'power', country = 'US', configOverride = null } = {}) {
  const demo = buildDemoState(preset);
  const config = {
    country: (configOverride && configOverride.country) || country || 'US',
    handle: (configOverride && configOverride.handle) || 'demo-builder',
    subscriptions: (configOverride && configOverride.subscriptions) || demo.subscriptions,
    remoteHosts: [],
    leaderboardHubUrl: '',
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
  isValidSshTarget,
  isValidHubUrl,
  buildStrictPublishPayload,
  publishToHub,
  fetchLiveLeaderboard,
};

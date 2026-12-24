'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { calcRowUsd, calcLocalSavingsUsd } = require('../src/core/pricing');
const { normalizeLmStudioUsage } = require('../src/providers/local-llm');
const { loadLedger, saveLedger, upsertSessionMonotonic, loadConfig, saveConfig } = require('../src/core/ledger');
const { deriveProjectName, sanitizeShortTitle } = require('../src/core/utils');
const { buildReport } = require('../src/core/analytics');
const { runDemoReport } = require('../src/index');

test('LM Studio cache_read deduplication prevents double-counting', () => {
  const norm = normalizeLmStudioUsage(10000, 7500, 500, 1200);
  assert.equal(norm.input, 2500);
  assert.equal(norm.cacheRead, 7500);
  assert.equal(norm.total, 11700);
  assert.equal(norm.net, 4200);
});

test('Pricing calculates exact API-equivalent USD and local savings', () => {
  const usd = calcRowUsd('claude', {
    model: 'Claude Opus 4.6',
    input: 1_000_000,
    cacheWrite: 0,
    cacheRead: 1_000_000,
    output: 100_000,
    hasExactNet: true,
  });
  assert.equal(Math.round(usd * 100) / 100, 24); // 15 + 1.5 + 7.5

  const localSaved = calcLocalSavingsUsd({ input: 1_000_000, cacheWrite: 0, cacheRead: 1_000_000, output: 1_000_000 }, 'mid');
  assert.equal(Math.round(localSaved * 100) / 100, 3.88);
});

test('Monotonic ledger rejects history shrinkage and recovers from backup', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-ledger-test-'));
  try {
    const ledger = { version: 1, sessions: {} };
    upsertSessionMonotonic(ledger, 'claude::s1', {
      platform: 'claude',
      project: 'demo-app',
      title: 'Initial',
      rows: [{ date: '2026-12-20', model: 'Claude Sonnet 4', total: 50000, net: 10000 }],
    });
    const accepted = upsertSessionMonotonic(ledger, 'claude::s1', {
      platform: 'claude',
      project: 'demo-app',
      title: 'Shrunk',
      rows: [{ date: '2026-12-20', model: 'Claude Sonnet 4', total: 12000, net: 3000 }],
    });
    assert.equal(accepted, false);
    assert.equal(ledger.sessions['claude::s1'].rows[0].total, 50000);

    saveLedger(tmpDir, ledger, true);
    // Corrupt primary file to verify automatic lastgood fallback
    fs.writeFileSync(path.join(tmpDir, 'ledger.json'), '{CORRUPTED', 'utf8');
    const loaded = loadLedger(tmpDir);
    assert.equal(loaded.ledger.sessions['claude::s1'].rows[0].total, 50000);

    saveConfig(tmpDir, { subscriptions: { claude: 'max5x', codex: 'pro' } });
    const cfg = loadConfig(tmpDir);
    assert.equal(cfg.subscriptions.claude, 'max5x');
    assert.equal(cfg.subscriptions.codex, 'pro');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Privacy sanitizers strip full filesystem paths and URLs', () => {
  assert.equal(deriveProjectName('C:\\Users\\alice\\repos\\my-saas-app'), 'my-saas-app');
  assert.equal(deriveProjectName('/Users/alice/Documents'), 'General');
  const title = sanitizeShortTitle('Fix bug in C:\\Users\\alice\\secret\\app.js via https://private.corp/x');
  assert.ok(!title.includes('alice'));
  assert.ok(!title.includes('private.corp'));
});

test('Demo overpaying preset flags idle subscription and low cache doctor prescriptions', () => {
  const report = runDemoReport({ preset: 'overpaying' });
  assert.equal(report.meta.mode, 'demo');
  assert.equal(report.summary.monthlySubscriptionUsd, 420);
  assert.ok(report.doctor.cacheHit30Pct < 55);
  assert.ok(['C', 'D'].includes(report.doctor.cacheGrade));
  assert.ok(report.doctor.prescriptions.some(p => p.code === 'LOW_CACHE_HIT'));
  assert.ok(report.doctor.prescriptions.some(p => p.code === 'IDLE_SUBSCRIPTION' || p.code === 'UNDERUSED_SUBSCRIPTION'));
});

test('Demo local-hybrid preset reflects strong local offload and positive savings', () => {
  const report = runDemoReport({ preset: 'local' });
  assert.equal(report.summary.monthlySubscriptionUsd, 40);
  assert.ok(report.summary.localOffloadPct7d > 40);
  assert.ok(report.summary.localSavedUsdAll > 50);
  assert.ok(report.summary.paybackMultiple > 2);
});

test('Empty session set builds valid zero-crash report', () => {
  const report = buildReport({ sessions: [], quotas: [], config: { subscriptions: {} }, mode: 'live' });
  assert.equal(report.summary.totalTokensAll, 0);
  assert.equal(report.doctor.cacheGrade, 'N/A');
  assert.equal(report.daily.length, 0);
});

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
const { runDemoReport, isValidSshTarget, isValidHubUrl, buildStrictPublishPayload } = require('../src/index');
const { computeTopPercent, COUNTRIES } = require('../src/core/leaderboard');
const { renderAsciiReceipt } = require('../src/core/ascii-card');
const { buildStandaloneHtml } = require('../scripts/build-static-demo');
const { isLocalRequestSafe } = require('../src/server');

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
  assert.equal(report.leaderboard.global.userTopPct, 100);
});

test('Global & Country leaderboard percentiles are strictly monotonic and contain ZERO fabricated users', () => {
  const pLow = computeTopPercent(50, 145, 820);
  const pMid = computeTopPercent(300, 145, 820);
  const pHigh = computeTopPercent(1500, 145, 820);
  assert.ok(pHigh < pMid && pMid < pLow, `Expected monotonic top%: ${pHigh} < ${pMid} < ${pLow}`);

  const us = runDemoReport({ preset: 'power', country: 'US' });
  const cn = runDemoReport({ preset: 'power', country: 'CN' });
  const jp = runDemoReport({ preset: 'power', country: 'JP' });
  assert.equal(us.leaderboard.dataSource, 'offline_reference_curve');
  assert.equal(us.leaderboard.country.liveRows.length, 0);
  assert.equal(us.leaderboard.global.liveRows.length, 0);
  assert.equal(us.leaderboard.country.milestones.length, 5);
  assert.equal(us.leaderboard.countries.length, COUNTRIES.length);
  assert.ok(jp.leaderboard.country.userTopPct <= cn.leaderboard.country.userTopPct);
});

test('Terminal ASCII receipt renders ROI and honest Global/Country scales cleanly', () => {
  const report = runDemoReport({ preset: 'power', country: 'CN' });
  const card = renderAsciiReceipt(report);
  assert.ok(card.includes('AGENT LEDGER'));
  assert.ok(card.includes('Global Benchmark (30d)'));
  assert.ok(card.includes('Country (CN) Scale'));
});

test('SSH target & Hub URL validators block command injection and unsafe schemes', () => {
  assert.equal(isValidSshTarget('mac-studio'), true);
  assert.equal(isValidSshTarget('dev@10.0.0.12'), true);
  assert.equal(isValidSshTarget('-oProxyCommand=evil'), false);
  assert.equal(isValidSshTarget('host; rm -rf /'), false);
  assert.equal(isValidSshTarget('host $(whoami)'), false);

  assert.equal(isValidHubUrl('https://hub.example.workers.dev'), true);
  assert.equal(isValidHubUrl('http://127.0.0.1:8787'), true);
  assert.equal(isValidHubUrl('http://evil.com'), false);
  assert.equal(isValidHubUrl('javascript:alert(1)'), false);
});

test('Strict publish payload strips all sensitive fields and keeps only 7 anonymous keys', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'al-pub-'));
  try {
    const report = runDemoReport({ preset: 'power', country: 'SG' });
    const payload = buildStrictPublishPayload(report, { dataDir: tmpDir, handle: 'Bad Handle!@#', country: 'sg' });
    assert.deepEqual(Object.keys(payload).sort(), [
      'country', 'deviceHash', 'handle', 'localOffloadPct7d', 'paybackMultiple', 'primaryStack', 'tokens30dM',
    ]);
    assert.equal(payload.country, 'SG');
    assert.equal(payload.handle, 'BadHandle');
    assert.ok(/^[a-f0-9]{48}$/.test(payload.deviceHash));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Standalone static HTML demo bundle builds self-contained with all presets', () => {
  const html = buildStandaloneHtml();
  assert.ok(html.includes('window.__STATIC_DEMO_BUNDLE__'));
  assert.ok(html.includes('AgentLedgerCard'));
  assert.ok(html.includes('data:image/svg+xml;base64,'));
  assert.ok(!html.includes('href="./styles.css"'));
  assert.ok(!html.includes('kernel-weaver'), 'Must not contain fabricated handles');
  assert.ok(html.length > 80_000);
});

test('Localhost server CSRF & DNS rebinding guards block cross-site and untrusted hosts', () => {
  assert.equal(isLocalRequestSafe({ headers: { host: '127.0.0.1:18933', origin: 'http://127.0.0.1:18933', 'sec-fetch-site': 'same-origin' } }, '127.0.0.1', 18933), true);
  assert.equal(isLocalRequestSafe({ headers: { host: 'evil.example:18933' } }, '127.0.0.1', 18933), false);
  assert.equal(isLocalRequestSafe({ headers: { host: '127.0.0.1:18933', origin: 'https://evil.com' } }, '127.0.0.1', 18933), false);
  assert.equal(isLocalRequestSafe({ headers: { host: '127.0.0.1:18933', 'sec-fetch-site': 'cross-site' } }, '127.0.0.1', 18933), false);
});

test('Regression: Subscription payback ONLY counts actively subscribed platforms (never mixes PAYG/unsubscribed)', () => {
  const today = new Date().toISOString().slice(0, 10);
  const report = buildReport({
    sessions: [
      {
        platform: 'codex',
        project: 'app',
        title: 'Codex PAYG work',
        rows: [{ date: today, model: 'gpt-5', input: 10_000_000, cacheRead: 0, cacheWrite: 0, output: 5_000_000, net: 15_000_000, total: 15_000_000, turns: 10, hasExactNet: true }],
      },
    ],
    quotas: [],
    config: { subscriptions: { claude: 'pro', codex: 'api', antigravity: 'none', cursor: 'none' } },
    mode: 'live',
  });
  // Claude Pro ($20) has $0 usage -> payback MUST be 0.0, NOT inflated by Codex PAYG spend!
  assert.equal(report.summary.monthlySubscriptionUsd, 20);
  assert.equal(report.summary.subscribedApiEquivUsd30d, 0);
  assert.equal(report.summary.paybackMultiple, 0);
});

test('Regression: Ollama regex does NOT double-count prompt_eval_count as eval_count', () => {
  const line = '2026-12-24T10:00:00Z model=qwen3 prompt_eval_count=100 eval_count=7';
  const pM = line.match(/prompt_eval_count[=:]\s*(\d+)/);
  const eM = line.match(/(?<![a-zA-Z0-9_])eval_count[=:]\s*(\d+)/);
  assert.equal(Number(pM[1]), 100);
  assert.equal(Number(eM[1]), 7);
});

test('Regression: P99 milestone is mathematically consistent with Top 1.0% & preview matches 7 publish keys', () => {
  const r = runDemoReport({ preset: 'power', country: 'US' });
  const p99 = r.leaderboard.country.milestones.find(m => m.key === 'P99');
  const pctAtP99 = computeTopPercent(p99.tokens30dM, r.leaderboard.country.median30dM, r.leaderboard.country.p90M);
  assert.ok(pctAtP99 >= 0.9 && pctAtP99 <= 1.1, `Expected P99 ~= 1.0%, got ${pctAtP99}%`);
  assert.equal(Object.keys(r.leaderboard.optInPayloadPreview).length, 7);
  assert.ok('deviceHash' in r.leaderboard.optInPayloadPreview);
});

test('Regression: Rotation-safe monotonic ledger preserves prior dates when log rotates', () => {
  const ledger = { version: 1, sessions: {} };
  upsertSessionMonotonic(ledger, 'local::ollama', {
    platform: 'local',
    project: 'Local',
    title: 'Ollama',
    rows: [{ date: '2026-12-20', model: 'qwen', total: 1000, net: 1000 }],
  });
  upsertSessionMonotonic(ledger, 'local::ollama', {
    platform: 'local',
    project: 'Local',
    title: 'Ollama',
    rows: [{ date: '2026-12-24', model: 'qwen', total: 200, net: 200 }],
  });
  assert.equal(ledger.sessions['local::ollama'].rows.length, 2);
  const sum = ledger.sessions['local::ollama'].rows.reduce((a, r) => a + r.total, 0);
  assert.equal(sum, 1200);
});

test('Regression: Old sessions (>30d ago) never trigger monthly runaway savings prescriptions', () => {
  const report = buildReport({
    sessions: [
      {
        platform: 'claude',
        project: 'legacy',
        title: 'Old 2020 session',
        rows: [{ date: '2020-01-01', model: 'Claude Opus 4', input: 5_000_000, cacheRead: 0, cacheWrite: 0, output: 1_000_000, net: 6_000_000, total: 6_000_000, turns: 50, hasExactNet: true }],
      },
    ],
    quotas: [],
    config: { subscriptions: { claude: 'none', codex: 'none', antigravity: 'none', cursor: 'none' } },
    mode: 'live',
  });
  assert.equal(report.doctor.prescriptions.some(p => p.code === 'RUNAWAY_SESSION'), false);
});

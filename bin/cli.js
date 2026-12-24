#!/usr/bin/env node
'use strict';

const { spawn } = require('child_process');
const {
  DEFAULT_DATA_DIR,
  runLiveScan,
  runDemoReport,
  loadConfig,
  buildStrictPublishPayload,
  publishToHub,
} = require('../src/index');
const { renderAsciiReceipt } = require('../src/core/ascii-card');
const { startServer } = require('../src/server');

function parseArgs(argv) {
  const args = {
    port: Number(process.env.AGENT_LEDGER_PORT || 18933),
    demo: false,
    preset: 'power',
    country: null,
    handle: null,
    endpoint: null,
    publish: false,
    json: false,
    card: false,
    noOpen: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--demo') args.demo = true;
    else if (a === '--json') args.json = true;
    else if (a === '--card') args.card = true;
    else if (a === '--publish') args.publish = true;
    else if (a === '--no-open') args.noOpen = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (a === '--port' && argv[i + 1]) args.port = Number(argv[++i]) || 18933;
    else if (a === '--preset' && argv[i + 1]) args.preset = String(argv[++i]);
    else if (a === '--country' && argv[i + 1]) args.country = String(argv[++i]).toUpperCase();
    else if (a === '--handle' && argv[i + 1]) args.handle = String(argv[++i]);
    else if (a === '--endpoint' && argv[i + 1]) args.endpoint = String(argv[++i]);
  }
  return args;
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {}
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`
Agent Ledger v0.3 — Local-first AI Subscription ROI Auditor, Waste Doctor & Country Benchmark

Usage:
  npx github:jeffkk23/agent-ledger [options]

Options:
  --demo              Launch with realistic sample data (no local logs needed)
  --preset <name>     Demo preset: power | overpaying | local (default: power)
  --country <code>    Country/region code (US, CN, JP, GB, DE, SG, CA, KR, IN, FR, AU, HK, TW, NL, BR)
  --card              Print crisp ASCII spend receipt & percentile card in terminal and exit
  --publish           Opt-in publish strict 7-field anonymous payload (deviceHash + 6 metrics) to a live hub
  --endpoint <url>    Live leaderboard hub URL (for --publish)
  --handle <name>     Anonymous display handle (for --publish)
  --port <number>     Local port (default: 18933)
  --json              Print full JSON audit report to stdout and exit
  --no-open           Start server without opening a browser tab
  -h, --help          Show this help message
`);
    process.exit(0);
  }

  if (opts.publish) {
    if (opts.demo) {
      console.error('Error: --demo cannot be combined with --publish. Only real local scans may publish to a live community leaderboard.');
      process.exit(1);
    }
    const cfg = loadConfig(DEFAULT_DATA_DIR);
    const endpoint = opts.endpoint || cfg.leaderboardHubUrl;
    if (!endpoint) {
      console.error('Error: --publish requires --endpoint <https://your-hub.workers.dev> (or set leaderboardHubUrl in config).');
      console.error('Deploy your own free hub in 3 minutes via ./worker/README.md');
      process.exit(1);
    }
    const report = runLiveScan({ dataDir: DEFAULT_DATA_DIR });
    const payload = buildStrictPublishPayload(report, {
      dataDir: DEFAULT_DATA_DIR,
      handle: opts.handle || cfg.handle,
      country: opts.country || cfg.country,
    });
    console.log('Publishing strict 7-field anonymous payload (zero prompts, zero paths):');
    console.log(JSON.stringify({ ...payload, deviceHash: payload.deviceHash.slice(0, 10) + '...' }, null, 2));
    const result = await publishToHub(endpoint, payload);
    console.log('Published successfully:', JSON.stringify(result));
    process.exit(0);
  }

  if (opts.card) {
    const report = opts.demo
      ? runDemoReport({ preset: opts.preset, country: opts.country || 'US' })
      : runLiveScan();
    console.log(renderAsciiReceipt(report));
    process.exit(0);
  }

  if (opts.json) {
    const report = opts.demo
      ? runDemoReport({ preset: opts.preset, country: opts.country || 'US' })
      : runLiveScan();
    console.log(JSON.stringify(report, null, 2));
    process.exit(0);
  }

  const server = await startServer({
    port: opts.port,
    demo: opts.demo,
    preset: opts.preset,
  });

  const q = new URLSearchParams();
  if (opts.demo) {
    q.set('demo', '1');
    q.set('preset', opts.preset);
  }
  if (opts.country) q.set('country', opts.country);
  const qs = q.toString();
  const url = `http://127.0.0.1:${opts.port}/${qs ? '?' + qs : ''}`;
  console.log(`Agent Ledger listening at ${url} (${opts.demo ? 'demo:' + opts.preset : 'live local scan'})`);
  if (!opts.noOpen) openBrowser(url);

  process.on('SIGINT', () => server.close(() => process.exit(0)));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

main().catch(err => {
  console.error('Agent Ledger failed to start:', err.message);
  process.exit(1);
});

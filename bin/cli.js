#!/usr/bin/env node
'use strict';

const { spawn } = require('child_process');
const { runLiveScan, runDemoReport } = require('../src/index');
const { renderAsciiReceipt } = require('../src/core/ascii-card');
const { startServer } = require('../src/server');

function parseArgs(argv) {
  const args = {
    port: Number(process.env.AGENT_LEDGER_PORT || 18933),
    demo: false,
    preset: 'power',
    country: 'US',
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
    else if (a === '--no-open') args.noOpen = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (a === '--port' && argv[i + 1]) args.port = Number(argv[++i]) || 18933;
    else if (a === '--preset' && argv[i + 1]) args.preset = String(argv[++i]);
    else if (a === '--country' && argv[i + 1]) args.country = String(argv[++i]).toUpperCase();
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
Agent Ledger — Local-first AI Token Ledger, Subscription ROI Auditor & Global/Country Leaderboard

Usage:
  npx agent-ledger [options]

Options:
  --demo              Launch with realistic sample data (no local logs needed)
  --preset <name>     Demo preset: power | overpaying | local (default: power)
  --country <code>    Country/region code for leaderboard (e.g. US, CN, JP, GB, SG)
  --card              Print crisp ASCII spend receipt + rank card in terminal and exit
  --port <number>     Local port (default: 18933)
  --json              Print full JSON audit report to stdout and exit
  --no-open           Start server without opening a browser tab
  -h, --help          Show this help message
`);
    process.exit(0);
  }

  if (opts.card) {
    const report = opts.demo
      ? runDemoReport({ preset: opts.preset, country: opts.country })
      : runLiveScan();
    console.log(renderAsciiReceipt(report));
    process.exit(0);
  }

  if (opts.json) {
    const report = opts.demo
      ? runDemoReport({ preset: opts.preset, country: opts.country })
      : runLiveScan();
    console.log(JSON.stringify(report, null, 2));
    process.exit(0);
  }

  const server = await startServer({
    port: opts.port,
    demo: opts.demo,
    preset: opts.preset,
  });

  const url = `http://127.0.0.1:${opts.port}/${opts.demo ? '?demo=1&preset=' + encodeURIComponent(opts.preset) : ''}`;
  console.log(`Agent Ledger listening at ${url} (${opts.demo ? 'demo:' + opts.preset : 'live local scan'})`);
  if (!opts.noOpen) openBrowser(url);

  process.on('SIGINT', () => server.close(() => process.exit(0)));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

main().catch(err => {
  console.error('Agent Ledger failed to start:', err.message);
  process.exit(1);
});

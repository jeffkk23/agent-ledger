<div align="center">

<img src="web/favicon.svg" width="56" height="56" alt="Agent Ledger" />

# Agent Ledger

**You pay for 4 AI subscriptions. How much do you actually use — and where do you rank in the world?**

A local-first AI spend audit, token-waste checkup, and honest Global / 15-Country rank card.<br />
Zero dependencies. Zero API keys. Zero fake leaderboards.

[English](README.md) · [简体中文](README.zh-CN.md) · Sibling project: [Agent Office](https://github.com/jeffkk23/agent-office)

[![Try Live Demo](https://img.shields.io/badge/Try_Live_Demo-No_Install-10b981?style=flat-square)](https://jeffkk23.github.io/agent-ledger/)
[![Zero Dependencies](https://img.shields.io/badge/Zero_Dependencies-Node.js_18+-0f172a?style=flat-square)](#quick-start)
[![Tests](https://img.shields.io/badge/Tests-18_Passing-2563eb?style=flat-square)](#under-the-hood)
[![License: MIT](https://img.shields.io/badge/License-MIT-334155?style=flat-square)](LICENSE)

<br />

<a href="https://jeffkk23.github.io/agent-ledger/">
  <img src="assets/demo-en-leaderboard.png" alt="Agent Ledger dashboard showing 30-day subscription ROI, local LLM savings, cache health grade, and Global & US Top % benchmark" width="100%" />
</a>

*Check your real 30-day subscription payback, see where you stand globally and in your country, and catch token leaks — in 10 seconds.*

</div>

---

## Why I built this

If you work with AI every day, you probably stack three or four subscriptions at once — Claude, ChatGPT, Gemini, Cursor, plus maybe Ollama or LM Studio running locally. That quietly adds up to **$100–$400 a month**.

I kept asking myself three very simple questions:

- **With all these subscriptions, how much am I actually using?** Which plan is genuinely paying for itself, and which one has turned into an unused gym membership?
- **Where do I rank in the world?** Compared to other builders globally — or right in my own country — am I barely scratching the surface, or actually a heavy power user?
- **How healthy is my AI usage, really?** Am I burning quota in runaway uncompacted threads? How much real money are my local models saving me?

Most token counters just spit out a cold number like *"you used 48M tokens yesterday"* and leave you guessing. So I built **Agent Ledger** — a read-only local tool that scans your existing logs on disk and gives you a plain-English ROI receipt, a waste checkup, and a shareable Global & Country rank card.

---

## Quick Start

### 1. Try it in your browser right now (no install)

**[Launch Live Interactive Demo →](https://jeffkk23.github.io/agent-ledger/)**

Switch between 3 realistic builder profiles and 15 countries/regions:
- **Power Builder ($219/mo)** — Heavy multi-agent workflow crushing 22x subscription ROI + Top 3.5% US
- **Over-Payer ($420/mo)** — Paying for 4 top-tier plans while two sit idle and cache misses burn quota
- **Local GPU Hybrid ($40/mo)** — Heavy Ollama / LM Studio offload saving real cloud dollars

### 2. Run on your own machine (10 seconds · Node.js >= 18)

Zero dependencies. No `npm install` bloat. No API keys required.

```bash
# Run directly from GitHub — scans your local logs read-only & opens the dashboard
npx github:jeffkk23/agent-ledger

# Or print a crisp ASCII spend receipt & rank card straight in your terminal
npx github:jeffkk23/agent-ledger --card

# Try the built-in demo locally (even if you have zero local logs yet)
npx github:jeffkk23/agent-ledger --demo --preset overpaying --country US
```

Prefer `git clone`? Zero build step, zero packages to install:

```bash
git clone https://github.com/jeffkk23/agent-ledger.git
cd agent-ledger
node bin/cli.js
```

Useful flags:

```bash
node bin/cli.js --card                  # Terminal ASCII receipt & rank card
node bin/cli.js --json                  # Machine-readable JSON audit report
node bin/cli.js --port 8080             # Custom local port (default: 18933)
node bin/cli.js --no-open               # Start server without opening browser
```

---

## What you get

- **Global & 15-Country Rank Benchmark (Zero Fake Users).** Switch across 15 countries/regions (`US`, `CN`, `JP`, `GB`, `DE`, `SG`, `CA`, `KR`, `IN`, `FR`, `AU`, `HK`, `TW`, `NL`, `BR`) to see your exact **Global Top %**, **Country Top %**, and multiplier vs. your country's median. Offline mode uses transparent calibrated `P25–P99` curves and **never fabricates fake usernames**. Want a real live community leaderboard? Deploy the included `$0/mo` **Cloudflare Workers + D1** hub in [`worker/`](./worker/README.md) in 3 minutes.
- **Subscription Payback Audit.** Pick your actual plans (Claude Pro/Max, ChatGPT Plus/Pro, Google AI Pro/Ultra, Cursor) to get apples-to-apples 30-day payback multiples — never inflated by separate pay-as-you-go usage — and immediate idle-plan downgrade alerts.
- **Token Waste Doctor.** Grades your 30-day prompt cache efficiency (`A–D`), separates **real cash you can save** (canceling idle plans) from **quota headroom you can reclaim** (fixing low-cache runaway threads), and pinpoints your costliest sessions.
- **Local LLM Real Savings (Plus Optional Remote GPU / Mac Studio).** Automatically tracks **LM Studio** (fixing `cache_read` double-counting) and **Ollama** locally, plus optional read-only SSH sync for a remote Mac Studio or Linux GPU box on your LAN/Tailscale.
- **One-Click Shareable Proof — Zero Secrets Leaked.** Export a **2x Retina Receipt PNG**, a **GitHub Profile SVG Badge**, or a **Terminal ASCII Receipt**. Every repo name, file path, and prompt title is stripped before export.

<p align="center">
  <img src="assets/demo-overpaying-doctor.png" alt="Agent Ledger Over-Payer preset catching idle subscriptions and low cache hit rate" width="100%" />
</p>

*Spot idle subscriptions and low-cache token leaks before your next billing cycle.*

<p align="center">
  <img src="assets/receipt-card-preview-en.png" alt="Agent Ledger 2x Retina privacy-safe AI Spend & Rank Receipt PNG" width="92%" />
</p>

*One-click 2x Retina receipt card stamped with your ROI, local savings, Global Top %, and Country Top %.*

---

## Supported AI Tools (Read-Only · Zero API Keys)

| Source | Local Read-Only Path | Notes |
|---|---|---|
| **Claude Code** | `~/.claude/projects/**/*.jsonl` + `statusline_rate_limits.json` | Message-ID dedup + 5h/7d quota cache |
| **OpenAI Codex** | `~/.codex/sessions/**/*.jsonl` + `state_5.sqlite` | Per-turn delta + SQLite archive recovery (Node >= 22) |
| **Antigravity / Gemini** | `~/.gemini/antigravity*/brain/**/transcript.jsonl` | Step dedup + pricing map + 5h/7d quota cache |
| **Gemini CLI** | `~/.gemini/tmp/*/chats/session-*.json` | Exact input / cached / output / thoughts split |
| **Cursor** | `Cursor/User/globalStorage/state.vscdb` + `~/.cursor/projects` | Read-only `node:sqlite` (Node >= 22) + CLI JSONL |
| **Cline / Roo Code** | `VS Code / Cursor / Windsurf` extension `tasks/*/ui_messages.json` | Exact `tokensIn` / `tokensOut` / cache split |
| **OpenCode / WorkBuddy** | `~/.local/share/opencode`, `~/.workbuddy/projects` | JSONL usage records |
| **LM Studio / Ollama** | `~/.lmstudio/server-logs/*.log`, `~/.ollama/logs/server.log` | Fixes LM Studio `cache_read` double-counting & Ollama regex overlap |
| **Remote GPU / Mac Studio** | Optional read-only SSH (`BatchMode=yes`, configured in UI) | Zero remote install; offline-safe local cache |

---

## Opt-In Live Community Leaderboard ($0/mo)

Offline by default. If you want a real opt-in leaderboard for yourself, your team, or the community, deploy the included Cloudflare Workers + D1 backend in [`worker/`](./worker/README.md) on Cloudflare's free tier, then publish strictly **7 anonymous fields** (`deviceHash` + 6 aggregate numbers):

```bash
npx github:jeffkk23/agent-ledger --publish \
  --endpoint https://your-hub.workers.dev \
  --handle yourname \
  --country US
```

---

## Under the hood

~4,900 lines of zero-dependency Node.js + vanilla JS, backed by 18 unit & regression tests (`npm test`).

<details>
<summary><strong>Technical details: parsers, monotonic ledger, privacy & localhost security</strong></summary>

- **Zero-dependency native SQLite (`Node >= 22`):** Uses built-in `node:sqlite` in read-only mode to recover Cursor `state.vscdb` and archived Codex `state_5.sqlite` threads without compiling native C++ addons. Gracefully falls back to JSONL scanners on Node 18–21.
- **Accounting accuracy:** Fixes LM Studio's double-counted `input_tokens` (which already includes `cache_read`), prevents Ollama's `eval_count` regex from matching `prompt_eval_count`, and ensures Subscription Payback only divides actively subscribed platform usage by paid subscription fees (never mixing PAYG spend).
- **Rotation-safe monotonic ledger (`src/core/ledger.js`):** Persists daily token history in `~/.agent-ledger/ledger.json` with atomic `ledger.lastgood.json` dual backups. When an agent rotates or truncates old logs, historical dates are preserved monotonically instead of disappearing.
- **Strict zero-prompt-storage contract:** Scanners ignore auth tokens, cookies, API keys, and full prompt bodies; `sanitizeShortTitle` strips file paths and URLs; `--demo --publish` is hard-blocked to keep live hubs authentic.
- **Localhost security (`src/server.js` & `src/providers/remote-ssh.js`):** Binds strictly to `127.0.0.1`; `POST /api/config` enforces `Host`, `Origin`, `Sec-Fetch-Site`, and JSON `Content-Type` checks against CSRF and DNS rebinding; SSH targets pass strict regex allowlists and argument arrays (`execFileSync`, zero shell interpolation).

</details>

## License

[MIT](LICENSE) © [Jeff Feng](https://github.com/jeffkk23) — PRs for additional agent parsers, pricing updates, and localization are welcome.

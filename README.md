# Agent Ledger

**Local-first AI subscription ROI auditor, token-waste doctor, and honest Global / 15-Country token benchmark.**

[简体中文](./README.zh-CN.md) · [Interactive Demo](./docs/index.html) · [Live Hub Worker ($0/mo)](./worker/README.md) · [Technical Roadmap](./docs/ROADMAP.md) · Sibling project: [Agent Office](https://github.com/jeffkk23/agent-office)

---

Most token counters only tell you *"you used 48M tokens yesterday."*
**Agent Ledger** answers the five questions multi-tool AI builders actually care about — with **zero dependencies, zero API keys, and zero fabricated leaderboards**:

1. **Are my $100–$400/mo AI subscriptions paying off — or quietly sitting idle?**
   Configure your real plans (Claude Pro/Max, ChatGPT Plus/Pro, Google AI Pro/Ultra, Cursor) for exact 30-day payback multiples and idle-plan downgrade alerts.
2. **Where are tokens leaking?**
   The built-in **Token Waste Doctor** grades your 30-day prompt cache efficiency (`A–D`), flags uncompacted runaway sessions, and estimates concrete monthly dollars you can save.
3. **How much real money did my local models (or remote Mac Studio / GPU server) save me?**
   Automatically tracks **LM Studio** (fixing `cache_read` double-counting) and **Ollama** locally, plus optional read-only SSH sync for remote Mac Studio / Linux GPU nodes.
4. **Where do I stand globally and in my country — with zero fake handles?**
   Offline mode compares your 30-day output against transparent P25–P99 reference curves across **15 countries/regions** (`US`, `CN`, `JP`, `GB`, `DE`, `SG`, `CA`, `KR`, `IN`, `FR`, `AU`, `HK`, `TW`, `NL`, `BR`). Want real opt-in live rankings? Deploy the included `$0/mo` **Cloudflare Workers + D1** hub in [`worker/`](./worker/README.md) in 3 minutes.
5. **Shareable Proof Without Leaking Secrets**
   - **2x Retina Receipt PNG** stamped with ROI, Local Savings, Global Top %, and Country Top % (all repo names & prompt titles scrubbed)
   - **GitHub Profile SVG Badge** for your README
   - **Terminal ASCII Receipt** (`npx agent-ledger --card`)

## Quick Start (Zero Dependencies · Node >= 18)

```bash
# Scan your real local logs (100% offline, read-only)
npx agent-ledger

# Print crisp ASCII spend receipt & benchmark card directly in terminal
npx agent-ledger --card

# Try instantly with realistic sample data (no local logs required)
npx agent-ledger --demo
npx agent-ledger --demo --preset overpaying --country US
npx agent-ledger --demo --preset local --country CN

# Opt-in publish 6 anonymous numbers to a live Cloudflare Worker leaderboard hub
npx agent-ledger --publish --endpoint https://your-hub.workers.dev --handle yourname --country US

# Print machine-readable JSON audit report
npx agent-ledger --json
```

## Supported Local & Remote Sources (Zero API Keys)

| Source | Local Read-Only Path | Notes |
|---|---|---|
| **Claude Code** | `~/.claude/projects/**/*.jsonl` + `statusline_rate_limits.json` | Message-ID dedup + 5h/7d quota cache |
| **OpenAI Codex** | `~/.codex/sessions/**/*.jsonl` + `state_5.sqlite` | Per-turn delta + SQLite archive recovery (Node >= 22) + quotas |
| **Antigravity / Gemini** | `~/.gemini/antigravity*/brain/**/transcript.jsonl` | Step dedup + pricing map + 5h/7d quota cache |
| **Gemini CLI** | `~/.gemini/tmp/*/chats/session-*.json` | Exact input/cached/output/thoughts split |
| **Cursor** | `Cursor/User/globalStorage/state.vscdb` + `~/.cursor/projects` | Read-only SQLite (Node >= 22) + CLI JSONL |
| **Cline / Roo Code** | `VS Code / Cursor / Windsurf` extension `tasks/*/ui_messages.json` | Exact `tokensIn` / `tokensOut` / cache split |
| **OpenCode / WorkBuddy** | `~/.local/share/opencode`, `~/.workbuddy/projects` | JSONL usage records |
| **LM Studio / Ollama** | `~/.lmstudio/server-logs/*.log`, `~/.ollama/logs/server.log` | Fixes LM Studio `input_tokens` cache-read double counting |
| **Remote GPU / Mac Studio** | Optional read-only SSH (`BatchMode=yes`, configured in UI) | Zero remote install; offline-safe local cache |

## Privacy & Integrity Contract

- **Zero network requests by default**: binds strictly to `127.0.0.1`, zero telemetry.
- **Zero fake users**: offline mode never fabricates fake leaderboard handles.
- **Read-only scanning**: never modifies any AI tool's directory; stores your local ledger in `~/.agent-ledger/`.
- **Never reads credentials or full prompts**: ignores auth tokens, cookies, API keys, and prompt bodies.

## License

MIT © [Jeff Feng](https://github.com/jeffkk23)

# Agent Ledger — Open-Source Program Roadmap (Target: 20,000+ Stars)

> **Positioning**: Not "another token counter." **Agent Ledger** is the financial & efficiency command ledger for multi-tool AI builders — answering the 4 questions existing trackers ignore:
> 1. **Am I actually beating my $100–$400/mo AI subscriptions — or silently wasting money on idle plans?**
> 2. **How much API cost did my local models (LM Studio / Ollama) save me in real dollars?**
> 3. **Which repos and sessions are leaking tokens (low cache hit rate, uncompacted context, runaway loops)?**
> 4. **Give me a privacy-safe, 2x Retina "AI Spend & ROI Card" I actually want to post on X / Reddit / RedNote.**

## Competitive Reality Check (Verified via GitHub API, 2026-12-24)

| Repo | Stars | Core Wedge | Blind Spot Agent Ledger Exploits |
|---|---:|---|---|
| `steipete/CodexBar` | 23,888 | macOS menu bar quota watcher | macOS-only; no cross-OS web analytics, no ROI ledger, no local LLM savings |
| `ccusage/ccusage` | 20,036 | First-mover CLI (`npx ccusage`) | Terminal-only tables; treats flat subscriptions as pure API bills without payback/idle audit |
| `Maciek-roboblog/Claude-Code-Usage-Monitor` | 8,837 | Live terminal burn monitor | Single-vendor (Claude); no multi-tool portfolio |
| `junhoyeo/tokscale` | 6,085 | CLI + Global Leaderboard | Focuses on vanity token volume, not subscription ROI or waste diagnostics |
| `Javis603/token-monitor` | 4,926 | Heavy desktop app (60 tools) | Heavy install friction vs instant `npx agent-ledger` + zero-dependency browser UI |
| `xiufengsun/TokenTracker` | 2,402 | Local dashboard + leaderboard | No deep waste doctor / cache-miss dollar diagnosis / local-vs-cloud offload engine |
| `splunk/token-meter` | 183 | Enterprise-style local meter | Proves generic charts without ROI + social hook plateau under 500 stars |

## Four-Phase Execution Program

### Phase 1 — v0.1 Foundation & Clean-Room Architecture (Current Sprint)
- [x] Zero-dependency Node.js engine (`>=18`), 100% read-only local log scanning, zero network calls, zero prompt capture.
- [x] Modular plugin provider architecture (`src/providers/*.js`) — adding a new AI coding tool takes <60 lines and a single file.
- [x] Built-in 7 providers: **Claude Code**, **OpenAI Codex**, **Antigravity / Gemini**, **Cursor**, **OpenCode**, **LM Studio** (with double-counted cache deduplication), **Ollama**.
- [x] Monotonic crash-safe local ledger (`data/ledger.json` + `.lastgood.json` atomic dual-write) so pruned logs never erase history.
- [x] **Subscription ROI & Idle Plan Auditor**: Interactive plan selector (Claude Pro/Max, ChatGPT Plus/Pro, Google AI Pro/Ultra, Cursor Pro/Ultra) calculating real payback multiple and weighted utilization.
- [x] **Project / Repo Cost Attribution**: Automatically attributes spend by Git repo / working directory (replacing hard-coded personal rules).
- [x] **Token Waste Doctor**: Cache hit-rate health grading, top burn sessions, and concrete dollar-saving recommendations.
- [x] **2x Retina Privacy-Safe Share Card (`AI Spend Receipt`)**: One-click PNG export with all repo names/titles scrubbed by default.
- [x] Instant CLI (`npx agent-ledger`, `--demo`, `--json`, `--port`), bilingual EN/ZH UI (English-first), automated test suite (`npm test`).

### Phase 2 — v0.2 Viral Hooks & Ecosystem Depth (Weeks 1–2)
- [ ] Publish `agent-ledger` to npm so `npx agent-ledger` works worldwide in 3 seconds with zero install.
- [ ] Deploy interactive GitHub Pages live demo (`--demo` static bundle) with 3 realistic presets (*Indie Solo $119/mo*, *Heavy Team Lead $400/mo*, *Local GPU Hybrid*).
- [ ] Add **Terminal ASCII Receipt (`npx agent-ledger --card`)** + **GitHub Profile SVG Badge generator** (organic backlink loop on thousands of dev profiles).
- [ ] Expand providers via community PR template: Windsurf, Cline, Roo Code, GitHub Copilot, Aider, Gemini CLI, Continue, vLLM.
- [ ] Add **Live Burn Rate & Quota Countdown Engine** (5-hour & 7-day rolling window alerts before rate-limit hits).

### Phase 3 — v0.3 Cross-Platform Presence & Multi-Node Sync (Weeks 3–4)
- [ ] Lightweight optional system tray / macOS menu bar companion (`--tray`) for Windows + macOS + Linux (closing `CodexBar`'s Windows/Linux gap).
- [ ] Opt-in SSH / LAN read-only remote worker sync (for Mac Studio / Linux GPU server / home lab users, configurable in UI — zero hardcoded hosts).
- [ ] Cross-link ecosystem with sibling project **[Agent Office](https://github.com/jeffkk23/agent-office)** (*who is working right now* + *what it costs and saves*).

### Phase 4 — v1.0 Distribution & 20k Star Playbook
- [ ] Launch wave 1 (English core): Show HN (*"Show HN: Agent Ledger – Audit whether your $300/mo AI coding subscriptions actually pay off"*), `r/ClaudeAI`, `r/LocalLLaMA`, `r/codex`, `r/cursor`, X thread featuring real receipt cards & cache-miss horror stories.
- [ ] Launch wave 2 (CN dev & creator wave): V2EX, Xiaohongshu, Jike, WeChat Moments with bilingual card exports & 12-second crisp product clip.
- [ ] Monthly **"State of AI Coding Spend"** anonymized opt-in benchmark report (drives recurring Hacker News & tech newsletter backlinks).

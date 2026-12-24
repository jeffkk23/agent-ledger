# Agent Ledger Technical Roadmap

## Shipped (v0.3)
- Zero-dependency local-first Node.js engine (`>= 18`; Node `>= 22` enables native read-only SQLite scanners for Cursor & Codex archives).
- Read-only parsers for Claude Code, OpenAI Codex, Antigravity/Gemini, Gemini CLI, Cursor, Cline, Roo Code, OpenCode, WorkBuddy, LM Studio (with `cache_read` deduplication), Ollama, and optional read-only SSH GPU nodes.
- Rotation-safe monotonic local ledger (`~/.agent-ledger/ledger.json` + `.lastgood.json` dual backup).
- Strict zero-prompt-storage contract: parsers never read or persist prompt bodies.
- Subscription payback audit (apples-to-apples subscribed value vs paid fee) + Token Waste Doctor (explicit separation of cash savings vs quota headroom reclaim).
- Honest offline P25–P99 reference scales across 15 regions + free self-hostable Cloudflare Workers + D1 opt-in live leaderboard (`worker/`).
- 2x Retina privacy-safe PNG receipt export, GitHub Profile SVG badge, terminal ASCII card (`--card`), and zero-server static interactive demo (`docs/index.html`).

## Planned (v0.4+)
- Additional local providers via community PRs: Aider, Continue, GitHub Copilot local telemetry, vLLM server logs.
- Optional lightweight cross-platform system tray / menu bar quota watcher (`--tray`) for Windows, macOS, and Linux.
- Verified pricing table snapshots with explicit effective dates and per-model override support in `~/.agent-ledger/config.json`.
- Exportable monthly CSV / JSON accounting statements for freelancers and solo founders.

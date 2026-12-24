# Agent Ledger

**Local-first AI subscription ROI auditor, token-waste doctor, and multi-agent spend ledger.**

[简体中文](./README.zh-CN.md) · [Program Roadmap](./docs/PROGRAM_ROADMAP.md) · Sibling project: [Agent Office](https://github.com/jeffkk23/agent-office)

---

Most token counters only tell you *"you used 48M tokens yesterday."*
**Agent Ledger** answers the four questions multi-tool AI builders actually care about:

1. **Are my $100–$400/mo AI subscriptions paying off — or quietly sitting idle?**
   Configure your real plans (Claude Pro/Max, ChatGPT Plus/Pro, Google AI Pro/Ultra, Cursor) and get exact 30-day payback multiples and idle-plan downgrade alerts.
2. **Where are tokens leaking?**
   The built-in **Token Waste Doctor** grades your 30-day prompt cache efficiency (`A–D`), flags uncompacted runaway sessions, and estimates concrete monthly dollars you can save.
3. **How much real money did my local models save me?**
   Automatically tracks LM Studio (with double-counted cache deduplication) and Ollama alongside cloud coding agents, computing real API-equivalent savings.
4. **One-click privacy-safe Receipt PNG (`2x Retina`)**
   Export a crisp spend & ROI receipt card with all repo names and session titles automatically stripped.

## Quick Start (Zero Dependencies · Node >= 18)

```bash
# Scan your real local logs (100% offline, read-only)
npx agent-ledger

# Try instantly with realistic sample data (no local logs required)
npx agent-ledger --demo
npx agent-ledger --demo --preset overpaying
npx agent-ledger --demo --preset local

# Print machine-readable JSON audit report
npx agent-ledger --json
```

## Supported Local Sources (Plugin Architecture)

| Provider | Local Read-Only Source | Notes |
|---|---|---|
| **Claude Code** | `~/.claude/projects/**/*.jsonl` + `statusline_rate_limits.json` | Message-ID dedup + 5h/7d quota cache |
| **OpenAI Codex** | `~/.codex/sessions/**/*.jsonl` | Per-turn delta + rate-limit tail parse |
| **Antigravity / Gemini** | `~/.gemini/antigravity*/brain/**/transcript.jsonl` | Step dedup + pricing map + quota cache |
| **LM Studio** | `~/.lmstudio/server-logs/*.log` | Fixes `input_tokens` cache-read double counting |
| **Ollama** | `~/.ollama/logs/server.log` | Prompt/eval counts + savings benchmark |
| **OpenCode / WorkBuddy** | `~/.local/share/opencode`, `~/.workbuddy` | JSONL usage records |

Want to add Cursor, Windsurf, Cline, or vLLM? Drop a single 60-line scanner into `src/providers/` and register it in `src/providers/index.js`.

## Privacy & Safety Contract

- **Zero network requests**: binds strictly to `127.0.0.1`, never phones home, zero telemetry.
- **Read-only scanning**: never modifies `.claude`, `.codex`, `.gemini`, `.lmstudio`, or `.ollama`.
- **Never reads credentials**: ignores auth tokens, cookies, API keys, and full prompt bodies.
- **Crash-safe monotonic ledger**: keeps atomic dual backups (`ledger.json` + `ledger.lastgood.json`) so rotated logs never wipe your history.

## License

MIT © [Jeff Feng](https://github.com/jeffkk23)

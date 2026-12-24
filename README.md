# Agent Ledger

**Local-first AI subscription ROI auditor, token-waste doctor, and Global / Country token leaderboard.**

[简体中文](./README.zh-CN.md) · [Interactive Demo](./docs/index.html) · [Program Roadmap](./docs/PROGRAM_ROADMAP.md) · Sibling project: [Agent Office](https://github.com/jeffkk23/agent-office)

---

Most token counters only tell you *"you used 48M tokens yesterday."*
**Agent Ledger** answers the five questions multi-tool AI builders actually care about:

1. **Where do I rank globally — and inside my own country?**
   Switch between **15 countries/regions** (`US`, `CN`, `JP`, `GB`, `DE`, `SG`, `CA`, `KR`, `IN`, `FR`, `AU`, `HK`, `TW`, `NL`, `BR`) to see your exact **Top % percentile** globally and locally, plus how your 30-day intensity compares to your country's median. Calculated 100% locally with opt-in anonymous sync ready.
2. **Are my $100–$400/mo AI subscriptions paying off — or quietly sitting idle?**
   Configure your real plans (Claude Pro/Max, ChatGPT Plus/Pro, Google AI Pro/Ultra, Cursor) and get exact 30-day payback multiples and idle-plan downgrade alerts.
3. **Where are tokens leaking?**
   The built-in **Token Waste Doctor** grades your 30-day prompt cache efficiency (`A–D`), flags uncompacted runaway sessions, and estimates concrete monthly dollars you can save.
4. **How much real money did my local models save me?**
   Automatically tracks LM Studio (with double-counted cache deduplication) and Ollama alongside cloud coding agents, computing real API-equivalent savings.
5. **Shareable Proof Without Leaking Secrets**
   - **2x Retina Receipt PNG** stamped with ROI, Local Savings, Global Top %, and Country Top % (all repo names & prompt titles stripped)
   - **GitHub Profile SVG Badge** for your README
   - **Terminal ASCII Receipt** (`npx agent-ledger --card`)

## Quick Start (Zero Dependencies · Node >= 18)

```bash
# Scan your real local logs (100% offline, read-only)
npx agent-ledger

# Print crisp ASCII spend receipt & rank card directly in terminal
npx agent-ledger --card

# Try instantly with realistic sample data (no local logs required)
npx agent-ledger --demo
npx agent-ledger --demo --preset overpaying --country US
npx agent-ledger --demo --preset local --country CN

# Print machine-readable JSON audit report
npx agent-ledger --json
```

## Privacy & Safety Contract

- **Zero network requests**: binds strictly to `127.0.0.1`, never phones home, zero telemetry.
- **Read-only scanning**: never modifies `.claude`, `.codex`, `.gemini`, `.lmstudio`, or `.ollama`.
- **Never reads credentials**: ignores auth tokens, cookies, API keys, and full prompt bodies.
- **Crash-safe monotonic ledger**: keeps atomic dual backups (`ledger.json` + `ledger.lastgood.json`) so rotated logs never wipe your history.

## License

MIT © [Jeff Feng](https://github.com/jeffkk23)

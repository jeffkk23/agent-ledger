# Agent Ledger Live Leaderboard Hub (Cloudflare Workers + D1 · $0/mo)

Deploy your own public or team-private live leaderboard in 3 minutes on Cloudflare's free tier:

```bash
cd worker
npx wrangler d1 create agent-ledger-leaderboard
# Paste the returned database_id into wrangler.toml
npx wrangler d1 execute agent-ledger-leaderboard --remote --file=./schema.sql
npx wrangler deploy
```

Then publish your anonymous 6-field metrics from any machine:

```bash
npx agent-ledger --publish --endpoint https://agent-ledger-hub.<your-subdomain>.workers.dev --handle your-handle --country US
```

## Privacy Guarantee
- The worker schema literally has **no columns** for prompts, file paths, repo names, emails, or IP addresses.
- Stale entries older than 45 days automatically age out of active rankings.

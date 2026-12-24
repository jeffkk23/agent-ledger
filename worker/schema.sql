-- Agent Ledger Live Community Leaderboard Schema (Cloudflare D1 / SQLite)
-- Zero PII, zero prompts, zero paths. Stores only 6 anonymous aggregate metrics per opt-in device.

CREATE TABLE IF NOT EXISTS builders (
  device_hash TEXT PRIMARY KEY,
  handle TEXT NOT NULL,
  country TEXT NOT NULL,
  tokens_30d_m REAL NOT NULL DEFAULT 0,
  payback_x REAL NOT NULL DEFAULT 0,
  local_pct REAL NOT NULL DEFAULT 0,
  primary_stack TEXT NOT NULL DEFAULT 'Local AI',
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_builders_global ON builders (tokens_30d_m DESC);
CREATE INDEX IF NOT EXISTS idx_builders_country ON builders (country, tokens_30d_m DESC);
CREATE INDEX IF NOT EXISTS idx_builders_updated ON builders (updated_at DESC);

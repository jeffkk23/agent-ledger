/**
 * Agent Ledger — Free, Self-Hostable Live Community Leaderboard (Cloudflare Workers + D1)
 *
 * Free tier capacity: 100,000 requests/day & 5M D1 reads/day ($0/month).
 * Accepts strictly validated 7-field anonymous payload (deviceHash + 6 metrics); drops stale entries > 45 days.
 */

const VALID_COUNTRIES = new Set(['US','CN','JP','GB','DE','SG','CA','KR','IN','FR','AU','HK','TW','NL','BR']);
const HANDLE_RE = /^[A-Za-z0-9._-]{2,28}$/;
const HASH_RE = /^[a-f0-9]{32,64}$/;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
    const url = new URL(request.url);
    const activeSince = Date.now() - 45 * 86400 * 1000;

    if (url.pathname === '/api/health') {
      return json({ ok: true, service: 'agent-ledger-hub' });
    }

    if (url.pathname === '/api/submit' && request.method === 'POST') {
      const contentLen = Number(request.headers.get('content-length') || 0);
      if (contentLen > 4096) return json({ error: 'Payload too large' }, 413);
      let rawText;
      try {
        rawText = await request.text();
        if (rawText.length > 4096) return json({ error: 'Payload too large' }, 413);
      } catch {
        return json({ error: 'Failed to read body' }, 400);
      }
      let body;
      try { body = JSON.parse(rawText); } catch { return json({ error: 'Invalid JSON' }, 400); }

      const deviceHash = String(body.deviceHash || '').trim();
      const handle = String(body.handle || '').trim();
      const country = String(body.country || '').toUpperCase().trim();
      const tokens30dM = Number(body.tokens30dM);
      const paybackX = Number(body.paybackMultiple ?? 0);
      const localPct = Number(body.localOffloadPct7d ?? 0);
      const primaryStack = String(body.primaryStack || 'Local AI').replace(/[\x00-\x1f\x7f]/g, '').slice(0, 48);

      if (!HASH_RE.test(deviceHash)) return json({ error: 'Invalid anonymous deviceHash' }, 400);
      if (!HANDLE_RE.test(handle)) return json({ error: 'Handle must be 2-28 chars (A-Z, 0-9, ._-)' }, 400);
      if (!VALID_COUNTRIES.has(country)) return json({ error: 'Unsupported country code' }, 400);
      if (!Number.isFinite(tokens30dM) || tokens30dM < 0 || tokens30dM > 100000) {
        return json({ error: 'tokens30dM out of sane bounds (0..100000M)' }, 400);
      }
      if (!Number.isFinite(paybackX) || !Number.isFinite(localPct)) {
        return json({ error: 'Invalid numeric fields' }, 400);
      }

      const now = Date.now();
      await env.DB.prepare(`
        INSERT INTO builders (device_hash, handle, country, tokens_30d_m, payback_x, local_pct, primary_stack, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
        ON CONFLICT(device_hash) DO UPDATE SET
          handle = excluded.handle,
          country = excluded.country,
          tokens_30d_m = excluded.tokens_30d_m,
          payback_x = excluded.payback_x,
          local_pct = excluded.local_pct,
          primary_stack = excluded.primary_stack,
          updated_at = excluded.updated_at
      `).bind(
        deviceHash,
        handle,
        country,
        Math.round(tokens30dM * 10) / 10,
        Math.max(0, Math.min(999, Math.round(paybackX * 10) / 10)),
        Math.max(0, Math.min(100, Math.round(localPct * 10) / 10)),
        primaryStack,
        now
      ).run();

      const rankGlobal = await env.DB.prepare(
        'SELECT COUNT(*) + 1 AS rank FROM builders WHERE updated_at >= ?1 AND tokens_30d_m > ?2'
      ).bind(activeSince, tokens30dM).first();

      const rankCountry = await env.DB.prepare(
        'SELECT COUNT(*) + 1 AS rank FROM builders WHERE updated_at >= ?1 AND country = ?2 AND tokens_30d_m > ?3'
      ).bind(activeSince, country, tokens30dM).first();

      return json({
        ok: true,
        globalRank: rankGlobal ? rankGlobal.rank : 1,
        countryRank: rankCountry ? rankCountry.rank : 1,
      });
    }

    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
      const country = String(url.searchParams.get('country') || 'US').toUpperCase();
      const safeCountry = VALID_COUNTRIES.has(country) ? country : 'US';

      const globalCount = (await env.DB.prepare('SELECT COUNT(*) AS c FROM builders WHERE updated_at >= ?1').bind(activeSince).first())?.c || 0;
      const countryCount = (await env.DB.prepare('SELECT COUNT(*) AS c FROM builders WHERE updated_at >= ?1 AND country = ?2').bind(activeSince, safeCountry).first())?.c || 0;

      const globalRows = (await env.DB.prepare(`
        SELECT handle, country, tokens_30d_m AS tokens30dM, payback_x AS roiX, local_pct AS localPct, primary_stack AS stack
        FROM builders WHERE updated_at >= ?1 ORDER BY tokens_30d_m DESC LIMIT 50
      `).bind(activeSince).all()).results || [];

      const countryRows = (await env.DB.prepare(`
        SELECT handle, country, tokens_30d_m AS tokens30dM, payback_x AS roiX, local_pct AS localPct, primary_stack AS stack
        FROM builders WHERE updated_at >= ?1 AND country = ?2 ORDER BY tokens_30d_m DESC LIMIT 50
      `).bind(activeSince, safeCountry).all()).results || [];

      return json({
        ok: true,
        globalCount,
        countryCount,
        country: safeCountry,
        globalRows,
        countryRows,
      });
    }

    return json({ error: 'Not Found' }, 404);
  },
};

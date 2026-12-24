'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { version: PKG_VERSION } = require('../package.json');
const {
  DEFAULT_DATA_DIR,
  runLiveScan,
  runDemoReport,
  loadConfig,
  saveConfig,
  isValidSshTarget,
  isValidHubUrl,
  fetchLiveLeaderboard,
} = require('./index');

const WEB_DIR = path.join(__dirname, '..', 'web');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(obj));
}

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function isLocalRequestSafe(req, host, port) {
  const reqHost = String(req.headers.host || '').toLowerCase();
  const allowedHosts = new Set([`${host}:${port}`, `localhost:${port}`, host, 'localhost']);
  if (reqHost && !allowedHosts.has(reqHost)) return false;

  const sfs = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (sfs && sfs !== 'same-origin' && sfs !== 'same-site' && sfs !== 'none') return false;

  const origin = req.headers.origin;
  if (origin && origin !== `http://${host}:${port}` && origin !== `http://localhost:${port}`) {
    return false;
  }
  return true;
}

function startServer({ host = '127.0.0.1', port = 18933, demo = false, preset = 'power', dataDir = DEFAULT_DATA_DIR } = {}) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${host}:${port}`);

    if (url.pathname === '/api/health') {
      sendJson(res, 200, { ok: true, name: 'agent-ledger', version: PKG_VERSION, mode: demo ? 'demo' : 'live', port });
      return;
    }

    if (url.pathname === '/api/report' && req.method === 'GET') {
      try {
        const forceDemo = demo || url.searchParams.get('demo') === '1';
        const activePreset = url.searchParams.get('preset') || preset;
        const countryParam = url.searchParams.get('country') || null;
        const forceRemoteSync = url.searchParams.get('syncRemote') === '1';

        let report;
        if (forceDemo) {
          report = runDemoReport({ preset: activePreset, country: countryParam || 'US' });
        } else {
          const cfg = loadConfig(dataDir);
          if (countryParam) cfg.country = countryParam;
          const liveHubData = cfg.leaderboardHubUrl
            ? await fetchLiveLeaderboard(cfg.leaderboardHubUrl, cfg.country || 'US')
            : null;
          report = runLiveScan({ dataDir, configOverride: cfg, forceRemoteSync, liveHubData });
        }
        sendJson(res, 200, report);
      } catch (e) {
        sendJson(res, 500, { error: e.message });
      }
      return;
    }

    if (url.pathname === '/api/config' && req.method === 'GET') {
      sendJson(res, 200, loadConfig(dataDir));
      return;
    }

    if (url.pathname === '/api/config' && req.method === 'POST') {
      if (!isLocalRequestSafe(req, host, port)) {
        sendJson(res, 403, { error: 'Cross-origin or untrusted host write blocked' });
        return;
      }
      const ct = String(req.headers['content-type'] || '').toLowerCase();
      if (!ct.includes('application/json')) {
        sendJson(res, 415, { error: 'Content-Type must be application/json' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const current = loadConfig(dataDir);
        const patch = { ...current };

        if (body.subscriptions && typeof body.subscriptions === 'object') {
          patch.subscriptions = { ...current.subscriptions, ...body.subscriptions };
        }
        if (typeof body.country === 'string' && /^[A-Za-z]{2}$/.test(body.country.trim())) {
          patch.country = body.country.trim().toUpperCase();
        }
        if (typeof body.handle === 'string') {
          patch.handle = body.handle.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 28) || 'anon-builder';
        }
        if (Array.isArray(body.remoteHosts)) {
          const cleaned = body.remoteHosts.map(h => String(h || '').trim()).filter(Boolean);
          for (const h of cleaned) {
            if (!isValidSshTarget(h)) {
              sendJson(res, 400, { error: `Invalid SSH target: ${h}` });
              return;
            }
          }
          patch.remoteHosts = Array.from(new Set(cleaned)).slice(0, 8);
        }
        if (typeof body.leaderboardHubUrl === 'string') {
          const u = body.leaderboardHubUrl.trim();
          if (u && !isValidHubUrl(u)) {
            sendJson(res, 400, { error: 'Leaderboard Hub URL must use https:// or local http://127.0.0.1' });
            return;
          }
          patch.leaderboardHubUrl = u;
        }

        const saved = saveConfig(dataDir, patch);
        sendJson(res, 200, { ok: true, config: saved });
      } catch (e) {
        sendJson(res, 400, { error: e.message });
      }
      return;
    }

    // Static web assets (strict path containment)
    let reqPath = url.pathname === '/' ? '/index.html' : url.pathname;
    const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(WEB_DIR, safePath);
    if (!fullPath.startsWith(WEB_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(fullPath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}

module.exports = { startServer, isLocalRequestSafe };

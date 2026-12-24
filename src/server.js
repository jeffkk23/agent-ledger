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

function isLocalOrigin(req, host, port) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return origin === `http://${host}:${port}` || origin === `http://localhost:${port}`;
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
        let report;
        if (forceDemo) {
          report = runDemoReport({ preset: activePreset, country: countryParam || 'US' });
        } else {
          const cfg = loadConfig(dataDir);
          if (countryParam) cfg.country = countryParam;
          report = runLiveScan({ dataDir, configOverride: cfg });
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
      if (!isLocalOrigin(req, host, port)) {
        sendJson(res, 403, { error: 'Cross-origin write blocked' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const saved = saveConfig(dataDir, body);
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

module.exports = { startServer };

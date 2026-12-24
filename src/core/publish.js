'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Opt-in Live Leaderboard Client (`npx github:jeffkk23/agent-ledger --publish`)
 *
 * Strictly enforces a 7-field anonymous whitelist payload (deviceHash + 6 aggregate metrics).
 * Never transmits prompts, file paths, project names, API keys, or session titles.
 */

function getOrCreateAnonDeviceHash(dataDir) {
  const idFile = path.join(dataDir, 'anon_device_id');
  try {
    if (fs.existsSync(idFile)) {
      const existing = fs.readFileSync(idFile, 'utf8').trim();
      if (/^[a-f0-9]{32,64}$/.test(existing)) return existing;
    }
    fs.mkdirSync(dataDir, { recursive: true });
    const fresh = crypto.randomBytes(24).toString('hex');
    fs.writeFileSync(idFile, fresh, 'utf8');
    return fresh;
  } catch {
    return crypto.randomBytes(24).toString('hex');
  }
}

function isValidHubUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || (u.protocol === 'http:' && (u.hostname === '127.0.0.1' || u.hostname === 'localhost'));
  } catch {
    return false;
  }
}

function buildStrictPublishPayload(report, { dataDir, handle, country } = {}) {
  const preview = (report && report.leaderboard && report.leaderboard.optInPayloadPreview) || {};
  const cleanHandle = String(handle || preview.handle || 'anon-builder')
    .replace(/[^A-Za-z0-9._-]/g, '')
    .slice(0, 28) || 'anon-builder';
  const cleanCountry = String(country || preview.country || 'US').toUpperCase().slice(0, 2);
  return {
    deviceHash: getOrCreateAnonDeviceHash(dataDir),
    handle: cleanHandle,
    country: cleanCountry,
    tokens30dM: Math.max(0, Math.min(500000, Number(preview.tokens30dM) || 0)),
    paybackMultiple: preview.paybackMultiple === null ? 0 : Math.max(0, Math.min(999, Number(preview.paybackMultiple) || 0)),
    localOffloadPct7d: Math.max(0, Math.min(100, Number(preview.localOffloadPct7d) || 0)),
    primaryStack: String(preview.primaryStack || 'Local AI').slice(0, 48),
  };
}

async function publishToHub(hubUrl, payload) {
  if (!isValidHubUrl(hubUrl)) {
    throw new Error('Invalid leaderboard hub URL (must use https:// or local http://127.0.0.1)');
  }
  const base = hubUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/api/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'agent-ledger/0.3' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body;
}

async function fetchLiveLeaderboard(hubUrl, country = 'US') {
  if (!isValidHubUrl(hubUrl)) return null;
  const base = hubUrl.replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${base}/api/leaderboard?country=${encodeURIComponent(country)}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'agent-ledger/0.3' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  isValidHubUrl,
  buildStrictPublishPayload,
  publishToHub,
  fetchLiveLeaderboard,
};

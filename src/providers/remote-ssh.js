'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { tryParseJsonFile, mergeRows } = require('../core/utils');
const { upsertSessionMonotonic } = require('../core/ledger');

/**
 * Generic Read-Only SSH Remote Local-LLM Scanner (Zero Hardcoded Hosts).
 * Lets Mac Studio / Linux GPU server / home-lab builders include remote LM Studio
 * and Ollama inference tokens in their unified ledger with zero remote installation.
 *
 * Security invariants:
 * - Strictly validates SSH target format (rejects shell metacharacters / options).
 * - Uses `execFile` / `spawnSync('ssh', [...])` without a shell (zero command injection).
 * - Runs in read-only BatchMode (never prompts for passwords, never writes to remote disk).
 */

const SAFE_SSH_TARGET_RE = /^[A-Za-z0-9][A-Za-z0-9._@-]{0,127}$/;

const REMOTE_SCAN_PY = `
import sys, os, glob, re, json
from datetime import datetime

known = json.loads(sys.stdin.read() or '{}')
re_ts = re.compile(r'^\\[(\\d{4}-\\d{2}-\\d{2})[ T](\\d{2}):')
re_model = re.compile(r'"model"\\s*:\\s*"([^"]+)"')
re_pt = re.compile(r'"prompt_tokens"\\s*:\\s*(\\d+)')
re_ct = re.compile(r'"completion_tokens"\\s*:\\s*(\\d+)')
re_it = re.compile(r'"input_tokens"\\s*:\\s*(\\d+)')
re_ot = re.compile(r'"output_tokens"\\s*:\\s*(\\d+)')
re_cr = re.compile(r'"cache_read_input_tokens"\\s*:\\s*(\\d+)')
re_cc = re.compile(r'"cache_creation_input_tokens"\\s*:\\s*(\\d+)')

updates = {}
home = os.path.expanduser('~')
patterns = [
    os.path.join(home, '.lmstudio', 'server-logs', '**', '*.log'),
    os.path.join(home, '.cache', 'lm-studio', 'server-logs', '**', '*.log'),
]
files = []
for p in patterns:
    files.extend(glob.glob(p, recursive=True))

for fp in sorted(set(files)):
    try:
        st = os.stat(fp)
    except OSError:
        continue
    k = os.path.basename(fp)
    prev = known.get(k)
    if prev and prev.get('size') == st.st_size and prev.get('mtime') == int(st.st_mtime):
        continue
    bucket = {}
    hours = [0] * 24
    last_date = datetime.fromtimestamp(st.st_mtime).strftime('%Y-%m-%d')
    last_hour = 12
    last_model = 'LM Studio Remote'
    try:
        with open(fp, 'r', encoding='utf-8', errors='ignore') as f:
            for line in f:
                m_ts = re_ts.match(line)
                if m_ts:
                    last_date = m_ts.group(1)
                    last_hour = int(m_ts.group(2)) % 24
                m_mod = re_model.search(line)
                if m_mod:
                    last_model = m_mod.group(1)
                m_pt = re_pt.search(line) or re_it.search(line)
                m_ct = re_ct.search(line) or re_ot.search(line)
                if not m_pt and not m_ct:
                    continue
                inp = int(m_pt.group(1)) if m_pt else 0
                out = int(m_ct.group(1)) if m_ct else 0
                m_cr = re_cr.search(line)
                m_cc = re_cc.search(line)
                cr = int(m_cr.group(1)) if m_cr else 0
                cw = int(m_cc.group(1)) if m_cc else 0
                if cr > 0 and inp >= cr:
                    inp = inp - cr
                tot = inp + cr + cw + out
                if tot <= 0:
                    continue
                hours[last_hour] += tot
                rk = f"{last_date}::{last_model}"
                if rk not in bucket:
                    bucket[rk] = {"date": last_date, "model": f"{last_model} (Remote)", "input": 0, "cacheRead": 0, "cacheWrite": 0, "output": 0, "net": 0, "total": 0, "turns": 0, "hasExactNet": True}
                r = bucket[rk]
                r["input"] += inp; r["cacheRead"] += cr; r["cacheWrite"] += cw; r["output"] += out
                r["net"] += (inp + cw + out); r["total"] += tot; r["turns"] += 1
    except OSError:
        continue
    if bucket:
        updates[k] = {"size": st.st_size, "mtime": int(st.st_mtime), "hours": hours, "rows": list(bucket.values())}

print(json.dumps({"ok": True, "fileCount": len(files), "updates": updates}))
`;

function isValidSshTarget(target) {
  return typeof target === 'string' && SAFE_SSH_TARGET_RE.test(target.trim()) && !target.trim().startsWith('-');
}

function loadRemoteCache(dataDir) {
  const p = path.join(dataDir, 'remote_cache.json');
  const raw = tryParseJsonFile(p);
  return (raw && raw.hosts && typeof raw.hosts === 'object') ? raw : { version: 1, hosts: {} };
}

function saveRemoteCache(dataDir, cache) {
  if (!dataDir) return;
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    const p = path.join(dataDir, 'remote_cache.json');
    const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(cache), 'utf8');
    fs.renameSync(tmp, p);
  } catch {}
}

/**
 * Syncs configured SSH hosts (if stale > 120s or forced) and merges cached rows into ledger.
 */
function syncAndIngestRemoteHosts(ledger, { dataDir, remoteHosts = [], forceSync = false } = {}) {
  const validHosts = (Array.isArray(remoteHosts) ? remoteHosts : [])
    .map(h => (typeof h === 'string' ? h.trim() : (h && typeof h.host === 'string' ? h.host.trim() : '')))
    .filter(isValidSshTarget);

  if (validHosts.length === 0) return { synced: 0, statuses: [] };

  const cache = loadRemoteCache(dataDir);
  const now = Date.now();
  const statuses = [];
  let synced = 0;

  for (const host of validHosts) {
    if (!cache.hosts[host]) cache.hosts[host] = { lastSyncMs: 0, lastStatus: 'never', files: {} };
    const hCache = cache.hosts[host];

    if (forceSync || (now - (hCache.lastSyncMs || 0)) > 120000) {
      const known = {};
      for (const [k, v] of Object.entries(hCache.files || {})) {
        known[k] = { size: v.size, mtime: v.mtime };
      }
      const pyB64 = Buffer.from(REMOTE_SCAN_PY, 'utf8').toString('base64');
      const run = spawnSync('ssh', [
        '-o', 'BatchMode=yes',
        '-o', 'ConnectTimeout=5',
        '-o', 'StrictHostKeyChecking=accept-new',
        host,
        `python3 -c "import base64;exec(base64.b64decode('${pyB64}'))"`,
      ], {
        input: JSON.stringify(known),
        encoding: 'utf8',
        timeout: 15000,
        windowsHide: true,
      });

      if (run.status === 0 && run.stdout) {
        try {
          const parsed = JSON.parse(run.stdout.trim());
          if (parsed && parsed.ok && parsed.updates) {
            for (const [fk, fv] of Object.entries(parsed.updates)) {
              hCache.files[fk] = fv;
            }
            hCache.lastSyncMs = now;
            hCache.lastStatus = 'ok';
            synced++;
          }
        } catch {
          hCache.lastStatus = 'parse_error';
        }
      } else {
        hCache.lastStatus = 'offline_cached';
      }
    }

    // Merge all cached files for this host into ledger
    for (const [fk, fv] of Object.entries(hCache.files || {})) {
      if (!fv || !Array.isArray(fv.rows) || fv.rows.length === 0) continue;
      upsertSessionMonotonic(ledger, `local::remote::${host}::${fk}`, {
        platform: 'local',
        schemaVer: 1,
        project: `Remote GPU (${host})`,
        title: `Remote LM Studio (${fk})`,
        hours: Array.isArray(fv.hours) ? fv.hours : new Array(24).fill(0),
        rows: mergeRows(fv.rows),
      });
    }

    statuses.push({
      host,
      status: hCache.lastStatus,
      files: Object.keys(hCache.files || {}).length,
      lastSyncMs: hCache.lastSyncMs || null,
    });
  }

  saveRemoteCache(dataDir, cache);
  return { synced, statuses };
}

module.exports = {
  id: 'remote-ssh',
  name: 'Remote Local LLM (SSH)',
  isValidSshTarget,
  syncAndIngestRemoteHosts,
};

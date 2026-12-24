'use strict';

const claudeCode = require('./claude-code');
const codex = require('./codex');
const antigravity = require('./antigravity');
const cursorVscode = require('./cursor-vscode');
const geminiCli = require('./gemini-cli');
const localLlm = require('./local-llm');
const extraAgents = require('./extra-agents');
const remoteSsh = require('./remote-ssh');

/**
 * Plugin Registry (10+ AI coding & local LLM sources):
 * Claude Code, Codex (JSONL + SQLite archive), Antigravity/Gemini, Gemini CLI,
 * Cursor (SQLite + CLI), Cline, Roo Code, OpenCode, WorkBuddy, LM Studio, Ollama,
 * plus optional read-only SSH remote GPU/Mac Studio hosts.
 */
const PROVIDERS = [
  claudeCode,
  codex,
  antigravity,
  cursorVscode,
  geminiCli,
  localLlm,
  extraAgents,
];

function scanAllProviders(ledger, options = {}) {
  const stats = {};
  for (const p of PROVIDERS) {
    try {
      stats[p.id] = p.scan(ledger);
    } catch {
      stats[p.id] = 0;
    }
  }
  const remote = remoteSsh.syncAndIngestRemoteHosts(ledger, {
    dataDir: options.dataDir,
    remoteHosts: options.remoteHosts || [],
    forceSync: Boolean(options.forceRemoteSync),
  });
  stats.remote = remote.synced;
  return { stats, remoteStatuses: remote.statuses };
}

function readAllQuotas(nowMs = Date.now()) {
  const quotas = [];
  for (const p of PROVIDERS) {
    if (typeof p.readQuota === 'function') {
      try {
        quotas.push(p.readQuota(nowMs));
      } catch {}
    }
  }
  return quotas;
}

module.exports = {
  PROVIDERS,
  scanAllProviders,
  readAllQuotas,
  isValidSshTarget: remoteSsh.isValidSshTarget,
};

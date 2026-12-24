'use strict';

const { toLocalDate } = require('./utils');

/**
 * Realistic synthetic datasets for `--demo` mode and interactive GitHub Pages preview.
 * Zero personal data; showcases ROI payback, idle subscription detection, cache waste doctor,
 * and local model offload savings across 3 relatable developer personas.
 */

const DEMO_PRESETS = {
  power: {
    label: 'Multi-Tool Power Builder ($219/mo)',
    subscriptions: { claude: 'max5x', codex: 'plus', antigravity: 'ultra5', cursor: 'none' },
    scale: 1.0,
    localBias: 0.28,
    cacheHealth: 0.78,
  },
  overpaying: {
    label: 'Subscription Over-Payer ($420/mo)',
    subscriptions: { claude: 'max20x', codex: 'pro', antigravity: 'pro', cursor: 'none' },
    scale: 0.055,
    localBias: 0.04,
    cacheHealth: 0.34,
  },
  local: {
    label: 'Local-First Hybrid ($40/mo + 128GB GPU)',
    subscriptions: { claude: 'pro', codex: 'plus', antigravity: 'none', cursor: 'none' },
    scale: 1.15,
    localBias: 0.62,
    cacheHealth: 0.84,
  },
};

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildDemoState(presetKey = 'power') {
  const preset = DEMO_PRESETS[presetKey] || DEMO_PRESETS.power;
  const rand = seededRand(presetKey === 'overpaying' ? 202602 : presetKey === 'local' ? 202603 : 202601);
  const now = Date.now();
  const projects = ['agent-office', 'saas-billing-api', 'eval-pipeline', 'docs-site', 'mobile-sync'];
  const sessions = [];

  for (let d = 29; d >= 0; d--) {
    const dayMs = now - d * 86400000;
    const date = toLocalDate(dayMs);
    const weekday = new Date(dayMs).getDay();
    const dayMult = (weekday === 0 || weekday === 6 ? 0.65 : 1.0) * preset.scale * (0.7 + rand() * 0.65);

    const daySpecs = [
      { platform: 'claude', model: 'Claude Opus 4.6', base: 14_500_000, title: 'Refactor streaming parser & add unit tests', proj: projects[d % projects.length] },
      { platform: 'codex', model: 'GPT-5.3 Codex (High)', base: 9_800_000, title: 'Audit SQL migrations and fix race condition', proj: projects[(d + 1) % projects.length] },
      { platform: 'antigravity', model: 'Gemini 4 Pro (High)', base: 11_200_000, title: 'Design interactive charts & review architecture', proj: projects[(d + 2) % projects.length] },
      { platform: 'local', model: 'Qwen3-35B-Instruct (LM Studio)', base: 24_000_000 * preset.localBias / 0.28, title: 'Batch dataset tagging & offline code review', proj: 'eval-pipeline' },
    ];

    for (const sp of daySpecs) {
      if (presetKey === 'overpaying' && sp.platform === 'codex' && d % 3 !== 0) continue;
      const total = Math.round(sp.base * dayMult * (0.65 + rand() * 0.7));
      if (total < 150000) continue;

      const cacheRatio = sp.platform === 'local'
        ? 0.45 + rand() * 0.2
        : Math.max(0.15, Math.min(0.92, preset.cacheHealth + (rand() - 0.5) * 0.22));
      const outputRatio = 0.045 + rand() * 0.035;
      const cacheWriteRatio = sp.platform === 'claude' ? 0.07 : 0.02;

      const output = Math.round(total * outputRatio);
      const cacheRead = Math.round((total - output) * cacheRatio);
      const cacheWrite = Math.round((total - output - cacheRead) * cacheWriteRatio);
      const input = Math.max(1000, total - output - cacheRead - cacheWrite);

      const hours = new Array(24).fill(0);
      const peakHour = sp.platform === 'local' ? 2 : (10 + Math.floor(rand() * 12));
      hours[peakHour % 24] = Math.round(total * 0.65);
      hours[(peakHour + 1) % 24] = total - hours[peakHour % 24];

      sessions.push({
        id: `demo::${sp.platform}::${date}`,
        platform: sp.platform,
        project: sp.proj,
        title: sp.title,
        hours,
        rows: [{
          date,
          model: sp.model,
          total,
          net: input + cacheWrite + output,
          input,
          cacheRead,
          cacheWrite,
          output,
          turns: Math.max(4, Math.round(total / 420000)),
          hasExactNet: true,
        }],
      });
    }
  }

  // Add one intentionally uncompacted "runaway session" so the Waste Doctor has a vivid real-world finding
  const today = toLocalDate(now);
  sessions.push({
    id: 'demo::claude::runaway',
    platform: 'claude',
    project: 'saas-billing-api',
    title: 'Long uncompacted debug loop (148 turns, low cache)',
    hours: Array.from({ length: 24 }, (_, h) => (h === 22 ? 6_800_000 : 0)),
    rows: [{
      date: today,
      model: 'Claude Opus 4.6',
      total: 6_800_000,
      net: 5_100_000,
      input: 4_350_000,
      cacheRead: 1_700_000,
      cacheWrite: 380_000,
      output: 370_000,
      turns: 148,
      hasExactNet: true,
    }],
  });

  const quotas = [
    {
      id: 'claude',
      name: 'Claude Code',
      model: 'Claude Opus 4.6',
      available: true,
      fiveHour: { remainingPct: presetKey === 'overpaying' ? 91 : 38, usedPct: presetKey === 'overpaying' ? 9 : 62, resetAtMs: now + 2.4 * 3600000 },
      weekly:   { remainingPct: presetKey === 'overpaying' ? 88 : 27, usedPct: presetKey === 'overpaying' ? 12 : 73, resetAtMs: now + 46 * 3600000 },
    },
    {
      id: 'antigravity',
      name: 'Antigravity / Gemini',
      model: 'Gemini 4 Pro (High)',
      available: presetKey !== 'local',
      fiveHour: { remainingPct: 64, usedPct: 36, resetAtMs: now + 3.1 * 3600000 },
      weekly:   { remainingPct: 52, usedPct: 48, resetAtMs: now + 82 * 3600000 },
    },
    {
      id: 'codex',
      name: 'OpenAI Codex',
      model: 'GPT-5.3 Codex (High)',
      available: true,
      fiveHour: { remainingPct: presetKey === 'overpaying' ? 96 : 71, usedPct: presetKey === 'overpaying' ? 4 : 29, resetAtMs: now + 4.0 * 3600000 },
      weekly:   { remainingPct: presetKey === 'overpaying' ? 94 : 61, usedPct: presetKey === 'overpaying' ? 6 : 39, resetAtMs: now + 110 * 3600000 },
    },
  ];

  return {
    presetKey,
    presetLabel: preset.label,
    subscriptions: { ...preset.subscriptions },
    sessions,
    quotas,
  };
}

module.exports = {
  DEMO_PRESETS,
  buildDemoState,
};

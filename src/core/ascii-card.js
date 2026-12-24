'use strict';

/**
 * Crisp Terminal ASCII Spend Receipt (`npx github:jeffkk23/agent-ledger --card`).
 * Zero dependencies; designed to screenshot cleanly for X / Reddit / GitHub issues.
 */

function fmtTok(n) {
  const v = Number(n) || 0;
  if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
  return String(Math.round(v));
}

function fmtUsd(n) {
  const v = Number(n) || 0;
  return '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
}

function padRow(left, right, width = 56) {
  const l = String(left);
  const r = String(right);
  const spaces = Math.max(1, width - l.length - r.length);
  return `| ${l}${' '.repeat(spaces)}${r} |`;
}

function renderAsciiReceipt(report) {
  const s = report.summary;
  const d = report.doctor;
  const lb = report.leaderboard;
  const W = 56;
  const line = '+' + '-'.repeat(W + 2) + '+';
  const effCloud = Math.max(s.apiEquivUsdMonth, s.apiEquivUsd30d);
  const roi = s.paybackMultiple !== null ? `${s.paybackMultiple}x ROI` : 'API / LOCAL';

  const out = [
    line,
    padRow('AGENT LEDGER · AI SPEND RECEIPT', report.meta.currentMonth, W),
    line,
    padRow('30d API-Equiv Value', fmtUsd(effCloud), W),
    padRow('Monthly Subscriptions', `${fmtUsd(s.monthlySubscriptionUsd)}/mo (${roi})`, W),
    padRow('Local LLM Savings', `${fmtUsd(s.localSavedUsdAll)} (${s.localOffloadPct7d}% offload)`, W),
    padRow('Cache Health Grade', `Grade ${d.cacheGrade} (${d.cacheHit30Pct ?? '-'}% hit)`, W),
    padRow('Total Tokens Tracked', `${fmtTok(s.totalTokensAll)} (${s.streak.current}d streak)`, W),
    line,
  ];

  if (lb) {
    out.push(padRow('Global Benchmark (30d)', `Top ${lb.global.userTopPct}% (${lb.global.vsMedianX}x median)`, W));
    out.push(padRow(`Country (${lb.country.code}) Scale`, `Top ${lb.country.userTopPct}% (${lb.country.vsMedianX}x median)`, W));
    out.push(line);
  }

  const topRx = (d.prescriptions || [])[0];
  if (topRx) {
    // Privacy-safe summary: never echo project/session titles in shareable CLI receipts
    const safeSummary = topRx.code === 'RUNAWAY_SESSION'
      ? `Long low-cache session detected (~${fmtUsd(topRx.savingsMonthlyUsd)} quota reclaimable)`
      : topRx.en;
    const snippet = safeSummary.length > W - 8 ? safeSummary.slice(0, W - 11) + '...' : safeSummary;
    out.push(padRow('Doctor:', snippet, W));
    out.push(line);
  }

  out.push(padRow('github.com/jeffkk23/agent-ledger', 'Zero-Dep Local Audit', W));
  out.push(line);
  return out.join('\n');
}

module.exports = { renderAsciiReceipt };

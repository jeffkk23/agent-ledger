'use strict';

const {
  PROVIDER_META,
  SUBSCRIPTION_CATALOG,
  calcRowUsd,
  calcLocalSavingsUsd,
  getTierInfo,
} = require('./pricing');
const { toLocalDate, emptyBucket, addBucket, computeStreak } = require('./utils');
const { buildLeaderboard } = require('./leaderboard');

/**
 * Core Analytics Engine:
 * Transforms raw session rows into:
 * 1. Subscription Payback ROI & Idle Plan Audit
 * 2. Local Offload Real Dollar Savings
 * 3. Token Waste Doctor (Cache health grade, runaway sessions, dollar-saving prescriptions)
 * 4. Automatic Repo / Project Cost Attribution
 * 5. Daily trends, 24h rhythm, and coding streak
 */
function buildReport({ sessions, quotas = [], config, mode = 'live', presetKey = null, liveHubData = null, remoteStatuses = [] }) {
  const nowMs = Date.now();
  const today = toLocalDate(nowMs);
  const currentMonth = today.slice(0, 7);
  const cutoff30 = toLocalDate(nowMs - 29 * 86400000);
  const cutoff7 = toLocalDate(nowMs - 6 * 86400000);

  const subscriptions = (config && config.subscriptions) || {};

  const platforms = {};
  for (const [id, meta] of Object.entries(PROVIDER_META)) {
    platforms[id] = {
      ...meta,
      ...emptyBucket(),
      sessions: 0,
      apiEquivUsdAll: 0,
      apiEquivUsdMonth: 0,
      apiEquivUsd30d: 0,
      apiEquivUsdToday: 0,
      localSavedUsdAll: 0,
      localSavedUsdMonth: 0,
    };
  }

  const dailyMap = {};
  const modelMap = {};
  const projectMap = {};
  const hourlyTokens = new Array(24).fill(0);
  const sessionAudits = [];

  let exactInput30 = 0, exactCacheRead30 = 0, exactCacheWrite30 = 0;
  let totalAll = 0, netAll = 0, totalMonth = 0, total30d = 0, totalToday = 0;
  let apiEquivAll = 0, apiEquivMonth = 0, apiEquiv30d = 0, apiEquivToday = 0;
  let localSavedAll = 0, localSavedMonth = 0, localSavedLow = 0, localSavedHigh = 0;
  let total7All = 0, total7Local = 0;

  for (const sess of sessions || []) {
    const plat = platforms[sess.platform] ? sess.platform : 'claude';
    platforms[plat].sessions++;

    if (Array.isArray(sess.hours) && sess.hours.length === 24) {
      for (let h = 0; h < 24; h++) hourlyTokens[h] += Number(sess.hours[h]) || 0;
    }

    let sessTot = 0, sessIn = 0, sessCR = 0, sessCW = 0, sessOut = 0, sessUsd = 0, sessTurns = 0;
    let sessLastDate = '';
    let sessModel = '';

    for (const r of sess.rows || []) {
      if (!r || !r.date || !(r.total > 0)) continue;
      const d = r.date;
      if (d > sessLastDate) sessLastDate = d;
      if (r.model) sessModel = r.model;

      const rowUsd = calcRowUsd(plat, r);
      const rowLocalMid = plat === 'local' ? calcLocalSavingsUsd(r, 'mid') : 0;
      const rowLocalLow = plat === 'local' ? calcLocalSavingsUsd(r, 'conservative') : 0;
      const rowLocalHigh = plat === 'local' ? calcLocalSavingsUsd(r, 'frontier') : 0;

      totalAll += r.total;
      netAll += r.net || 0;
      apiEquivAll += rowUsd;
      localSavedAll += rowLocalMid;
      localSavedLow += rowLocalLow;
      localSavedHigh += rowLocalHigh;

      if (d.startsWith(currentMonth)) {
        totalMonth += r.total;
        apiEquivMonth += rowUsd;
        localSavedMonth += rowLocalMid;
        platforms[plat].apiEquivUsdMonth += rowUsd;
        platforms[plat].localSavedUsdMonth += rowLocalMid;
      }
      if (d >= cutoff30) {
        total30d += r.total;
        apiEquiv30d += rowUsd;
        platforms[plat].apiEquivUsd30d += rowUsd;
        if (plat !== 'local' && r.hasExactNet !== false) {
          exactInput30 += r.input || 0;
          exactCacheRead30 += r.cacheRead || 0;
          exactCacheWrite30 += r.cacheWrite || 0;
        }
      }
      if (d >= cutoff7) {
        total7All += r.total;
        if (plat === 'local') total7Local += r.total;
      }
      if (d === today) {
        totalToday += r.total;
        apiEquivToday += rowUsd;
        platforms[plat].apiEquivUsdToday += rowUsd;
      }

      addBucket(platforms[plat], r);
      platforms[plat].apiEquivUsdAll += rowUsd;
      platforms[plat].localSavedUsdAll += rowLocalMid;

      if (!dailyMap[d]) {
        dailyMap[d] = { date: d, total: 0, net: 0, usd: 0, localSavedUsd: 0, byPlatform: {} };
      }
      dailyMap[d].total += r.total;
      dailyMap[d].net += r.net || 0;
      dailyMap[d].usd += rowUsd;
      dailyMap[d].localSavedUsd += rowLocalMid;
      dailyMap[d].byPlatform[plat] = (dailyMap[d].byPlatform[plat] || 0) + r.total;

      const mKey = `${plat}::${r.model || plat}`;
      if (!modelMap[mKey]) {
        modelMap[mKey] = { platform: plat, model: r.model || plat, ...emptyBucket(), usd: 0, localSavedUsd: 0 };
      }
      addBucket(modelMap[mKey], r);
      modelMap[mKey].usd += rowUsd;
      modelMap[mKey].localSavedUsd += rowLocalMid;

      const proj = sess.project || 'General';
      if (!projectMap[proj]) {
        projectMap[proj] = { name: proj, total: 0, net: 0, usd: 0, localSavedUsd: 0, sessions: 0, platforms: {} };
      }
      projectMap[proj].total += r.total;
      projectMap[proj].net += r.net || 0;
      projectMap[proj].usd += rowUsd;
      projectMap[proj].localSavedUsd += rowLocalMid;
      projectMap[proj].platforms[plat] = (projectMap[proj].platforms[plat] || 0) + r.total;

      sessTot += r.total;
      sessIn += r.input || 0;
      sessCR += r.cacheRead || 0;
      sessCW += r.cacheWrite || 0;
      sessOut += r.output || 0;
      sessUsd += rowUsd;
      sessTurns += r.turns || 0;
    }

    const proj = sess.project || 'General';
    if (projectMap[proj]) projectMap[proj].sessions++;

    if (sessTot > 0 && plat !== 'local') {
      const promptPool = sessIn + sessCR + sessCW;
      const cacheHit = promptPool > 0 ? sessCR / promptPool : 0;
      sessionAudits.push({
        platform: plat,
        model: sessModel || platforms[plat].name,
        project: proj,
        title: sess.title || 'Session',
        lastDate: sessLastDate,
        total: sessTot,
        turns: sessTurns,
        usd: round2(sessUsd),
        cacheHitPct: Math.round(cacheHit * 1000) / 10,
        wasteScore: (sessLastDate >= cutoff30 ? 1 : 0.4) * sessUsd * (1 - Math.min(0.85, cacheHit)),
      });
    }
  }

  // 1. Subscription Payback Audit (ONLY counts API-equivalent value from actively subscribed plans!)
  let monthlySubTotal = 0;
  let subscribedApiValue30d = 0;
  const subAudits = [];
  for (const cat of SUBSCRIPTION_CATALOG) {
    const tierKey = subscriptions[cat.provider] || 'none';
    const tier = getTierInfo(cat.provider, tierKey);
    const plat = platforms[cat.provider];
    const valueMonth = plat ? plat.apiEquivUsdMonth : 0;
    const value30d = plat ? plat.apiEquivUsd30d : 0;
    const effectiveValue = Math.max(valueMonth, value30d); // fair 30d view early in month
    if (tier.monthlyUsd > 0) {
      monthlySubTotal += tier.monthlyUsd;
      subscribedApiValue30d += effectiveValue;
    }

    let status = 'unsubscribed';
    let paybackX = null;
    if (tier.monthlyUsd > 0) {
      paybackX = Math.round((effectiveValue / tier.monthlyUsd) * 10) / 10;
      if (paybackX >= 2.0) status = 'crushing';
      else if (paybackX >= 1.0) status = 'healthy';
      else if (paybackX >= 0.4) status = 'underused';
      else status = 'idle';
    } else if (tier.payg) {
      status = 'payg';
    }

    subAudits.push({
      provider: cat.provider,
      name: PROVIDER_META[cat.provider].name,
      tierKey: tier.key,
      tierLabel: tier.label,
      monthlyUsd: tier.monthlyUsd,
      apiValueMonth: round2(valueMonth),
      apiValue30d: round2(value30d),
      paybackX,
      status,
    });
  }

  const effectiveCloud30d = Math.max(apiEquivMonth, apiEquiv30d);
  // Strict apples-to-apples payback: only subscribed plan value divided by subscribed monthly fee
  const totalPaybackX = monthlySubTotal > 0 ? Math.round((subscribedApiValue30d / monthlySubTotal) * 10) / 10 : null;

  // Weighted weekly quota utilization (weighted by monthly subscription dollars)
  let wNum = 0, wDen = 0;
  const enrichedQuotas = quotas.map(q => {
    const tier = getTierInfo(q.id, subscriptions[q.id] || 'none');
    if (q.available && q.weekly && tier.monthlyUsd > 0) {
      wNum += q.weekly.usedPct * tier.monthlyUsd;
      wDen += tier.monthlyUsd;
    }
    return {
      ...q,
      planLabel: tier.label,
      monthlyUsd: tier.monthlyUsd,
    };
  });
  const weightedWeeklyUtilPct = wDen > 0 ? Math.round((wNum / wDen) * 10) / 10 : null;

  // 2. Token Waste Doctor
  const promptPool30 = exactInput30 + exactCacheRead30 + exactCacheWrite30;
  const cacheHit30Pct = promptPool30 > 0 ? Math.round((exactCacheRead30 / promptPool30) * 1000) / 10 : null;
  let cacheGrade = 'N/A';
  if (cacheHit30Pct !== null) {
    if (cacheHit30Pct >= 75) cacheGrade = 'A';
    else if (cacheHit30Pct >= 55) cacheGrade = 'B';
    else if (cacheHit30Pct >= 35) cacheGrade = 'C';
    else cacheGrade = 'D';
  }

  // Estimate avoidable input spend if cache hit rate were lifted to 75%
  let estimatedAvoidableUsd30d = 0;
  if (cacheHit30Pct !== null && cacheHit30Pct < 75 && promptPool30 > 0) {
    const gapFraction = (75 - cacheHit30Pct) / 100;
    // Rough blended input vs cache-read delta (~$3.5/1M net saving per shifted token)
    estimatedAvoidableUsd30d = round2((promptPool30 * gapFraction * 3.5) / 1e6);
  }

  const hasAnyPayg = subAudits.some(sa => sa.status === 'payg');
  const prescriptions = [];
  for (const sa of subAudits) {
    if (sa.status === 'idle') {
      prescriptions.push({
        severity: 'high',
        code: 'IDLE_SUBSCRIPTION',
        savingType: 'cash',
        provider: sa.provider,
        savingsMonthlyUsd: sa.monthlyUsd,
        en: `${sa.name} (${sa.tierLabel}) generated only $${sa.apiValue30d} API value in 30d (${sa.paybackX}x). Downgrade or cancel to save $${sa.monthlyUsd}/mo in real cash.`,
        zh: `${sa.name}（${sa.tierLabel}）近 30 天仅跑出 $${sa.apiValue30d} 等效 API 价值（${sa.paybackX}x），明显吃灰，降档或退订每月可直接省真金白银 $${sa.monthlyUsd}。`,
      });
    } else if (sa.status === 'underused') {
      prescriptions.push({
        severity: 'medium',
        code: 'UNDERUSED_SUBSCRIPTION',
        savingType: 'cash',
        provider: sa.provider,
        savingsMonthlyUsd: Math.round(sa.monthlyUsd * 0.5),
        en: `${sa.name} is at ${sa.paybackX}x payback ($${sa.apiValue30d} vs $${sa.monthlyUsd}/mo). Shift routine tasks here or step down one tier.`,
        zh: `${sa.name} 当前回本仅 ${sa.paybackX}x（近 30 天 $${sa.apiValue30d} 对比月费 $${sa.monthlyUsd}），建议把日常任务分流过来吃满额度，或降一档省月费。`,
      });
    }
  }

  if (cacheHit30Pct !== null && cacheHit30Pct < 55) {
    prescriptions.push({
      severity: 'high',
      code: 'LOW_CACHE_HIT',
      savingType: hasAnyPayg ? 'cash' : 'quota',
      savingsMonthlyUsd: estimatedAvoidableUsd30d,
      en: hasAnyPayg
        ? `30-day prompt cache hit rate is ${cacheHit30Pct}% (Grade ${cacheGrade}). Compact long threads earlier to save ~$${estimatedAvoidableUsd30d}/mo in API spend.`
        : `30-day prompt cache hit rate is ${cacheHit30Pct}% (Grade ${cacheGrade}). Compact long threads earlier to reclaim ~$${estimatedAvoidableUsd30d}/mo of API-equivalent quota headroom (extends 5h/weekly limits).`,
      zh: hasAnyPayg
        ? `近 30 天缓存命中率仅 ${cacheHit30Pct}%（评级 ${cacheGrade}）。尽早压缩长对话可直接少花约 $${estimatedAvoidableUsd30d}/月 API 费用。`
        : `近 30 天缓存命中率仅 ${cacheHit30Pct}%（评级 ${cacheGrade}）。包月下虽不额外扣现金，但白白浪费了约 $${estimatedAvoidableUsd30d}/月等效算力配额，尽早 /compact 可显著拉长 5h/周额续航。`,
    });
  }

  const runaway = sessionAudits
    .filter(s => s.lastDate >= cutoff30 && s.usd >= 8 && s.cacheHitPct < 50)
    .sort((a, b) => b.wasteScore - a.wasteScore)
    .slice(0, 3);
  if (runaway.length > 0) {
    const top = runaway[0];
    prescriptions.push({
      severity: 'medium',
      code: 'RUNAWAY_SESSION',
      savingType: hasAnyPayg ? 'cash' : 'quota',
      savingsMonthlyUsd: round2(top.usd * 0.5),
      sessionRef: { title: top.title, project: top.project, usd: top.usd, cacheHitPct: top.cacheHitPct, turns: top.turns },
      en: `Recent 30d leak: "${top.title}" (${top.project}) burned $${top.usd} API-equiv with only ${top.cacheHitPct}% cache hit across ${top.turns} turns. Split long debug loops sooner.`,
      zh: `近 30 天最大漏水会话：「${top.title}」（${top.project}）单次烧掉 $${top.usd} 等效算力，${top.turns} 轮对话缓存命中率仅 ${top.cacheHitPct}%，建议长调试尽早 /compact 或重开会话。`,
    });
  }

  const localOffloadPct7d = total7All > 0 ? Math.round((total7Local / total7All) * 1000) / 10 : 0;
  if (localOffloadPct7d < 5 && effectiveCloud30d > 150) {
    prescriptions.push({
      severity: 'low',
      code: 'LOCAL_OFFLOAD_OPPORTUNITY',
      savingType: hasAnyPayg ? 'cash' : 'quota',
      savingsMonthlyUsd: round2(effectiveCloud30d * 0.2),
      en: `Local LLM offload is ${localOffloadPct7d}%. Routing batch summaries, linting, or tagging to Ollama / LM Studio can offload ~20% of cloud burn.`,
      zh: `近 7 天本地模型分流仅 ${localOffloadPct7d}%。把批量摘要、清洗或标注分流到 Ollama / LM Studio，通常可直接卸掉 ~20% 云端算力消耗。`,
    });
  }

  if (prescriptions.length === 0) {
    prescriptions.push({
      severity: 'ok',
      code: 'OPTIMAL',
      savingType: 'none',
      savingsMonthlyUsd: 0,
      en: `Clean ledger: healthy cache efficiency (${cacheHit30Pct ?? '—'}%) and well-balanced subscriptions. Keep riding the ROI wave.`,
      zh: `账本非常健康：缓存效率优良（${cacheHit30Pct ?? '—'}%），订阅性价比均衡，当前没有明显浪费点。`,
    });
  }

  const daily = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));
  const streak = computeStreak(daily.map(d => d.date));
  const topSessions = sessionAudits.sort((a, b) => b.usd - a.usd).slice(0, 8);
  const projects = Object.values(projectMap)
    .map(p => ({ ...p, usd: round2(p.usd), localSavedUsd: round2(p.localSavedUsd) }))
    .sort((a, b) => (b.usd + b.localSavedUsd) - (a.usd + a.localSavedUsd))
    .slice(0, 12);
  const models = Object.values(modelMap)
    .map(m => ({ ...m, usd: round2(m.usd), localSavedUsd: round2(m.localSavedUsd) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 16);

  const activePlatforms = Object.values(platforms)
    .filter(p => p.total > 0)
    .map(p => ({
      ...p,
      apiEquivUsdAll: round2(p.apiEquivUsdAll),
      apiEquivUsdMonth: round2(p.apiEquivUsdMonth),
      apiEquivUsd30d: round2(p.apiEquivUsd30d),
      localSavedUsdAll: round2(p.localSavedUsdAll),
      localSavedUsdMonth: round2(p.localSavedUsdMonth),
    }))
    .sort((a, b) => b.total - a.total);

  const summary = {
    totalTokensAll: totalAll,
    netTokensAll: netAll,
    totalTokensMonth: totalMonth,
    totalTokens30d: total30d,
    totalTokensToday: totalToday,
    apiEquivUsdAll: round2(apiEquivAll),
    apiEquivUsdMonth: round2(apiEquivMonth),
    apiEquivUsd30d: round2(apiEquiv30d),
    apiEquivUsdToday: round2(apiEquivToday),
    monthlySubscriptionUsd: monthlySubTotal,
    subscribedApiEquivUsd30d: round2(subscribedApiValue30d),
    paybackMultiple: totalPaybackX,
    weightedWeeklyUtilPct,
    localSavedUsdAll: round2(localSavedAll),
    localSavedUsdMonth: round2(localSavedMonth),
    localSavedRangeUsd: { low: round2(localSavedLow), mid: round2(localSavedAll), high: round2(localSavedHigh) },
    localOffloadPct7d,
    streak,
  };

  const leaderboard = buildLeaderboard({
    summary,
    platforms: activePlatforms,
    config,
    liveHubData,
  });

  return {
    meta: {
      version: '0.3.0',
      mode,
      presetKey,
      generatedAt: new Date(nowMs).toISOString(),
      today,
      currentMonth,
      sessionCount: (sessions || []).length,
      remoteStatuses,
      remoteHosts: (config && config.remoteHosts) || [],
      leaderboardHubUrl: (config && config.leaderboardHubUrl) || '',
    },
    summary,
    leaderboard,
    subscriptions: {
      catalog: SUBSCRIPTION_CATALOG,
      selected: subscriptions,
      audits: subAudits,
    },
    quotas: enrichedQuotas,
    doctor: {
      cacheHit30Pct,
      cacheGrade,
      estimatedAvoidableUsd30d,
      prescriptions,
      topBurnSessions: topSessions,
    },
    platforms: activePlatforms,
    projects,
    models,
    daily,
    hourlyTokens,
  };
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

module.exports = { buildReport };

'use strict';

/**
 * Honest Global & 15-Country Token Benchmark + Live Opt-In Community Leaderboard
 *
 * Anti-Fake-Data Contract (HN / Reddit / OSS integrity):
 * 1. Offline mode NEVER fabricates fake developer handles or fake leaderboard rows.
 *    Instead, it computes your transparent position on a calibrated log-normal
 *    reference curve (P25 / P50 / P75 / P90 / P99 milestones) for 15 countries/regions.
 * 2. Live Leaderboard rows are ONLY rendered when backed by a real opt-in community
 *    hub (Cloudflare Worker + D1 in `/worker`), where every row is a real developer
 *    who explicitly ran `npx agent-ledger --publish` or opted in via UI.
 */

const COUNTRIES = [
  { code: 'US', nameEn: 'United States',  nameZh: '美国',       flag: '🇺🇸', median30dM: 145, p90M: 820,  p99M: 2800 },
  { code: 'CN', nameEn: 'China',          nameZh: '中国大陆',   flag: '🇨🇳', median30dM: 165, p90M: 940,  p99M: 3200 },
  { code: 'JP', nameEn: 'Japan',          nameZh: '日本',       flag: '🇯🇵', median30dM: 118, p90M: 640,  p99M: 2100 },
  { code: 'GB', nameEn: 'United Kingdom', nameZh: '英国',       flag: '🇬🇧', median30dM: 122, p90M: 690,  p99M: 2250 },
  { code: 'DE', nameEn: 'Germany',        nameZh: '德国',       flag: '🇩🇪', median30dM: 115, p90M: 650,  p99M: 2150 },
  { code: 'SG', nameEn: 'Singapore',      nameZh: '新加坡',     flag: '🇸🇬', median30dM: 158, p90M: 880,  p99M: 2950 },
  { code: 'CA', nameEn: 'Canada',         nameZh: '加拿大',     flag: '🇨🇦', median30dM: 130, p90M: 730,  p99M: 2400 },
  { code: 'KR', nameEn: 'South Korea',    nameZh: '韩国',       flag: '🇰🇷', median30dM: 142, p90M: 790,  p99M: 2600 },
  { code: 'IN', nameEn: 'India',          nameZh: '印度',       flag: '🇮🇳', median30dM: 105, p90M: 610,  p99M: 2050 },
  { code: 'FR', nameEn: 'France',         nameZh: '法国',       flag: '🇫🇷', median30dM: 110, p90M: 620,  p99M: 1980 },
  { code: 'AU', nameEn: 'Australia',      nameZh: '澳大利亚',   flag: '🇦🇺', median30dM: 126, p90M: 710,  p99M: 2300 },
  { code: 'HK', nameEn: 'Hong Kong',      nameZh: '中国香港',   flag: '🇭🇰', median30dM: 152, p90M: 860,  p99M: 2850 },
  { code: 'TW', nameEn: 'Taiwan',         nameZh: '中国台湾',   flag: '🇹🇼', median30dM: 134, p90M: 750,  p99M: 2450 },
  { code: 'NL', nameEn: 'Netherlands',    nameZh: '荷兰',       flag: '🇳🇱', median30dM: 120, p90M: 670,  p99M: 2150 },
  { code: 'BR', nameEn: 'Brazil',         nameZh: '巴西',       flag: '🇧🇷', median30dM: 98,  p90M: 560,  p99M: 1850 },
];

const COUNTRY_MAP = Object.fromEntries(COUNTRIES.map(c => [c.code, c]));
const GLOBAL_REF = { code: 'GLOBAL', nameEn: 'Global', nameZh: '全球', flag: '🌐', median30dM: 132, p90M: 760, p99M: 2650 };

/**
 * Smooth log-normal CDF returning "Top X%" (smaller = higher percentile).
 * Strictly monotonic: higher tokens always produce an equal or smaller Top %.
 */
function computeTopPercent(tokens30dM, medianM, p90M) {
  const val = Math.max(0, Number(tokens30dM) || 0);
  if (val <= 0) return 100;
  const mu = Math.log(Math.max(1, medianM));
  const sigma = Math.max(0.35, (Math.log(Math.max(medianM + 1, p90M)) - mu) / 1.28155);
  const z = (Math.log(val) - mu) / sigma;

  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804 * Math.exp(-0.5 * z * z);
  const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const cdf = z >= 0 ? (1 - d * poly) : (d * poly);
  const topPct = Math.max(0.1, Math.min(99.9, (1 - cdf) * 100));
  return Math.round(topPct * 10) / 10;
}

function getRankTier(topPct) {
  if (topPct <= 1.0)  return { id: 'titan',   en: 'Token Titan',  zh: '算力泰坦' };
  if (topPct <= 5.0)  return { id: 'apex',    en: 'Apex Builder', zh: '顶级极客' };
  if (topPct <= 15.0) return { id: 'power',   en: 'Power User',   zh: '重度玩家' };
  if (topPct <= 40.0) return { id: 'daily',   en: 'Daily Driver', zh: '高频主力' };
  return                     { id: 'starter', en: 'Explorer',     zh: '轻度探索' };
}

function deriveP99(medianM, p90M) {
  const mu = Math.log(Math.max(1, medianM));
  const sigma = Math.max(0.35, (Math.log(Math.max(medianM + 1, p90M)) - mu) / 1.28155);
  return Math.round(Math.exp(mu + sigma * 2.32635));
}

function buildMilestones(ref, userTokens30dM) {
  const mu = Math.log(Math.max(1, ref.median30dM));
  const sigma = Math.max(0.35, (Math.log(Math.max(ref.median30dM + 1, ref.p90M)) - mu) / 1.28155);
  const qVal = z => Math.round(Math.exp(mu + sigma * z));
  const p99Calc = deriveP99(ref.median30dM, ref.p90M);
  return [
    { key: 'P25', labelEn: 'P25 · Casual',     labelZh: 'P25 · 轻度线',   topPct: 75, tokens30dM: qVal(-0.6745), passed: userTokens30dM >= qVal(-0.6745) },
    { key: 'P50', labelEn: 'P50 · Median',     labelZh: 'P50 · 参考中位', topPct: 50, tokens30dM: ref.median30dM,  passed: userTokens30dM >= ref.median30dM },
    { key: 'P75', labelEn: 'P75 · Active',     labelZh: 'P75 · 高频线',   topPct: 25, tokens30dM: qVal(0.6745),  passed: userTokens30dM >= qVal(0.6745) },
    { key: 'P90', labelEn: 'P90 · Top 10%',    labelZh: 'P90 · 前 10%',   topPct: 10, tokens30dM: ref.p90M,        passed: userTokens30dM >= ref.p90M },
    { key: 'P99', labelEn: 'P99 · Top 1%',     labelZh: 'P99 · 前 1%',    topPct: 1,  tokens30dM: p99Calc,       passed: userTokens30dM >= p99Calc },
  ];
}

function computeLiveTopPct(liveRows, totalCount, userTokens30dM) {
  if (!Array.isArray(liveRows) || totalCount < 5) return null;
  const ahead = liveRows.filter(r => (Number(r.tokens30dM) || 0) > userTokens30dM).length;
  const rank = ahead + 1;
  return Math.max(0.1, Math.min(100, Math.round((rank / totalCount) * 1000) / 10));
}

function buildLeaderboard({ summary, platforms, config, liveHubData = null }) {
  const countryCode = (config && config.country && COUNTRY_MAP[config.country]) ? config.country : 'US';
  const country = COUNTRY_MAP[countryCode];
  const handle = (config && config.handle && String(config.handle).trim()) || 'anon-builder';
  const hubUrl = (config && config.leaderboardHubUrl && String(config.leaderboardHubUrl).trim()) || '';

  const tokens30dM = Math.round(((Number(summary.totalTokens30d) || 0) / 1e6) * 10) / 10;
  const topStack = (platforms || []).slice(0, 2).map(p => p.name.split(' ')[0]).join(' + ') || 'Local AI';

  const liveGlobalRows = (liveHubData && Array.isArray(liveHubData.globalRows)) ? liveHubData.globalRows : [];
  const liveGlobalTotal = (liveHubData && Number(liveHubData.globalCount)) || 0;
  const liveCountryRows = (liveHubData && Array.isArray(liveHubData.countryRows)) ? liveHubData.countryRows : [];
  const liveCountryTotal = (liveHubData && Number(liveHubData.countryCount)) || 0;

  const liveGlobalPct = computeLiveTopPct(liveGlobalRows, liveGlobalTotal, tokens30dM);
  const liveCountryPct = computeLiveTopPct(liveCountryRows, liveCountryTotal, tokens30dM);

  const globalTopPct = liveGlobalPct !== null ? liveGlobalPct : computeTopPercent(tokens30dM, GLOBAL_REF.median30dM, GLOBAL_REF.p90M);
  const globalBeatsPct = Math.round((100 - globalTopPct) * 10) / 10;
  const globalTier = getRankTier(globalTopPct);

  const countryTopPct = liveCountryPct !== null ? liveCountryPct : computeTopPercent(tokens30dM, country.median30dM, country.p90M);
  const countryBeatsPct = Math.round((100 - countryTopPct) * 10) / 10;
  const countryTier = getRankTier(countryTopPct);

  const countryRankings = COUNTRIES.map(c => ({
    code: c.code,
    flag: c.flag,
    nameEn: c.nameEn,
    nameZh: c.nameZh,
    median30dM: c.median30dM,
    p90M: c.p90M,
    p99M: deriveP99(c.median30dM, c.p90M),
    userTopPctIfHere: computeTopPercent(tokens30dM, c.median30dM, c.p90M),
  })).sort((a, b) => b.median30dM - a.median30dM);

  // Strictly matches all 7 fields transmitted by `buildStrictPublishPayload`
  const optInPayloadPreview = {
    deviceHash: '<anonymous-local-48hex-id>',
    handle,
    country: countryCode,
    tokens30dM,
    paybackMultiple: summary.paybackMultiple ?? 0,
    localOffloadPct7d: summary.localOffloadPct7d,
    primaryStack: topStack,
  };

  return {
    dataSource: (liveGlobalPct !== null || liveCountryPct !== null) ? 'live_community_hub' : 'offline_reference_curve',
    hubUrl,
    selectedCountry: country,
    userTokens30dM: tokens30dM,
    countries: COUNTRIES.map(c => ({ code: c.code, flag: c.flag, nameEn: c.nameEn, nameZh: c.nameZh })),
    global: {
      median30dM: GLOBAL_REF.median30dM,
      p90M: GLOBAL_REF.p90M,
      p99M: deriveP99(GLOBAL_REF.median30dM, GLOBAL_REF.p90M),
      userTopPct: globalTopPct,
      beatsPct: globalBeatsPct,
      vsMedianX: Math.round((tokens30dM / GLOBAL_REF.median30dM) * 10) / 10,
      tier: globalTier,
      milestones: buildMilestones(GLOBAL_REF, tokens30dM),
      liveRows: liveGlobalRows,
      liveTotalBuilders: liveGlobalTotal,
    },
    country: {
      ...country,
      p99M: deriveP99(country.median30dM, country.p90M),
      userTopPct: countryTopPct,
      beatsPct: countryBeatsPct,
      vsMedianX: country.median30dM > 0 ? Math.round((tokens30dM / country.median30dM) * 10) / 10 : 0,
      tier: countryTier,
      milestones: buildMilestones(country, tokens30dM),
      liveRows: liveCountryRows,
      liveTotalBuilders: liveCountryTotal,
    },
    countryRankings,
    optInPayloadPreview,
  };
}

module.exports = {
  COUNTRIES,
  COUNTRY_MAP,
  GLOBAL_REF,
  computeTopPercent,
  buildLeaderboard,
};

(function () {
  'use strict';

  const STATIC_BUNDLE = window.__STATIC_DEMO_BUNDLE__ || null;

  const I18N = {
    en: {
      subtitle: 'Local-first AI subscription ROI auditor, waste doctor & honest country benchmark',
      privacyOff: 'Privacy: Off',
      privacyOn: 'Privacy: Redacted',
      embedBadge: 'GitHub SVG Badge',
      exportCard: 'Export Receipt PNG',
      lbTitle: 'Global & Country Token Benchmark / Live Hub',
      lbSub: 'Zero fake handles: offline mode compares your 30d tokens against calibrated P25–P99 curves; connect a free Cloudflare Worker hub for real opt-in live rankings',
      tabCountry: 'My Country Scale',
      tabRegions: '15-Country Index',
      tabLive: 'Live Community Hub',
      remoteTitle: 'Remote Local-LLM Nodes (Read-Only SSH)',
      remoteSub: 'Optional: pull LM Studio / Ollama logs from a Mac Studio or Linux GPU box on your LAN/Tailscale',
      addRemote: 'Add & Sync SSH Node',
      doctorTitle: 'Token Waste Doctor',
      doctorSub: 'Actionable findings across idle plans, cache misses, and runaway threads',
      subTitle: 'Subscription ROI Audit',
      subSub: 'Pick your real plans to check payback & spot idle spend',
      quotaTitle: 'Live Quota Gauges',
      quotaSub: 'Read-only local rate-limit caches (5h & 7d windows)',
      trendTitle: '30-Day Spend & Token Ledger',
      trendSub: 'Daily API-equivalent value (cloud) + local offload savings',
      legendCloud: 'Cloud API Equiv.',
      legendLocal: 'Local Saved',
      projectTitle: 'Cost by Project / Repo',
      projectSub: 'Auto-attributed from working directory (never leaves your machine)',
      rhythmTitle: '24h Burn Rhythm & Top Leaks',
      rhythmSub: 'When your agents run + highest-cost single sessions',
      modelTitle: 'Models & Providers Breakdown',
      modelSub: 'Exact token split, cache reads, and API-equivalent value',
      kpiPayback: '30D Subscription Payback',
      kpiLocal: 'Local LLM Savings',
      kpiCache: 'Cache Health Grade',
      kpiTokens: '30D Tokens & Rank',
      noData: 'No local agent logs found yet. Switch to a Demo preset above or run Claude Code / Codex / Antigravity / Ollama.',
      toastSaved: 'Preferences saved & ledger recalculated.',
      toastExported: 'Privacy-safe 2x Retina receipt PNG downloaded (with Global & Country rank).',
      toastCopied: 'Copied to clipboard.',
      badgeModalTitle: 'GitHub Profile SVG Badge',
      badgeModalSub: 'Privacy-safe vector card you can embed in your GitHub Profile README.',
      downloadSvg: 'Download SVG',
      copyMd: 'Copy README Markdown',
      copyPayload: 'Inspect Opt-In Sync JSON',
      status: { crushing: 'Crushing It', healthy: 'Paid Off', underused: 'Underused', idle: 'Idle Plan', payg: 'Pay-as-you-go', unsubscribed: 'Off' },
    },
    zh: {
      subtitle: '纯本地 AI 订阅回本审计 · Token 浪费医生 · 诚实全球/国家段位刻度与活人榜',
      privacyOff: '隐私脱敏：关',
      privacyOn: '隐私脱敏：已开启',
      embedBadge: 'GitHub 主页徽章',
      exportCard: '导出账单排名卡 PNG',
      lbTitle: '全球 & 15 国 Token 段位标尺 / 真实活人榜',
      lbSub: '零假数据承诺：离线默认仅展示 P25–P99 行业参考刻度尺（绝不编造假昵称）；接入免费 Cloudflare Worker 后即切为真实 Opt-in 活人排行榜',
      tabCountry: '本国段位标尺',
      tabRegions: '15 国横比表',
      tabLive: '真实活人榜 Hub',
      remoteTitle: '远端本地模型节点（只读 SSH）',
      remoteSub: '可选：同步家里 Mac Studio 或 Linux GPU 服务器的 LM Studio / Ollama 算力日志（零硬编码）',
      addRemote: '添加并同步 SSH 节点',
      doctorTitle: 'Token 浪费体检医生',
      doctorSub: '自动揪出吃灰订阅、低缓存命中率与失控烧钱会话，直接算可省美元',
      subTitle: '订阅回本审计',
      subSub: '勾选你实际购买的套餐，实时核验回本倍数与吃灰浪费',
      quotaTitle: '实时配额舱',
      quotaSub: '只读本机 5 小时与 7 天配额缓存（零联网、零凭证）',
      trendTitle: '近 30 天算力账本趋势',
      trendSub: '每日云端等效 API 价值 + 本地模型省钱折算',
      legendCloud: '云端等效 API',
      legendLocal: '本地模型省钱',
      projectTitle: '按代码库 / 项目成本归因',
      projectSub: '基于本地工作目录自动归类（绝不上传路径）',
      rhythmTitle: '24 小时作息热力 & 高烧会话',
      rhythmSub: '全天算力活跃分布 + 单次最贵会话清单',
      modelTitle: '模型与平台明细账',
      modelSub: '精确净消耗、缓存命中读取与等效 API 估值',
      kpiPayback: '近 30 天订阅回本倍数',
      kpiLocal: '本地模型真实省钱',
      kpiCache: '缓存效率体检评级',
      kpiTokens: '近 30 天消耗 & 排名',
      noData: '暂未扫到本机 AI 日志。可先在右上角切换 Demo 预设体验。',
      toastSaved: '配置已保存，账本与排行榜已重算。',
      toastExported: '已导出 2x 高清隐私脱敏账单排名卡 PNG（含全球与国家前 % 段位）。',
      toastCopied: '已复制到剪贴板。',
      badgeModalTitle: 'GitHub 主页 SVG 徽章',
      badgeModalSub: '纯本地生成的隐私脱敏矢量徽章，可直接嵌入你的 GitHub 个人主页 README。',
      downloadSvg: '下载 SVG 徽章',
      copyMd: '复制 README 代码',
      copyPayload: '查看 7 字段匿名上报协议',
      status: { crushing: '超值回本', healthy: '已回本', underused: '偏闲置', idle: '严重吃灰', payg: '按量付费', unsubscribed: '未订阅' },
    },
  };

  function detectDefaultCountry() {
    const lang = (navigator.language || '').toUpperCase();
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '').toLowerCase();
    if (lang.includes('CN') || tz.includes('shanghai') || tz.includes('chongqing')) return 'CN';
    if (lang.includes('HK') || tz.includes('hong_kong')) return 'HK';
    if (lang.includes('TW') || tz.includes('taipei')) return 'TW';
    if (lang.includes('JP') || tz.includes('tokyo')) return 'JP';
    if (lang.includes('KR') || tz.includes('seoul')) return 'KR';
    if (lang.includes('SG') || tz.includes('singapore')) return 'SG';
    if (lang.includes('GB') || tz.includes('london')) return 'GB';
    if (lang.includes('DE') || tz.includes('berlin')) return 'DE';
    return 'US';
  }

  const qp = new URLSearchParams(location.search);
  const initialLang = qp.get('lang')
    ? (qp.get('lang') === 'zh' ? 'zh' : 'en')
    : (STATIC_BUNDLE && (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en');

  let state = {
    lang: initialLang,
    privacy: false,
    country: qp.get('country') ? qp.get('country').toUpperCase() : detectDefaultCountry(),
    lbTab: 'country', // 'country' | 'global' | 'regions'
    mode: STATIC_BUNDLE
      ? `demo:${qp.get('preset') || 'power'}`
      : (qp.get('demo') === '1' ? `demo:${qp.get('preset') || 'power'}` : 'live'),
    report: null,
  };

  const $ = id => document.getElementById(id);

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }

  function esc(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtTok(n) {
    const v = Number(n) || 0;
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(Math.round(v));
  }

  function fmtM(m) {
    const v = Number(m) || 0;
    if (v >= 1000) return (v / 1000).toFixed(2) + 'B';
    return v.toFixed(1) + 'M';
  }

  function fmtUsd(n) {
    const v = Number(n) || 0;
    return '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function mask(text, prefix, idx) {
    if (!state.privacy) return text;
    return `${prefix} #${idx + 1}`;
  }

  function applyStaticI18n() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k === 'privacyOff') el.textContent = state.privacy ? t('privacyOn') : t('privacyOff');
      else el.textContent = t(k);
    });
    $('langBtn').textContent = state.lang === 'en' ? '中文' : 'EN';
    $('privacyBtn').classList.toggle('active', state.privacy);
    if ($('badgeModalTitle')) $('badgeModalTitle').textContent = t('badgeModalTitle');
    if ($('badgeModalSub')) $('badgeModalSub').textContent = t('badgeModalSub');
    if ($('downloadSvgBtn')) $('downloadSvgBtn').textContent = t('downloadSvg');
    if ($('copyMdBtn')) $('copyMdBtn').textContent = t('copyMd');
    if ($('copyPayloadBtn')) $('copyPayloadBtn').textContent = t('copyPayload');
  }

  function renderBanner(report) {
    const banner = $('demoBanner');
    if (report.meta.mode === 'demo' || STATIC_BUNDLE) {
      banner.style.display = 'flex';
      banner.innerHTML = state.lang === 'zh'
        ? `<span><strong>交互式开源预览 Demo</strong> · 顶部可随时切换 3 套用户画像与 15 国段位标尺，点「导出账单排名卡」可直接生成分享图</span><span>本机实跑只需一行：<code>npx github:jeffkk23/agent-ledger</code></span>`
        : `<span><strong>Interactive Open-Source Demo</strong> · Switch between 3 developer presets &amp; 15 country benchmarks above, or export a 2x Receipt PNG</span><span>Run on your own machine: <code>npx github:jeffkk23/agent-ledger</code></span>`;
    } else {
      banner.style.display = 'none';
    }
  }

  function populateCountries(report) {
    const sel = $('countrySelect');
    const list = (report.leaderboard && report.leaderboard.countries) || [];
    const cur = (report.leaderboard && report.leaderboard.selectedCountry && report.leaderboard.selectedCountry.code) || state.country;
    state.country = cur;
    sel.innerHTML = list.map(c => {
      const label = state.lang === 'zh' ? `${c.code} · ${c.nameZh}` : `${c.code} · ${c.nameEn}`;
      return `<option value="${esc(c.code)}" ${c.code === cur ? 'selected' : ''}>${esc(label)}</option>`;
    }).join('');
  }

  function renderKpis(report) {
    const s = report.summary;
    const d = report.doctor;
    const lb = report.leaderboard;
    const effCloud = Math.max(s.apiEquivUsdMonth, s.apiEquivUsd30d);
    const hasSub = s.monthlySubscriptionUsd > 0;
    const roiVal = hasSub && s.paybackMultiple !== null ? `${s.paybackMultiple}×` : fmtUsd(effCloud);
    const roiCls = !hasSub ? '' : s.paybackMultiple >= 1.5 ? 'green' : s.paybackMultiple >= 1 ? '' : 'red';
    const roiSub = hasSub
      ? (state.lang === 'zh'
        ? `已订平台 30d 等效 ${fmtUsd(s.subscribedApiEquivUsd30d ?? effCloud)} / 实付 ${fmtUsd(s.monthlySubscriptionUsd)}/月`
        : `${fmtUsd(s.subscribedApiEquivUsd30d ?? effCloud)} subscribed value vs ${fmtUsd(s.monthlySubscriptionUsd)}/mo`)
      : (state.lang === 'zh'
        ? '近 30 天云端 API 等效价值 · 下方勾选订阅测算回本'
        : '30d API-equiv value · pick your plans below for payback');
    const gradeCls = d.cacheGrade === 'A' ? 'green' : d.cacheGrade === 'B' ? '' : d.cacheGrade === 'C' ? 'amber' : d.cacheGrade === 'D' ? 'red' : '';
    const cName = lb ? (state.lang === 'zh' ? lb.country.nameZh : lb.country.code) : '';

    const cards = [
      {
        label: hasSub ? t('kpiPayback') : (state.lang === 'zh' ? '近 30 天云端 API 等效' : '30D Cloud API-Equiv'),
        val: roiVal,
        cls: roiCls,
        sub: roiSub,
      },
      {
        label: t('kpiLocal'),
        val: fmtUsd(s.localSavedUsdAll),
        cls: s.localSavedUsdAll > 0 ? 'green' : '',
        sub: state.lang === 'zh'
          ? `本月省 ${fmtUsd(s.localSavedUsdMonth)} · 近 7 天本地分流 ${s.localOffloadPct7d}%`
          : `${fmtUsd(s.localSavedUsdMonth)} this month · ${s.localOffloadPct7d}% 7d offload`,
      },
      {
        label: t('kpiCache'),
        val: d.cacheGrade === 'N/A' ? '—' : `Grade ${d.cacheGrade}`,
        cls: gradeCls,
        sub: d.cacheHit30Pct !== null
          ? (d.estimatedAvoidableUsd30d > 0
            ? (state.lang === 'zh'
              ? `30 天命中率 ${d.cacheHit30Pct}% · 可省空间 ~${fmtUsd(d.estimatedAvoidableUsd30d)}/月`
              : `${d.cacheHit30Pct}% 30d hit rate · ~${fmtUsd(d.estimatedAvoidableUsd30d)}/mo savable`)
            : (state.lang === 'zh'
              ? `30 天命中率 ${d.cacheHit30Pct}% · 缓存效率极佳`
              : `${d.cacheHit30Pct}% 30d hit rate · Optimal cache efficiency`))
          : '—',
      },
      {
        label: t('kpiTokens'),
        val: lb ? `Top ${lb.country.userTopPct}%` : fmtTok(s.totalTokens30d),
        cls: 'blue',
        sub: lb
          ? (state.lang === 'zh'
            ? `${cName}前 ${lb.country.userTopPct}% · 全球前 ${lb.global.userTopPct}% · 30d ${fmtTok(s.totalTokens30d)}`
            : `${cName} Top ${lb.country.userTopPct}% · Global Top ${lb.global.userTopPct}% · ${fmtTok(s.totalTokens30d)}`)
          : `Today ${fmtTok(s.totalTokensToday)}`,
      },
    ];

    $('kpiGrid').innerHTML = cards.map(c => `
      <div class="kpi">
        <div class="kpi-label">${esc(c.label)}</div>
        <div class="kpi-val ${c.cls}">${esc(c.val)}</div>
        <div class="kpi-sub">${esc(c.sub)}</div>
      </div>
    `).join('');
  }

  function renderLeaderboard(report) {
    const lb = report.leaderboard;
    if (!lb) return;
    const isZh = state.lang === 'zh';
    const c = lb.country;
    const g = lb.global;
    const cName = isZh ? c.nameZh : c.nameEn;

    $('tabCountry').classList.toggle('active', state.lbTab === 'country');
    $('tabRegions').classList.toggle('active', state.lbTab === 'regions');
    $('tabLive').classList.toggle('active', state.lbTab === 'live');
    $('tabCountry').textContent = isZh ? `${cName}标尺` : `${c.code} Scale`;

    const isLiveHub = lb.dataSource === 'live_community_hub';
    $('lbHero').innerHTML = `
      <div class="lb-stat highlight">
        <div class="lb-stat-label"><span class="cc-tag">${esc(c.code)}</span>${isZh ? `${esc(cName)} 段位（近 30 天）` : `${esc(cName)} Benchmark (30d)`}</div>
        <div class="lb-stat-val">${isZh ? `前 ${c.userTopPct}%` : `Top ${c.userTopPct}%`}</div>
        <div class="lb-stat-sub">${isZh
          ? `你的 30d 用量 ${fmtM(lb.userTokens30dM)} · 当地中位数的 ${c.vsMedianX}×（超过 ${c.beatsPct}% 参考分布）`
          : `Your 30d: ${fmtM(lb.userTokens30dM)} · ${c.vsMedianX}× ${c.code} median (above ${c.beatsPct}% of curve)`}</div>
        <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${Math.min(100, c.beatsPct)}%"></div></div>
      </div>
      <div class="lb-stat">
        <div class="lb-stat-label">${isZh ? '全球参考段位' : 'Global Reference Scale'}</div>
        <div class="lb-stat-val">${isZh ? `前 ${g.userTopPct}%` : `Top ${g.userTopPct}%`}</div>
        <div class="lb-stat-sub">${isZh
          ? `全球中位数 ${fmtM(g.median30dM)} · 你的消耗是全球中位数的 ${g.vsMedianX}×`
          : `Global median ${fmtM(g.median30dM)} · ${g.vsMedianX}× global median`}</div>
      </div>
      <div class="lb-stat">
        <div class="lb-stat-label">${isZh ? '算力段位与数据源' : 'Tier & Data Integrity'}</div>
        <div class="lb-stat-val">${esc(isZh ? c.tier.zh : c.tier.en)}</div>
        <div class="lb-stat-sub">${isLiveHub
          ? (isZh ? `已连真实活人榜（${g.liveTotalBuilders} 名真实开发者）` : `Connected to Live Hub (${g.liveTotalBuilders} real opt-in builders)`)
          : (isZh ? '离线参考刻度模式 · 零联网 · 零假人昵称' : 'Offline reference curve · Zero network · Zero fake handles')}</div>
      </div>
    `;

    if (state.lbTab === 'regions') {
      $('lbTableWrap').innerHTML = `
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>${isZh ? '国家 / 地区' : 'Country / Region'}</th>
              <th class="num">${isZh ? 'P50 中位数' : 'P50 Median'}</th>
              <th class="num">${isZh ? 'P90 前 10%' : 'P90 Top 10%'}</th>
              <th class="num">${isZh ? 'P99 前 1%' : 'P99 Top 1%'}</th>
              <th class="num">${isZh ? '你放该国排名前' : 'Your Percentile There'}</th>
            </tr>
          </thead>
          <tbody>
            ${lb.countryRankings.map((r, i) => `
              <tr class="${r.code === c.code ? 'row-you' : ''}" data-pick-country="${esc(r.code)}" style="cursor:pointer;">
                <td>${i + 1}</td>
                <td><span class="cc-tag">${esc(r.code)}</span><strong>${esc(isZh ? r.nameZh : r.nameEn)}</strong> ${r.code === c.code ? `<span class="you-pill">${isZh ? '当前' : 'SELECTED'}</span>` : ''}</td>
                <td class="num">${fmtM(r.median30dM)}</td>
                <td class="num">${fmtM(r.p90M)}</td>
                <td class="num">${fmtM(r.p99M)}</td>
                <td class="num"><strong>Top ${r.userTopPctIfHere}%</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
      $('lbTableWrap').querySelectorAll('[data-pick-country]').forEach(tr => {
        tr.addEventListener('click', () => switchCountry(tr.dataset.pickCountry));
      });
    } else if (state.lbTab === 'live') {
      if (isLiveHub && (c.liveRows.length > 0 || g.liveRows.length > 0)) {
        const rows = c.liveRows.length > 0 ? c.liveRows : g.liveRows;
        $('lbTableWrap').innerHTML = `
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>${isZh ? '真实开发者（Opt-in）' : 'Opt-In Builder'}</th>
                <th>${isZh ? '主力工具栈' : 'Primary Stack'}</th>
                <th class="num">${isZh ? '30 天 Token' : '30d Tokens'}</th>
                <th class="num">${isZh ? '订阅 ROI' : 'Sub ROI'}</th>
                <th class="num">${isZh ? '本地分流' : 'Local %'}</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, idx) => {
                const safeRoi = Number.isFinite(Number(r.roiX)) && Number(r.roiX) > 0 ? `${Number(r.roiX).toFixed(1)}×` : '—';
                const safeLocal = Number.isFinite(Number(r.localPct)) ? `${Number(r.localPct).toFixed(1)}%` : '0%';
                return `
                <tr>
                  <td>${idx + 1}</td>
                  <td><strong>${esc(r.handle)}</strong> <span class="tag">${esc(r.country)}</span></td>
                  <td><span class="tag">${esc(r.stack)}</span></td>
                  <td class="num"><strong>${fmtM(r.tokens30dM)}</strong></td>
                  <td class="num">${safeRoi}</td>
                  <td class="num">${safeLocal}</td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        `;
      } else {
        const isLiveMode = report.meta.mode === 'live' && !STATIC_BUNDLE;
        $('lbTableWrap').innerHTML = `
          <div class="hub-box">
            <div><strong>${isZh ? '为什么这里默认是空的？（反假榜铁律）' : 'Why is the Live Leaderboard empty by default? (Zero Fake-User Policy)'}</strong></div>
            <div class="muted">${isZh
              ? 'Agent Ledger 绝不在代码里伪造任何假用户名来凑排行榜。要启用真正的全球/国家活人排行榜，只需 3 分钟免费部署仓内自带的 Cloudflare Workers + D1 后端（<code>worker/</code>，0 元/月），然后粘贴 Hub 地址或运行：'
              : 'Agent Ledger never fabricates fake developer handles. To enable real global & country rankings, deploy the included $0/mo Cloudflare Workers + D1 hub (<code>worker/</code>) in 3 minutes, then connect it here or run:'}</div>
            <div><code>npx github:jeffkk23/agent-ledger --publish --endpoint https://your-hub.workers.dev --handle yourname --country ${esc(c.code)}</code></div>
            ${isLiveMode ? `
              <div class="remote-bar" style="margin:4px 0 0;">
                <input id="hubUrlInput" class="ctrl-input" type="url" value="${esc(report.meta.leaderboardHubUrl || '')}" placeholder="https://agent-ledger-hub.yourname.workers.dev" />
                <button id="saveHubBtn" class="ctrl-btn ctrl-primary" type="button">${isZh ? '连接活人榜 Hub' : 'Connect Live Hub'}</button>
              </div>
            ` : ''}
          </div>
        `;
        const saveBtn = $('saveHubBtn');
        if (saveBtn) {
          saveBtn.addEventListener('click', async () => {
            const urlVal = ($('hubUrlInput').value || '').trim();
            const r = await fetch('/api/config', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ leaderboardHubUrl: urlVal }),
            });
            if (!r.ok) {
              const err = await r.json().catch(() => ({}));
              showToast(err.error || 'Invalid URL');
              return;
            }
            showToast(t('toastSaved'));
            loadReport();
          });
        }
      }
    } else {
      // Honest Benchmark Scale (P25 / P50 / P75 / P90 / P99 milestones)
      const ms = c.milestones || [];
      $('lbTableWrap').innerHTML = `
        <div class="scale-grid">
          ${ms.map(m => `
            <div class="milestone ${m.passed ? 'passed' : ''}">
              <div class="milestone-k">${esc(isZh ? m.labelZh : m.labelEn)} ${m.passed ? '✓' : ''}</div>
              <div class="milestone-v">${fmtM(m.tokens30dM)}</div>
              <div class="milestone-s">${m.passed
                ? (isZh ? `已超越（你：${fmtM(lb.userTokens30dM)}）` : `Passed (You: ${fmtM(lb.userTokens30dM)})`)
                : (isZh ? `还差 ${fmtM(Math.max(0, m.tokens30dM - lb.userTokens30dM))}` : `${fmtM(Math.max(0, m.tokens30dM - lb.userTokens30dM))} away`)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    $('lbFoot').innerHTML = isZh
      ? `<span>✅ 透明诚实声明：离线模式严格基于公开社区参考刻度（P25–P99）计算，零联网、零虚构榜单。真实活人榜由 <code>worker/</code> 免费自托管。</span><span>点右上角「导出账单排名卡 PNG」可把全球 &amp; ${cName}前 ${c.userTopPct}% 印在分享图上</span>`
      : `<span>✅ Zero fake users: offline scale uses calibrated P25–P99 reference curves with zero network calls. Real opt-in rankings run via <code>worker/</code>.</span><span>Click "Export Receipt PNG" to stamp Global Top ${g.userTopPct}% &amp; ${c.code} Top ${c.userTopPct}% on your card.</span>`;
  }

  function renderRemoteNodes(report) {
    const card = $('remoteCard');
    if (STATIC_BUNDLE || report.meta.mode === 'demo') {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';
    const hosts = report.meta.remoteHosts || [];
    const statuses = report.meta.remoteStatuses || [];
    const isZh = state.lang === 'zh';
    $('remoteStatusPill').textContent = hosts.length > 0
      ? (isZh ? `已配置 ${hosts.length} 台远端节点` : `${hosts.length} SSH node(s)`)
      : (isZh ? '未配置（可选）' : 'None configured');

    $('remoteList').innerHTML = hosts.map(h => {
      const st = statuses.find(s => s.host === h);
      const badge = st ? `${st.status} · ${st.files} logs` : 'ready';
      return `
        <span class="remote-chip">
          <span>🖥️ ${esc(h)} <small style="color:var(--muted)">(${esc(badge)})</small></span>
          <button type="button" data-del-host="${esc(h)}" title="Remove">✕</button>
        </span>
      `;
    }).join('');

    $('remoteList').querySelectorAll('[data-del-host]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const next = hosts.filter(x => x !== btn.dataset.delHost);
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ remoteHosts: next }),
        });
        showToast(t('toastSaved'));
        loadReport();
      });
    });
  }

  function renderDoctor(report) {
    const rxs = report.doctor.prescriptions || [];
    const cashSavable = rxs.filter(r => r.savingType === 'cash').reduce((a, r) => a + (Number(r.savingsMonthlyUsd) || 0), 0);
    const quotaReclaim = rxs.filter(r => r.savingType === 'quota').reduce((a, r) => a + (Number(r.savingsMonthlyUsd) || 0), 0);
    const badge = $('doctorBadge');
    if (cashSavable > 0) {
      badge.className = 'pill pill-red';
      badge.textContent = state.lang === 'zh'
        ? `可真省月费 ~${fmtUsd(cashSavable)}/月`
        : `Save ~${fmtUsd(cashSavable)}/mo cash`;
    } else if (quotaReclaim > 0) {
      badge.className = 'pill pill-amber';
      badge.textContent = state.lang === 'zh'
        ? `可释放等效算力 ~${fmtUsd(quotaReclaim)}/月`
        : `Reclaim ~${fmtUsd(quotaReclaim)}/mo quota`;
    } else {
      badge.className = 'pill pill-green';
      badge.textContent = state.lang === 'zh' ? '状态健康' : 'Healthy Ledger';
    }

    $('prescriptionsList').innerHTML = rxs.map(r => {
      let tag = '';
      if (r.savingsMonthlyUsd > 0) {
        tag = r.savingType === 'cash'
          ? (state.lang === 'zh' ? `真省 ~${fmtUsd(r.savingsMonthlyUsd)}/月` : `Save ~${fmtUsd(r.savingsMonthlyUsd)}/mo cash`)
          : (state.lang === 'zh' ? `释放算力 ~${fmtUsd(r.savingsMonthlyUsd)}/月` : `Reclaim ~${fmtUsd(r.savingsMonthlyUsd)}/mo quota`);
      }
      let txt = state.lang === 'zh' ? r.zh : r.en;
      if (state.privacy && r.code === 'RUNAWAY_SESSION' && r.sessionRef) {
        txt = state.lang === 'zh'
          ? `近 30 天最大漏水会话：「Session #1」（Repo #1）单次烧掉 $${r.sessionRef.usd} 等效算力，${r.sessionRef.turns} 轮对话缓存命中率仅 ${r.sessionRef.cacheHitPct}%，建议长调试尽早 /compact。`
          : `Recent 30d leak: "Session #1" (Repo #1) burned $${r.sessionRef.usd} API-equiv with only ${r.sessionRef.cacheHitPct}% cache hit across ${r.sessionRef.turns} turns. Split long debug loops sooner.`;
      }
      return `
        <div class="rx-item ${esc(r.severity)}">
          <div class="rx-text">${esc(txt)}</div>
          ${tag ? `<div class="rx-save">${tag}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderSubscriptions(report) {
    $('subTotalPill').textContent = `${fmtUsd(report.summary.monthlySubscriptionUsd)}/mo`;
    const isDemo = report.meta.mode === 'demo' || Boolean(STATIC_BUNDLE);
    const audits = report.subscriptions.audits || [];
    const catalog = report.subscriptions.catalog || [];

    $('subAuditList').innerHTML = audits.map(a => {
      const cat = catalog.find(c => c.provider === a.provider);
      const pillCls = a.status === 'crushing' || a.status === 'healthy' ? 'pill-green'
        : a.status === 'idle' ? 'pill-red'
        : a.status === 'underused' ? 'pill-amber' : 'pill-neutral';
      const stText = t('status')[a.status] || a.status;
      const metaLine = a.monthlyUsd > 0
        ? (state.lang === 'zh'
          ? `近 30 天等效 ${fmtUsd(a.apiValue30d)} · 回本 ${a.paybackX}×`
          : `30d value ${fmtUsd(a.apiValue30d)} · ${a.paybackX}× payback`)
        : (state.lang === 'zh' ? `近 30 天等效 ${fmtUsd(a.apiValue30d)}` : `30d value ${fmtUsd(a.apiValue30d)}`);

      const opts = (cat ? cat.tiers : []).map(tier =>
        `<option value="${esc(tier.key)}" ${tier.key === a.tierKey ? 'selected' : ''}>${esc(tier.label)}</option>`
      ).join('');

      return `
        <div class="sub-row">
          <div>
            <div class="sub-name">${esc(a.name)}</div>
            <div class="sub-meta">${esc(metaLine)}</div>
          </div>
          <select class="sub-select" data-provider="${esc(a.provider)}" ${isDemo ? 'disabled title="Available in Live Local Scan mode"' : ''}>
            ${opts}
          </select>
          <span class="pill ${pillCls}">${esc(stText)}</span>
        </div>
      `;
    }).join('');

    if (!isDemo) {
      $('subAuditList').querySelectorAll('.sub-select').forEach(sel => {
        sel.addEventListener('change', async () => {
          const nextSubs = { ...(report.subscriptions.selected || {}) };
          nextSubs[sel.dataset.provider] = sel.value;
          await fetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscriptions: nextSubs, country: state.country }),
          });
          showToast(t('toastSaved'));
          loadReport();
        });
      });
    }
  }

  function renderQuotas(report) {
    const w = report.summary.weightedWeeklyUtilPct;
    $('weightedUtilPill').textContent = w !== null
      ? (state.lang === 'zh' ? `月费加权周消耗 ${w}%` : `Weighted Weekly: ${w}%`)
      : '—';

    const list = report.quotas || [];
    if (list.length === 0) {
      $('quotaList').innerHTML = `<div class="empty">${esc(t('noData'))}</div>`;
      return;
    }

    $('quotaList').innerHTML = list.map(q => {
      if (!q.available) {
        return `<div class="quota-item"><div class="quota-top"><span>${esc(q.name)}</span><span class="muted">${state.lang === 'zh' ? '未检测到本地配额缓存' : 'No local quota cache'}</span></div></div>`;
      }
      const mkBar = (lbl, obj) => {
        if (!obj) return '';
        const cls = obj.usedPct >= 85 ? 'danger' : obj.usedPct >= 65 ? 'warn' : '';
        return `
          <div class="bar-row">
            <span>${lbl}</span>
            <div class="bar-track"><div class="bar-fill ${cls}" style="width:${Math.min(100, obj.usedPct)}%"></div></div>
            <span style="text-align:right">${obj.remainingPct}%</span>
          </div>
        `;
      };
      return `
        <div class="quota-item">
          <div class="quota-top">
            <span>${esc(q.name)} <span class="muted" style="font-weight:500">${esc(q.model || '')}</span></span>
            <span class="tag">${esc(q.planLabel || '')}</span>
          </div>
          ${mkBar(state.lang === 'zh' ? '5h 剩余' : '5h left', q.fiveHour)}
          ${mkBar(state.lang === 'zh' ? '7d 剩余' : '7d left', q.weekly)}
        </div>
      `;
    }).join('');
  }

  function renderDailyChart(report) {
    const days = (report.daily || []).slice(-30);
    if (days.length === 0) {
      $('dailyChart').innerHTML = `<div class="empty">${esc(t('noData'))}</div>`;
      return;
    }
    const maxVal = Math.max(1, ...days.map(d => (d.usd || 0) + (d.localSavedUsd || 0)));
    const w = Math.max(640, days.length * 36);
    const h = 190;
    const padL = 44, padR = 12, padT = 16, padB = 28;
    const plotH = h - padT - padB;
    const colW = (w - padL - padR) / days.length;

    const bars = days.map((d, i) => {
      const x = padL + i * colW + 4;
      const bw = Math.max(8, colW - 8);
      const cloudH = ((d.usd || 0) / maxVal) * plotH;
      const localH = ((d.localSavedUsd || 0) / maxVal) * plotH;
      const yCloud = padT + plotH - cloudH;
      const yLocal = yCloud - localH;
      const showLbl = i === 0 || i === days.length - 1 || i % 5 === 0;
      return `
        <g>
          <title>${d.date} · Cloud ${fmtUsd(d.usd)} · Local saved ${fmtUsd(d.localSavedUsd)} · ${fmtTok(d.total)} tok</title>
          <rect x="${x.toFixed(1)}" y="${yLocal.toFixed(1)}" width="${bw.toFixed(1)}" height="${localH.toFixed(1)}" rx="3" fill="#16a34a" />
          <rect x="${x.toFixed(1)}" y="${yCloud.toFixed(1)}" width="${bw.toFixed(1)}" height="${cloudH.toFixed(1)}" rx="3" fill="#0f172a" />
          ${showLbl ? `<text x="${(x + bw / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#64748b" font-family="ui-monospace,monospace">${d.date.slice(5)}</text>` : ''}
        </g>
      `;
    }).join('');

    $('dailyChart').innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="30 day daily spend chart">
        <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#f1f5f9" />
        <line x1="${padL}" y1="${padT + plotH / 2}" x2="${w - padR}" y2="${padT + plotH / 2}" stroke="#f1f5f9" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#e2e8f0" />
        <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="10" fill="#64748b" font-family="ui-monospace,monospace">${fmtUsd(maxVal)}</text>
        <text x="${padL - 6}" y="${padT + plotH / 2 + 4}" text-anchor="end" font-size="10" fill="#64748b" font-family="ui-monospace,monospace">${fmtUsd(maxVal / 2)}</text>
        <text x="${padL - 6}" y="${padT + plotH + 4}" text-anchor="end" font-size="10" fill="#64748b" font-family="ui-monospace,monospace">$0</text>
        ${bars}
      </svg>
    `;
  }

  function renderProjects(report) {
    const projs = report.projects || [];
    if (projs.length === 0) {
      $('projectList').innerHTML = `<div class="empty">${esc(t('noData'))}</div>`;
      return;
    }
    $('projectList').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>${state.lang === 'zh' ? '项目 / 目录' : 'Project / Repo'}</th>
            <th class="num">${state.lang === 'zh' ? '会话' : 'Sessions'}</th>
            <th class="num">Tokens</th>
            <th class="num">${state.lang === 'zh' ? '云端等效' : 'Cloud Equiv'}</th>
          </tr>
        </thead>
        <tbody>
          ${projs.map((p, idx) => `
            <tr>
              <td><strong>${esc(mask(p.name, 'Repo', idx))}</strong></td>
              <td class="num">${p.sessions}</td>
              <td class="num">${fmtTok(p.total)}</td>
              <td class="num">${fmtUsd(p.usd)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderRhythmAndLeaks(report) {
    const hrs = report.hourlyTokens || new Array(24).fill(0);
    const maxH = Math.max(1, ...hrs);
    $('hourlyChart').innerHTML = hrs.map((v, h) => {
      const pct = Math.max(4, Math.round((v / maxH) * 100));
      const isPeak = v > 0 && v >= maxH * 0.7;
      return `
        <div class="h-col" title="${String(h).padStart(2, '0')}:00 · ${fmtTok(v)} tokens">
          <div class="h-bar ${isPeak ? 'peak' : ''}" style="height:${pct}%"></div>
          <span class="h-lbl">${h % 4 === 0 ? String(h).padStart(2, '0') : ''}</span>
        </div>
      `;
    }).join('');

    const sess = (report.doctor.topBurnSessions || []).slice(0, 5);
    if (sess.length === 0) {
      $('topSessions').innerHTML = '';
      return;
    }
    $('topSessions').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>${state.lang === 'zh' ? '高消耗会话' : 'Top Burn Session'}</th>
            <th class="num">${state.lang === 'zh' ? '缓存' : 'Cache'}</th>
            <th class="num">${state.lang === 'zh' ? '估值' : 'Cost'}</th>
          </tr>
        </thead>
        <tbody>
          ${sess.map((s, idx) => `
            <tr>
              <td>
                <div>${esc(mask(s.title, 'Session', idx))}</div>
                <div class="muted" style="font-size:11px">${esc(mask(s.project, 'Repo', idx))} · ${esc(s.platform)} · ${s.turns}t</div>
              </td>
              <td class="num" style="color:${s.cacheHitPct < 45 ? 'var(--red)' : 'var(--ink)'}">${s.cacheHitPct}%</td>
              <td class="num"><strong>${fmtUsd(s.usd)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderModels(report) {
    const models = report.models || [];
    if (models.length === 0) {
      $('modelTable').innerHTML = `<div class="empty">${esc(t('noData'))}</div>`;
      return;
    }
    $('modelTable').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>${state.lang === 'zh' ? '模型' : 'Model'}</th>
            <th>${state.lang === 'zh' ? '工具' : 'Provider'}</th>
            <th class="num">Total</th>
            <th class="num">Cache Read</th>
            <th class="num">Output</th>
            <th class="num">${state.lang === 'zh' ? '估值 / 省钱' : 'Value / Saved'}</th>
          </tr>
        </thead>
        <tbody>
          ${models.map(m => `
            <tr>
              <td><strong>${esc(m.model)}</strong></td>
              <td><span class="tag">${esc(m.platform)}</span></td>
              <td class="num">${fmtTok(m.total)}</td>
              <td class="num">${fmtTok(m.cacheRead)}</td>
              <td class="num">${fmtTok(m.output)}</td>
              <td class="num" style="color:${m.platform === 'local' ? 'var(--green)' : 'var(--ink)'}">
                ${m.platform === 'local' ? `Saved ${fmtUsd(m.localSavedUsd)}` : fmtUsd(m.usd)}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderAll() {
    applyStaticI18n();
    if (!state.report) return;
    renderBanner(state.report);
    populateCountries(state.report);
    renderKpis(state.report);
    renderLeaderboard(state.report);
    renderRemoteNodes(state.report);
    renderDoctor(state.report);
    renderSubscriptions(state.report);
    renderQuotas(state.report);
    renderDailyChart(state.report);
    renderProjects(state.report);
    renderRhythmAndLeaks(state.report);
    renderModels(state.report);
  }

  async function switchCountry(code) {
    state.country = code;
    if (!STATIC_BUNDLE && !state.mode.startsWith('demo:')) {
      try {
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ country: code }),
        });
      } catch {}
    }
    if (state.lbTab === 'regions') state.lbTab = 'country';
    showToast(t('toastSaved'));
    loadReport();
  }

  async function loadReport() {
    if (STATIC_BUNDLE) {
      const preset = state.mode.startsWith('demo:') ? state.mode.split(':')[1] : 'power';
      const byPreset = STATIC_BUNDLE.presets[preset] || STATIC_BUNDLE.presets.power;
      state.report = byPreset[state.country] || byPreset.US;
      renderAll();
      return;
    }

    const isDemo = state.mode.startsWith('demo:');
    const preset = isDemo ? state.mode.split(':')[1] : 'power';
    const url = isDemo
      ? `/api/report?demo=1&preset=${encodeURIComponent(preset)}&country=${encodeURIComponent(state.country)}`
      : `/api/report?country=${encodeURIComponent(state.country)}`;
    const res = await fetch(url);
    state.report = await res.json();
    renderAll();
  }

  // Hide Live option in standalone static bundle
  if (STATIC_BUNDLE) {
    const liveOpt = $('modeSelect').querySelector('option[value="live"]');
    if (liveOpt) liveOpt.remove();
  }

  $('modeSelect').value = state.mode;
  $('modeSelect').addEventListener('change', e => {
    state.mode = e.target.value;
    loadReport();
  });
  $('countrySelect').addEventListener('change', e => switchCountry(e.target.value));
  $('tabCountry').addEventListener('click', () => { state.lbTab = 'country'; renderLeaderboard(state.report); });
  $('tabRegions').addEventListener('click', () => { state.lbTab = 'regions'; renderLeaderboard(state.report); });
  $('tabLive').addEventListener('click', () => { state.lbTab = 'live'; renderLeaderboard(state.report); });

  const addRemoteBtn = $('addRemoteBtn');
  if (addRemoteBtn) {
    addRemoteBtn.addEventListener('click', async () => {
      const host = ($('remoteHostInput').value || '').trim();
      if (!host) return;
      const cur = (state.report && state.report.meta && state.report.meta.remoteHosts) || [];
      const r = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remoteHosts: [...cur, host] }),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        showToast(err.error || 'Invalid SSH host');
        return;
      }
      $('remoteHostInput').value = '';
      showToast(t('toastSaved'));
      const res = await fetch(`/api/report?country=${encodeURIComponent(state.country)}&syncRemote=1`);
      state.report = await res.json();
      renderAll();
    });
  }

  $('privacyBtn').addEventListener('click', () => {
    state.privacy = !state.privacy;
    renderAll();
  });
  $('langBtn').addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'zh' : 'en';
    renderAll();
  });
  $('shareBtn').addEventListener('click', () => {
    if (!state.report) return;
    window.AgentLedgerCard.exportReceiptPng(state.report, state.lang);
    showToast(t('toastExported'));
  });

  // Badge Modal
  $('badgeBtn').addEventListener('click', () => {
    if (!state.report) return;
    const svg = window.AgentLedgerCard.buildProfileBadgeSvg(state.report);
    $('badgePreview').innerHTML = svg;
    $('modalCode').style.display = 'none';
    $('badgeModal').style.display = 'grid';
  });
  $('closeBadgeModal').addEventListener('click', () => { $('badgeModal').style.display = 'none'; });
  $('badgeModal').addEventListener('click', e => {
    if (e.target === $('badgeModal')) $('badgeModal').style.display = 'none';
  });
  $('downloadSvgBtn').addEventListener('click', () => {
    if (!state.report) return;
    const svg = window.AgentLedgerCard.buildProfileBadgeSvg(state.report);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'agent-ledger-badge.svg';
    a.click();
    showToast(t('toastExported'));
  });
  $('copyMdBtn').addEventListener('click', () => {
    const md = `[![Agent Ledger AI Stats](./agent-ledger-badge.svg)](https://github.com/jeffkk23/agent-ledger)`;
    $('modalCode').textContent = md;
    $('modalCode').style.display = 'block';
    if (navigator.clipboard) navigator.clipboard.writeText(md).catch(() => {});
    showToast(t('toastCopied'));
  });
  $('copyPayloadBtn').addEventListener('click', () => {
    if (!state.report || !state.report.leaderboard) return;
    const json = JSON.stringify(state.report.leaderboard.optInPayloadPreview, null, 2);
    $('modalCode').textContent = json;
    $('modalCode').style.display = 'block';
    if (navigator.clipboard) navigator.clipboard.writeText(json).catch(() => {});
    showToast(t('toastCopied'));
  });

  loadReport();
})();

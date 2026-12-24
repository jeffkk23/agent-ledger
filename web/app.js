(function () {
  'use strict';

  const I18N = {
    en: {
      subtitle: 'Local-first AI subscription ROI auditor & token waste doctor',
      privacyOff: 'Privacy: Off',
      privacyOn: 'Privacy: Redacted',
      exportCard: 'Export Receipt PNG',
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
      kpiTokens: 'Total Tokens Tracked',
      noData: 'No local agent logs found yet. Switch to a Demo preset above or run Claude Code / Codex / Antigravity / Ollama.',
      toastSaved: 'Subscription plans saved & ROI recalculated.',
      toastExported: 'Privacy-safe 2x Retina receipt PNG downloaded.',
      status: { crushing: 'Crushing It', healthy: 'Paid Off', underused: 'Underused', idle: 'Idle Plan', payg: 'Pay-as-you-go', unsubscribed: 'Off' },
    },
    zh: {
      subtitle: '纯本地 AI 订阅回本审计 · 算力浪费体检医生 · 跨工具 Token 总账',
      privacyOff: '隐私脱敏：关',
      privacyOn: '隐私脱敏：已开启',
      exportCard: '导出脱敏账单卡 PNG',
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
      kpiTokens: '累计统计 Token 总量',
      noData: '暂未扫到本机 AI 日志。可先在右上角切换 Demo 预设体验，或先使用 Claude Code / Codex / Antigravity / LM Studio。',
      toastSaved: '订阅方案已保存，回本账本已重算。',
      toastExported: '已导出 2x 高清隐私脱敏账单卡 PNG。',
      status: { crushing: '超值回本', healthy: '已回本', underused: '偏闲置', idle: '严重吃灰', payg: '按量付费', unsubscribed: '未订阅' },
    },
  };

  let state = {
    lang: (new URLSearchParams(location.search).get('lang') === 'zh') ? 'zh' : 'en',
    privacy: false,
    mode: new URLSearchParams(location.search).get('demo') === '1'
      ? `demo:${new URLSearchParams(location.search).get('preset') || 'power'}`
      : 'live',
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
  }

  function renderKpis(report) {
    const s = report.summary;
    const d = report.doctor;
    const effCloud = Math.max(s.apiEquivUsdMonth, s.apiEquivUsd30d);
    const roiVal = s.paybackMultiple !== null ? `${s.paybackMultiple}×` : fmtUsd(effCloud);
    const roiCls = s.paybackMultiple === null ? '' : s.paybackMultiple >= 1.5 ? 'green' : s.paybackMultiple >= 1 ? '' : 'red';
    const gradeCls = d.cacheGrade === 'A' ? 'green' : d.cacheGrade === 'B' ? '' : d.cacheGrade === 'C' ? 'amber' : d.cacheGrade === 'D' ? 'red' : '';

    const cards = [
      {
        label: t('kpiPayback'),
        val: roiVal,
        cls: roiCls,
        sub: state.lang === 'zh'
          ? `近 30 天等效 ${fmtUsd(effCloud)} / 实付 ${fmtUsd(s.monthlySubscriptionUsd)}/月`
          : `${fmtUsd(effCloud)} API value vs ${fmtUsd(s.monthlySubscriptionUsd)}/mo paid`,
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
          ? (state.lang === 'zh'
            ? `30 天命中率 ${d.cacheHit30Pct}% · 可省空间 ~${fmtUsd(d.estimatedAvoidableUsd30d)}/月`
            : `${d.cacheHit30Pct}% 30d hit rate · ~${fmtUsd(d.estimatedAvoidableUsd30d)}/mo savable`)
          : '—',
      },
      {
        label: t('kpiTokens'),
        val: fmtTok(s.totalTokensAll),
        cls: '',
        sub: state.lang === 'zh'
          ? `今日 ${fmtTok(s.totalTokensToday)} · 连续使用 ${s.streak.current} 天（最长 ${s.streak.longest} 天）`
          : `Today ${fmtTok(s.totalTokensToday)} · ${s.streak.current}d streak (best ${s.streak.longest}d)`,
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

  function renderDoctor(report) {
    const rxs = report.doctor.prescriptions || [];
    const totalSavable = rxs.reduce((acc, r) => acc + (Number(r.savingsMonthlyUsd) || 0), 0);
    const badge = $('doctorBadge');
    if (totalSavable > 0) {
      badge.className = 'pill pill-amber';
      badge.textContent = state.lang === 'zh' ? `发现可省 ~${fmtUsd(totalSavable)}/月` : `~${fmtUsd(totalSavable)}/mo savable`;
    } else {
      badge.className = 'pill pill-green';
      badge.textContent = state.lang === 'zh' ? '状态健康' : 'Healthy Ledger';
    }

    $('prescriptionsList').innerHTML = rxs.map(r => `
      <div class="rx-item ${esc(r.severity)}">
        <div class="rx-text">${esc(state.lang === 'zh' ? r.zh : r.en)}</div>
        ${r.savingsMonthlyUsd > 0 ? `<div class="rx-save">${state.lang === 'zh' ? '可省' : 'Save'} ~${fmtUsd(r.savingsMonthlyUsd)}/mo</div>` : ''}
      </div>
    `).join('');
  }

  function renderSubscriptions(report) {
    $('subTotalPill').textContent = `${fmtUsd(report.summary.monthlySubscriptionUsd)}/mo`;
    const isDemo = report.meta.mode === 'demo';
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
          <select class="sub-select" data-provider="${esc(a.provider)}" ${isDemo ? 'disabled title="Switch to Live mode to save plans"' : ''}>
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
            body: JSON.stringify({ subscriptions: nextSubs }),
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
    renderKpis(state.report);
    renderDoctor(state.report);
    renderSubscriptions(state.report);
    renderQuotas(state.report);
    renderDailyChart(state.report);
    renderProjects(state.report);
    renderRhythmAndLeaks(state.report);
    renderModels(state.report);
  }

  async function loadReport() {
    const isDemo = state.mode.startsWith('demo:');
    const preset = isDemo ? state.mode.split(':')[1] : 'power';
    const url = isDemo ? `/api/report?demo=1&preset=${encodeURIComponent(preset)}` : '/api/report';
    const res = await fetch(url);
    state.report = await res.json();
    renderAll();
  }

  $('modeSelect').value = state.mode;
  $('modeSelect').addEventListener('change', e => {
    state.mode = e.target.value;
    loadReport();
  });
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

  loadReport();
})();

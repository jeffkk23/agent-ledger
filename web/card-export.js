/**
 * 2x Retina Privacy-Safe "AI Spend Receipt" PNG Generator + GitHub Profile SVG Badge Builder.
 * Zero external dependencies. Strips all repo names, file paths, and session titles.
 */
(function (global) {
  'use strict';

  function fmtTok(n) {
    const v = Number(n) || 0;
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(Math.round(v));
  }

  function fmtUsd(n) {
    const v = Number(n) || 0;
    return '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1));
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function buildReceiptCanvas(report, lang) {
    const W = 1200;
    const H = 720;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    const isZh = lang === 'zh';
    const sum = report.summary;
    const doc = report.doctor;
    const lb = report.leaderboard;

    // Crisp editorial dark-slate backdrop
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric ledger grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 40; y < H; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Main receipt card
    roundRect(ctx, 44, 38, W - 88, H - 76, 22);
    ctx.fillStyle = '#111a2e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(isZh ? 'AGENT LEDGER · AI 算力账单与排名卡' : 'AGENT LEDGER · AI SPEND & RANK RECEIPT', 88, 102);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    const stamp = `${report.meta.currentMonth}  |  ${isZh ? '纯本地隐私脱敏卡片' : 'PRIVACY-SAFE · LOCAL-FIRST AUDIT'}`;
    ctx.fillText(stamp, 88, 132);

    // Top-right ROI badge
    const roiText = sum.paybackMultiple !== null ? `${sum.paybackMultiple}× ROI` : 'API / LOCAL';
    roundRect(ctx, W - 266, 70, 178, 52, 14);
    ctx.fillStyle = (sum.paybackMultiple || 0) >= 1.5 ? 'rgba(22, 163, 74, 0.18)' : 'rgba(245, 158, 11, 0.18)';
    ctx.fill();
    ctx.strokeStyle = (sum.paybackMultiple || 0) >= 1.5 ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = (sum.paybackMultiple || 0) >= 1.5 ? '#4ade80' : '#fbbf24';
    ctx.font = '700 23px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(roiText, W - 177, 104);
    ctx.textAlign = 'left';

    // Global & Country Rank Strip (high-shareability social badge)
    if (lb) {
      roundRect(ctx, 88, 156, W - 176, 62, 12);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const cName = isZh ? lb.country.nameZh : lb.country.nameEn;
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(
        isZh
          ? `全球前 ${lb.global.userTopPct}%  ·  ${lb.country.flag} ${cName}前 ${lb.country.userTopPct}%`
          : `GLOBAL TOP ${lb.global.userTopPct}%   ·   ${lb.country.flag} ${lb.country.code} TOP ${lb.country.userTopPct}%`,
        112,
        195
      );

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        isZh
          ? `段位：${lb.country.tier.zh}（超过当地 ${lb.country.beatsPct}% 开发者）`
          : `Tier: ${lb.country.tier.en} (Beats ${lb.country.beatsPct}% in ${lb.country.nameEn})`,
        W - 112,
        194
      );
      ctx.textAlign = 'left';
    }

    // 4 KPI Boxes
    const boxes = [
      {
        label: isZh ? '近 30 天等效 API 价值' : '30D API-EQUIV VALUE',
        val: fmtUsd(Math.max(sum.apiEquivUsdMonth, sum.apiEquivUsd30d)),
        sub: isZh ? `实付月订阅 ${fmtUsd(sum.monthlySubscriptionUsd)}/月` : `vs ${fmtUsd(sum.monthlySubscriptionUsd)}/mo paid`,
        color: '#f8fafc',
      },
      {
        label: isZh ? '本地模型真实省钱' : 'LOCAL LLM SAVINGS',
        val: fmtUsd(sum.localSavedUsdAll),
        sub: isZh ? `近 7 天本地分流 ${sum.localOffloadPct7d}%` : `${sum.localOffloadPct7d}% 7d local offload`,
        color: '#4ade80',
      },
      {
        label: isZh ? '缓存效率体检评级' : 'CACHE DOCTOR GRADE',
        val: doc.cacheGrade === 'N/A' ? '—' : `Grade ${doc.cacheGrade}`,
        sub: doc.cacheHit30Pct !== null
          ? (isZh ? `30 天命中率 ${doc.cacheHit30Pct}%` : `${doc.cacheHit30Pct}% 30d cache hit`)
          : '—',
        color: doc.cacheGrade === 'A' ? '#4ade80' : doc.cacheGrade === 'B' ? '#38bdf8' : '#fbbf24',
      },
      {
        label: isZh ? '近 30 天处理 Token' : '30D TOKENS PROCESSED',
        val: fmtTok(sum.totalTokens30d || sum.totalTokensAll),
        sub: isZh ? `连续活跃 ${sum.streak.current} 天` : `${sum.streak.current}-day active streak`,
        color: '#f8fafc',
      },
    ];

    const bx0 = 88;
    const by0 = 242;
    const bw = 242;
    const bh = 148;
    const gap = 18;

    boxes.forEach((b, idx) => {
      const x = bx0 + idx * (bw + gap);
      roundRect(ctx, x, by0, bw, bh, 14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(b.label, x + 20, by0 + 34);

      ctx.fillStyle = b.color;
      ctx.font = '700 33px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(b.val, x + 20, by0 + 88);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(b.sub, x + 20, by0 + 122);
    });

    // Provider mix horizontal stacked bar
    const barY = 434;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(isZh ? '各工具算力占比（已剥离全部项目与会话隐私）' : 'TOKEN MIX BY AGENT (ALL PROJECT & PROMPT NAMES SCRUBBED)', 88, barY);

    const totalTok = Math.max(1, sum.totalTokensAll);
    const barW = W - 176;
    let cx = 88;
    const topPlats = (report.platforms || []).slice(0, 5);
    topPlats.forEach(p => {
      const segW = Math.max(6, Math.round((p.total / totalTok) * barW));
      ctx.fillStyle = p.color || '#38bdf8';
      ctx.fillRect(cx, barY + 18, Math.min(segW, 88 + barW - cx), 22);
      cx += segW;
    });

    // Legend under bar
    let lx = 88;
    const ly = barY + 66;
    topPlats.forEach(p => {
      const pct = Math.round((p.total / totalTok) * 100);
      ctx.fillStyle = p.color || '#38bdf8';
      ctx.fillRect(lx, ly - 11, 12, 12);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const label = `${p.name} ${pct}%`;
      ctx.fillText(label, lx + 18, ly);
      lx += ctx.measureText(label).width + 38;
    });

    // Bottom CTA
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.beginPath(); ctx.moveTo(88, 578); ctx.lineTo(W - 88, 578); ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(
      isZh ? 'npx agent-ledger  ·  3 秒测出你的 AI 订阅回本倍数 & 全球/本国排名' : 'npx agent-ledger  ·  Audit your AI subscription ROI & country rank in 3s',
      88,
      622
    );

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('github.com/jeffkk23/agent-ledger', W - 88, 622);
    ctx.textAlign = 'left';

    return canvas;
  }

  function exportReceiptPng(report, lang) {
    const canvas = buildReceiptCanvas(report, lang);
    const link = document.createElement('a');
    link.download = `agent-ledger-receipt-${report.meta.today}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    return canvas;
  }

  function buildProfileBadgeSvg(report) {
    const s = report.summary;
    const lb = report.leaderboard;
    const roi = s.paybackMultiple !== null ? `${s.paybackMultiple}x ROI` : fmtUsd(s.apiEquivUsd30d);
    const tok = fmtTok(s.totalTokens30d || s.totalTokensAll);
    const gTop = lb ? `Global Top ${lb.global.userTopPct}%` : 'Local-First';
    const cTop = lb ? `${lb.country.code} Top ${lb.country.userTopPct}%` : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="128" viewBox="0 0 540 128" role="img" aria-label="Agent Ledger AI Stats">
  <rect width="540" height="128" rx="12" fill="#0f172a" stroke="#334155" stroke-width="1"/>
  <text x="20" y="30" fill="#f8fafc" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="14" font-weight="700">AGENT LEDGER · 30D AI STATS</text>
  <text x="520" y="30" text-anchor="end" fill="#38bdf8" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="12" font-weight="700">${gTop} · ${cTop}</text>
  <line x1="20" y1="42" x2="520" y2="42" stroke="#1e293b"/>
  <text x="20" y="68" fill="#94a3b8" font-family="sans-serif" font-size="11">30D TOKENS</text>
  <text x="20" y="96" fill="#ffffff" font-family="ui-monospace,monospace" font-size="22" font-weight="700">${tok}</text>
  <text x="190" y="68" fill="#94a3b8" font-family="sans-serif" font-size="11">SUBSCRIPTION ROI</text>
  <text x="190" y="96" fill="#4ade80" font-family="ui-monospace,monospace" font-size="22" font-weight="700">${roi}</text>
  <text x="375" y="68" fill="#94a3b8" font-family="sans-serif" font-size="11">LOCAL SAVED</text>
  <text x="375" y="96" fill="#38bdf8" font-family="ui-monospace,monospace" font-size="22" font-weight="700">${fmtUsd(s.localSavedUsdAll)}</text>
  <text x="520" y="118" text-anchor="end" fill="#64748b" font-family="ui-monospace,monospace" font-size="10">npx agent-ledger · github.com/jeffkk23/agent-ledger</text>
</svg>`;
  }

  global.AgentLedgerCard = {
    buildReceiptCanvas,
    exportReceiptPng,
    buildProfileBadgeSvg,
  };
})(window);

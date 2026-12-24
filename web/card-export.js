/**
 * 2x Retina Privacy-Safe "AI Spend Receipt" PNG Generator (zero dependencies).
 * Intentionally strips all repo names, file paths, and session titles so developers
 * can share their ROI card safely on X, Reddit, RedNote, or WeChat Moments.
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

  function exportReceiptPng(report, lang) {
    const W = 1200;
    const H = 680;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    const isZh = lang === 'zh';
    const sum = report.summary;
    const doc = report.doctor;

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
    roundRect(ctx, 44, 40, W - 88, H - 80, 22);
    ctx.fillStyle = '#111a2e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(isZh ? 'AGENT LEDGER · AI 算力回本账单' : 'AGENT LEDGER · AI SPEND RECEIPT', 88, 108);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    const stamp = `${report.meta.currentMonth}  |  ${isZh ? '纯本地隐私脱敏卡片' : 'PRIVACY-SAFE · LOCAL-FIRST AUDIT'}`;
    ctx.fillText(stamp, 88, 140);

    // Top-right payback badge
    const roiText = sum.paybackMultiple !== null ? `${sum.paybackMultiple}× ROI` : 'API / LOCAL';
    roundRect(ctx, W - 270, 74, 182, 54, 14);
    ctx.fillStyle = (sum.paybackMultiple || 0) >= 1.5 ? 'rgba(22, 163, 74, 0.18)' : 'rgba(245, 158, 11, 0.18)';
    ctx.fill();
    ctx.strokeStyle = (sum.paybackMultiple || 0) >= 1.5 ? '#22c55e' : '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = (sum.paybackMultiple || 0) >= 1.5 ? '#4ade80' : '#fbbf24';
    ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(roiText, W - 179, 109);
    ctx.textAlign = 'left';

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
        label: isZh ? '累计处理 Token' : 'TOTAL TOKENS PROCESSED',
        val: fmtTok(sum.totalTokensAll),
        sub: isZh ? `连续使用 ${sum.streak.current} 天` : `${sum.streak.current}-day active streak`,
        color: '#f8fafc',
      },
    ];

    const bx0 = 88;
    const by0 = 186;
    const bw = 242;
    const bh = 152;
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
      ctx.fillText(b.label, x + 20, by0 + 36);

      ctx.fillStyle = b.color;
      ctx.font = '700 34px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(b.val, x + 20, by0 + 90);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(b.sub, x + 20, by0 + 126);
    });

    // Provider mix horizontal stacked bar
    const barY = 384;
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
      lx += ctx.measureText(label).width + 40;
    });

    // Bottom tagline + GitHub CTA
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.beginPath(); ctx.moveTo(88, 540); ctx.lineTo(W - 88, 540); ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(
      isZh ? 'npx agent-ledger  ·  3 秒审计你的 AI 订阅回本与 Token 漏水' : 'npx agent-ledger  ·  Audit your AI subscription ROI in 3 seconds',
      88,
      584
    );

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('github.com/jeffkk23/agent-ledger', W - 88, 584);
    ctx.textAlign = 'left';

    const link = document.createElement('a');
    link.download = `agent-ledger-receipt-${report.meta.today}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  global.AgentLedgerCard = { exportReceiptPng };
})(window);

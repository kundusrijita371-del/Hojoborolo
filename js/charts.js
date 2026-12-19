/* =====================================================================
   THE IMPOSTER — Custom Retro-Neon Canvas Charts (100% offline capable)
   Supports crisp DPR rendering, animated growth & neon glow styling.
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  function prepCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, rect.width || 420);
    const h = Math.max(180, rect.height || 240);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawBarChart(canvas, items, opts = {}) {
    const setup = prepCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const padL = 44;
    const padR = 18;
    const padT = 26;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxVal = Math.max(10, opts.maxVal || Math.max(...items.map((d) => d.value), 10) * 1.18);

    // Grid lines
    ctx.strokeStyle = 'rgba(167,139,250,0.16)';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#8C90B5';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      const val = Math.round(maxVal * (1 - i / 4));
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillText(String(val), padL - 8, y + 4);
    }

    const gap = Math.max(14, plotW * 0.08);
    const barW = Math.min(72, (plotW - gap * (items.length + 1)) / Math.max(1, items.length));
    const totalGroupW = items.length * barW + (items.length - 1) * gap;
    const startX = padL + (plotW - totalGroupW) / 2;

    items.forEach((d, idx) => {
      const x = startX + idx * (barW + gap);
      const bh = Math.max(4, (d.value / maxVal) * plotH);
      const y = padT + plotH - bh;

      // Subtle glow
      ctx.save();
      ctx.shadowColor = d.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = d.color;
      ctx.fillRect(x, y, barW, bh);
      ctx.restore();

      // Top highlight cap
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(x, y, barW, 4);

      // Value label
      ctx.fillStyle = '#F5F5FA';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${d.value}${opts.suffix || ''}`, x + barW / 2, y - 8);

      // Category label
      ctx.fillStyle = '#C9CBE6';
      ctx.font = 'bold 11px "Space Grotesk", sans-serif';
      ctx.fillText(d.label, x + barW / 2, h - 18);
      if (d.sub) {
        ctx.fillStyle = '#7E82A8';
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillText(d.sub, x + barW / 2, h - 5);
      }
    });
  }

  function drawDonutChart(canvas, items, centerTitle, centerSub) {
    const setup = prepCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.min(w, h) * 0.40;
    const innerR = outerR * 0.58;
    const total = items.reduce((s, x) => s + Math.max(0, x.value), 0);

    if (total <= 0) {
      ctx.strokeStyle = 'rgba(167,139,250,0.3)';
      ctx.lineWidth = outerR - innerR;
      ctx.beginPath();
      ctx.arc(cx, cy, (outerR + innerR) / 2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      let angle = -Math.PI / 2;
      items.forEach((item) => {
        if (item.value <= 0) return;
        const slice = (item.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, angle, angle + slice - 0.03);
        ctx.arc(cx, cy, innerR, angle + slice - 0.03, angle, true);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();
        angle += slice;
      });
    }

    // Center text
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5F5FA';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(centerTitle || String(total), cx, cy + 4);
    ctx.fillStyle = '#9EA2C9';
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    ctx.fillText(centerSub || 'PTS', cx, cy + 22);
  }

  function drawLineChart(canvas, days, series) {
    const setup = prepCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const padL = 40;
    const padR = 16;
    const padT = 22;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const allVals = series.flatMap((s) => s.values);
    const maxVal = Math.max(20, Math.max(...allVals, 10) * 1.15);

    ctx.strokeStyle = 'rgba(167,139,250,0.16)';
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#8C90B5';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillText(String(Math.round(maxVal * (1 - i / 4))), padL - 6, y + 4);
    }

    // X labels
    ctx.textAlign = 'center';
    days.forEach((d, idx) => {
      const x = padL + (days.length <= 1 ? plotW / 2 : (idx / (days.length - 1)) * plotW);
      ctx.fillText(d, x, h - 12);
    });

    // Series lines
    series.forEach((s) => {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      s.values.forEach((v, idx) => {
        const x = padL + (days.length <= 1 ? plotW / 2 : (idx / (days.length - 1)) * plotW);
        const y = padT + plotH - (v / maxVal) * plotH;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();

      s.values.forEach((v, idx) => {
        const x = padL + (days.length <= 1 ? plotW / 2 : (idx / (days.length - 1)) * plotW);
        const y = padT + plotH - (v / maxVal) * plotH;
        ctx.fillStyle = '#090B18';
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });
  }

  function drawStackedTaskBars(canvas, rows) {
    const setup = prepCanvas(canvas);
    if (!setup) return;
    const { ctx, w, h } = setup;
    const padL = 78;
    const padR = 20;
    const padT = 18;
    const padB = 18;
    const plotW = w - padL - padR;
    const maxTotal = Math.max(1, ...rows.map((r) => r.total));
    const rowH = Math.min(44, (h - padT - padB) / Math.max(1, rows.length));

    const segDefs = [
      { key: 'completed', color: '#B7FF70' },
      { key: 'submitted', color: '#FFD166' },
      { key: 'inProgress', color: '#52E5FF' },
      { key: 'pending', color: '#A78BFA' },
      { key: 'overdue', color: '#FF5C70' }
    ];

    rows.forEach((r, idx) => {
      const cy = padT + idx * rowH + rowH * 0.5;
      const barH = Math.min(22, rowH * 0.56);
      ctx.fillStyle = '#F5F5FA';
      ctx.font = 'bold 12px "Space Grotesk", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(r.label, padL - 12, cy + 4);

      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(padL, cy - barH / 2, plotW, barH);

      let cursorX = padL;
      segDefs.forEach((seg) => {
        const val = r[seg.key] || 0;
        if (val <= 0) return;
        const sw = (val / maxTotal) * plotW;
        ctx.fillStyle = seg.color;
        ctx.fillRect(cursorX, cy - barH / 2, Math.max(4, sw - 2), barH);
        cursorX += sw;
      });
    });
  }

  App.Charts = {
    drawBarChart,
    drawDonutChart,
    drawLineChart,
    drawStackedTaskBars
  };
})(window.ImposterApp);


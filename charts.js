// ============================================================
// js/charts.js — Mini charts usando Canvas (sem dependências)
// ============================================================

const Charts = (() => {

  // Paleta padrão
  const COLORS = {
    primary:  '#5b4cf5',
    accent:   '#f5a623',
    success:  '#10d68e',
    error:    '#f5534f',
    info:     '#4facfe',
    muted:    'rgba(255,255,255,0.08)',
    palette:  ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc','#fb923c','#34d399'],
  };

  function getThemeColors() {
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    return {
      text:   isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)',
      grid:   isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
      bg:     isDark ? '#1a1a2e' : '#ffffff',
    };
  }

  function setupCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width  = rect.width  * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);
    return { ctx, w: rect.width, h: rect.height };
  }

  // ── Donut / Pie chart ──────────────────────────────────────
  function donut(canvasId, data, opts = {}) {
    const c = setupCanvas(canvasId);
    if (!c) return;
    const { ctx, w, h } = c;
    const cx = w / 2, cy = h / 2;
    const r  = Math.min(cx, cy) - 10;
    const inner = opts.inner ?? 0.62;

    const total = data.reduce((s, d) => s + d.value, 0);
    if (total === 0) return;

    let start = -Math.PI / 2;
    data.forEach((d, i) => {
      const slice = (d.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + slice);
      ctx.closePath();
      ctx.fillStyle = d.color || COLORS.palette[i % COLORS.palette.length];
      ctx.fill();
      start += slice;
    });

    // Inner circle (donut hole)
    ctx.beginPath();
    ctx.arc(cx, cy, r * inner, 0, Math.PI * 2);
    ctx.fillStyle = opts.holeFill || getThemeColors().bg;
    ctx.fill();

    // Center label
    if (opts.centerLabel) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = opts.centerColor || '#eeeef5';
      ctx.font = `700 ${opts.centerSize || 18}px Syne, sans-serif`;
      ctx.fillText(opts.centerLabel, cx, cy);
    }
  }

  // ── Bar chart ──────────────────────────────────────────────
  function bar(canvasId, labels, values, opts = {}) {
    const c = setupCanvas(canvasId);
    if (!c) return;
    const { ctx, w, h } = c;
    const theme = getThemeColors();
    const pad   = { top: 16, right: 8, bottom: 32, left: 40 };
    const cw    = w - pad.left - pad.right;
    const ch    = h - pad.top  - pad.bottom;
    const max   = Math.max(...values, 1);
    const barW  = (cw / values.length) * 0.6;
    const gap   = cw / values.length;

    // Grid lines
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + ch - (ch * i / steps);
      ctx.beginPath();
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth   = 1;
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + cw, y);
      ctx.stroke();
      // Y-axis label
      ctx.fillStyle = theme.text;
      ctx.font = '10px DM Sans, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(max * i / steps), pad.left - 6, y + 3);
    }

    // Bars
    values.forEach((v, i) => {
      const x   = pad.left + gap * i + (gap - barW) / 2;
      const bh  = ch * (v / max);
      const y   = pad.top + ch - bh;
      const col = opts.colors?.[i] || opts.color || COLORS.primary;

      // Bar fill (gradient)
      const grad = ctx.createLinearGradient(0, y, 0, y + bh);
      grad.addColorStop(0, col);
      grad.addColorStop(1, col + '55');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, bh, [4, 4, 0, 0]);
      ctx.fill();

      // X-axis label
      ctx.fillStyle = theme.text;
      ctx.font = '10px DM Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i] || '', x + barW / 2, h - 8);
    });
  }

  // ── Line chart ─────────────────────────────────────────────
  function line(canvasId, labels, datasets, opts = {}) {
    const c = setupCanvas(canvasId);
    if (!c) return;
    const { ctx, w, h } = c;
    const theme = getThemeColors();
    const pad   = { top: 16, right: 16, bottom: 32, left: 40 };
    const cw    = w - pad.left - pad.right;
    const ch    = h - pad.top  - pad.bottom;
    const allVals = datasets.flatMap(d => d.values);
    const max   = Math.max(...allVals, 1);
    const min   = Math.min(...allVals, 0);
    const range = max - min || 1;

    const xPos = (i) => pad.left + (cw / (labels.length - 1)) * i;
    const yPos = (v) => pad.top + ch - (ch * (v - min) / range);

    // Grid
    [0, 0.25, 0.5, 0.75, 1].forEach(t => {
      const y = pad.top + ch * (1 - t);
      ctx.beginPath();
      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + cw, y);
      ctx.stroke();
      ctx.fillStyle = theme.text;
      ctx.font = '10px DM Sans, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(min + range * t), pad.left - 6, y + 3);
    });

    // X labels
    labels.forEach((lbl, i) => {
      if (i % Math.ceil(labels.length / 7) !== 0 && i !== labels.length - 1) return;
      ctx.fillStyle = theme.text;
      ctx.font = '10px DM Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, xPos(i), h - 8);
    });

    // Lines + area
    datasets.forEach((ds, di) => {
      const col = ds.color || COLORS.palette[di];
      const pts = ds.values;

      // Area fill
      ctx.beginPath();
      ctx.moveTo(xPos(0), yPos(pts[0]));
      pts.forEach((v, i) => {
        if (i === 0) return;
        ctx.lineTo(xPos(i), yPos(v));
      });
      ctx.lineTo(xPos(pts.length - 1), pad.top + ch);
      ctx.lineTo(xPos(0), pad.top + ch);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
      areaGrad.addColorStop(0, col + '33');
      areaGrad.addColorStop(1, col + '00');
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Line
      ctx.beginPath();
      ctx.moveTo(xPos(0), yPos(pts[0]));
      pts.forEach((v, i) => { if (i > 0) ctx.lineTo(xPos(i), yPos(v)); });
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Dots
      pts.forEach((v, i) => {
        ctx.beginPath();
        ctx.arc(xPos(i), yPos(v), 4, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = getThemeColors().bg;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    });
  }

  // ── Horizontal bar (for category breakdown) ────────────────
  function hbar(canvasId, data, opts = {}) {
    const c = setupCanvas(canvasId);
    if (!c) return;
    const { ctx, w, h } = c;
    const theme  = getThemeColors();
    const max    = Math.max(...data.map(d => d.value), 1);
    const rowH   = h / data.length;
    const barH   = Math.min(rowH * 0.45, 18);
    const labelW = opts.labelWidth ?? 90;

    data.forEach((d, i) => {
      const y     = rowH * i + rowH / 2;
      const barW  = (w - labelW - 60) * (d.value / max);
      const col   = d.color || COLORS.palette[i % COLORS.palette.length];

      // Label
      ctx.fillStyle = theme.text;
      ctx.font = `500 11px DM Sans, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText((d.emoji || '') + ' ' + d.label, 0, y + 4);

      // Bar bg
      ctx.fillStyle = col + '22';
      ctx.beginPath();
      ctx.roundRect(labelW, y - barH / 2, w - labelW - 60, barH, 4);
      ctx.fill();

      // Bar fill
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(labelW, y - barH / 2, barW, barH, 4);
      ctx.fill();

      // Value
      ctx.fillStyle = col;
      ctx.font = `700 11px Syne, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(opts.fmt ? opts.fmt(d.value) : d.value, w, y + 4);
    });
  }

  return { donut, bar, line, hbar };
})();

window.Charts = Charts;

// Grafik canvas murni — tanpa library, tanpa network.
// Semua grafik menggambar ulang saat tema berubah (warna dibaca dari CSS).

export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
}

function setup(canvas, height) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 900;
  const h = height || 260;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, w, h };
}

function axes(ctx, w, h, maxV, fmt) {
  const ink = cssVar('--muted');
  ctx.strokeStyle = cssVar('--line');
  ctx.fillStyle = ink;
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = 14 + (h - 44) * (1 - i / 4);
    ctx.beginPath(); ctx.moveTo(52, y); ctx.lineTo(w - 8, y); ctx.stroke();
    ctx.fillText(fmt(maxV * i / 4), 48, y + 4);
  }
}

// Batang berkelompok: pemasukan vs pengeluaran per bulan.
export function barChart(canvas, labels, income, expense) {
  const { ctx, w, h } = setup(canvas, 260);
  const maxV = Math.max(...income, ...expense) * 1.12;
  axes(ctx, w, h, maxV, (v) => (v >= 1e6 ? 'Rp' + (v / 1e6).toFixed(0) + ' jt' : 'Rp' + Math.round(v / 1000) + ' rb'));
  const n = labels.length, plotW = w - 66, bw = plotW / n;
  const green = cssVar('--green'), amber = cssVar('--amber');
  ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
  labels.forEach((lab, i) => {
    const x0 = 58 + i * bw;
    const ih = (income[i] / maxV) * (h - 44), eh = (expense[i] / maxV) * (h - 44);
    ctx.fillStyle = green; ctx.fillRect(x0 + bw * 0.14, h - 30 - ih, bw * 0.30, ih);
    ctx.fillStyle = amber; ctx.fillRect(x0 + bw * 0.50, h - 30 - eh, bw * 0.30, eh);
    ctx.fillStyle = cssVar('--muted'); ctx.fillText(lab, x0 + bw / 2, h - 12);
  });
  ctx.textAlign = 'left'; ctx.font = '12px sans-serif';
  ctx.fillStyle = green; ctx.fillRect(w - 218, 4, 10, 10); ctx.fillStyle = cssVar('--ink'); ctx.fillText('Pemasukan', w - 204, 14);
  ctx.fillStyle = amber; ctx.fillRect(w - 116, 4, 10, 10); ctx.fillStyle = cssVar('--ink'); ctx.fillText('Pengeluaran', w - 102, 14);
}

// Garis: sisa kas bulanan (pemasukan − pengeluaran).
export function lineChart(canvas, labels, values) {
  const { ctx, w, h } = setup(canvas, 240);
  const maxV = Math.max(...values) * 1.15, minV = Math.min(0, Math.min(...values) * 1.15);
  axes(ctx, w, h, maxV, (v) => 'Rp' + (v / 1e6).toFixed(1) + ' jt');
  const pts = values.map((v, i) => {
    const x = 58 + (i * (w - 70)) / (values.length - 1);
    const y = 14 + (h - 44) * (1 - (v - minV) / (maxV - minV));
    return [x, y];
  });
  ctx.strokeStyle = cssVar('--green'); ctx.lineWidth = 2.5; ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.fillStyle = cssVar('--green');
  pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); });
  ctx.fillStyle = cssVar('--muted'); ctx.font = '11px sans-serif';
  labels.forEach((lab, i) => {
    // Label tiap 3 bulan + label terakhir: jarak antar label yang tampil
    // minimal 2 langkah (~88px) sehingga 'Okt 26'/'Nov 26' tidak bertumpuk.
    if (i % 3 !== 0 && i !== labels.length - 1) return;
    ctx.textAlign = i === 0 ? 'left' : i === labels.length - 1 ? 'right' : 'center';
    ctx.fillText(lab, pts[i][0], h - 12);
  });
}

// Donat kategori pengeluaran.
export function donutChart(canvas, slices) {
  const { ctx, w, h } = setup(canvas, 260);
  const cx = 130, cy = h / 2, r = 92, total = slices.reduce((a, s) => a + s.value, 0);
  const palette = ['#0e5c46', '#b7791f', '#1d4ed8', '#7c3aed', '#be185d', '#0891b2', '#65a30d', '#ea580c', '#475569', '#0f766e', '#a16207', '#9d174d'];
  let a0 = -Math.PI / 2;
  slices.forEach((s, i) => {
    const a1 = a0 + (s.value / total) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
    ctx.fillStyle = palette[i % palette.length]; ctx.fill();
    a0 = a1;
  });
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, 7); ctx.fillStyle = cssVar('--card'); ctx.fill();
  ctx.fillStyle = cssVar('--ink'); ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Total', cx, cy - 4);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Rp' + (total / 1e6).toFixed(2) + ' jt', cx, cy + 16);
  ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  slices.forEach((s, i) => {
    const y = 22 + i * 20;
    ctx.fillStyle = palette[i % palette.length]; ctx.fillRect(248, y - 9, 10, 10);
    ctx.fillStyle = cssVar('--ink');
    ctx.fillText(s.label + ' — ' + Math.round((s.value / total) * 100) + '%', 264, y);
  });
}

// Batang horizontal: anggaran vs realisasi per amplop.
export function hbarChart(canvas, rows) {
  const { ctx, w } = setup(canvas, Math.max(220, rows.length * 34 + 30));
  const h = canvas.height / (window.devicePixelRatio || 1);
  const maxV = Math.max(...rows.map((r) => Math.max(r.budget, r.spent))) * 1.1;
  ctx.font = '12px sans-serif';
  rows.forEach((r, i) => {
    const y = 18 + i * 34;
    ctx.fillStyle = cssVar('--ink'); ctx.textAlign = 'left';
    ctx.fillText(r.label, 8, y + 4);
    const x0 = 150, bw = w - 150 - 90;
    ctx.fillStyle = cssVar('--line'); ctx.fillRect(x0, y - 5, bw, 9);
    ctx.fillStyle = r.spent > r.budget ? cssVar('--red') : cssVar('--green');
    ctx.fillRect(x0, y - 5, Math.min(bw, (r.spent / maxV) * bw), 9);
    ctx.fillStyle = cssVar('--muted'); ctx.textAlign = 'right';
    ctx.fillText('Rp' + Math.round(r.spent / 1000) + ' rb / ' + Math.round(r.budget / 1000) + ' rb', w - 8, y + 4);
  });
}

// DompetKeluarga — router hash, state, dan semua aksi kontrol.
// State tambahan pengguna tersimpan di localStorage (peramban ini saja).
import { TRANSACTIONS, GOALS, ENVELOPES } from './data.js';
import * as V from './views.js';
import { barChart, lineChart, donutChart } from './charts.js';

const LS_KEY = 'dompetkeluarga-v1';
const ROUTES = [
  ['/', 'Dashboard'], ['/anggaran', 'Anggaran'], ['/transaksi', 'Transaksi'],
  ['/amplop', 'Amplop'], ['/tagihan', 'Tagihan'], ['/tujuan', 'Tujuan'],
  ['/utang', 'Utang'], ['/laporan', 'Laporan'], ['/kalkulator', 'Kalkulator'],
  ['/panduan', 'Panduan & Sumber'],
];

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
}
const saved = loadSaved();

export const state = {
  txns: saved.txns || TRANSACTIONS.map((t) => [...t]),
  alloc: saved.alloc || { needs: 50, wants: 30, savings: 20 },
  budgetOverride: saved.budgetOverride || {},
  paidBills: new Set(saved.paidBills || []),
  goalMonthly: saved.goalMonthly || {},
  goalSaved: saved.goalSaved || {},
  debtExtra: saved.debtExtra ?? 500000,
  billMonth: 'Nov',
  filter: { q: '', cat: '', month: '' },
  sort: { key: 'date', dir: -1 },
  editing: -1,
  calc: saved.calc || { out: 6704000, months: 6, pokok: 182400000, bunga: 8.25, tenor: 15, eduNow: 25000000, eduYears: 12, eduInfl: 6, amt: 1000000, year: 2015 },
};

function persist() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      txns: state.txns, alloc: state.alloc, budgetOverride: state.budgetOverride,
      paidBills: [...state.paidBills], goalMonthly: state.goalMonthly,
      goalSaved: state.goalSaved, debtExtra: state.debtExtra, calc: state.calc,
    }));
  } catch { /* penyimpanan penuh / privat: tetap jalan tanpa simpan */ }
}

const viewEl = document.getElementById('view');
const navEl = document.getElementById('nav');
navEl.innerHTML = ROUTES.map(([p, l]) => `<a href="#${p}" data-r="${p}">${l}</a>`).join('');

function route() {
  const h = location.hash.replace(/^#/, '') || '/';
  return ROUTES.some(([p]) => p === h) ? h : '/';
}

const DRAW = {
  '/': () => {
    const hist = V.history(state.txns);
    const el = document.getElementById('ch-flow');
    if (el) barChart(el, hist.map((r) => r.m), hist.map((r) => r.income), hist.map((r) => r.expense));
  },
  '/laporan': () => {
    const hist = V.history(state.txns);
    const byEnv = V.spentByEnv(state.txns, V.NOV);
    const slices = ENVELOPES.filter((e) => byEnv[e.id] > 0).map((e) => ({ label: e.label, value: byEnv[e.id] }));
    const b = document.getElementById('ch-bar'), l = document.getElementById('ch-line'), d = document.getElementById('ch-donut');
    if (b) barChart(b, hist.map((r) => r.m), hist.map((r) => r.income), hist.map((r) => r.expense));
    if (l) lineChart(l, hist.map((r) => r.m), hist.map((r) => r.income - r.expense));
    if (d) donutChart(d, slices);
  },
  '/panduan': () => {
    const el = document.getElementById('sc-full');
    if (el) el.innerHTML = selfCheckHtml();
  },
};

function selfCheckHtml() {
  return V.selfCheck(state).map((r) => `<div class="check"><span class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '✗'}</span><div><b>${r.name}</b><br><span class="small">${r.left} — ${r.right}</span></div></div>`).join('');
}

function render() {
  const r = route();
  navEl.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.r === r));
  const map = {
    '/': V.viewDashboard, '/anggaran': V.viewAnggaran, '/transaksi': V.viewTransaksi,
    '/amplop': V.viewAmplop, '/tagihan': V.viewTagihan, '/tujuan': V.viewTujuan,
    '/utang': V.viewUtang, '/laporan': V.viewLaporan, '/kalkulator': V.viewKalkulator,
    '/panduan': V.viewPanduan,
  };
  viewEl.innerHTML = map[r]({ state });
  if (DRAW[r]) DRAW[r]();
  window.scrollTo(0, 0);
}

// ---- Tema gelap/terang ----
const themeBtn = document.getElementById('themeBtn');
function applyTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeBtn.textContent = dark ? '☀️ Mode Terang' : '🌙 Mode Gelap';
}
themeBtn.addEventListener('click', () => {
  document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('dk-theme', document.documentElement.dataset.theme); } catch { /* abaikan */ }
  applyTheme();
  render(); // gambar ulang grafik dengan warna tema baru
});
try {
  const t = localStorage.getItem('dk-theme');
  if (t) document.documentElement.dataset.theme = t;
} catch { /* abaikan */ }
applyTheme();

// ---- Semua aksi kontrol (dipanggil dari onclick di views) ----
window.DK = {
  selfCheckHtml,
  setAlloc(key, val) {
    state.alloc[key] = val;
    state.alloc.savings = 100 - state.alloc.needs - state.alloc.wants;
    if (state.alloc.savings < 0) { state.alloc.savings = 0; state.alloc.wants = 100 - state.alloc.needs; }
    persist(); render();
  },
  resetBudget() { state.alloc = { needs: 50, wants: 30, savings: 20 }; state.budgetOverride = {}; persist(); render(); },
  setEnvBudget(id, val) { state.budgetOverride[id] = Math.max(0, val || 0); persist(); render(); },
  setFilter(k, v) { state.filter[k] = v; render(); const inp = viewEl.querySelector('input[type="text"]'); if (inp && k === 'q') { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } },
  sortBy(k) { if (state.sort.key === k) state.sort.dir *= -1; else { state.sort.key = k; state.sort.dir = 1; } render(); },
  saveTxn(ev) {
    ev.preventDefault();
    const row = [
      document.getElementById('f-date').value,
      document.getElementById('f-desc').value.trim(),
      document.getElementById('f-cat').value,
      +document.getElementById('f-amt').value,
      document.getElementById('f-type').value,
    ];
    if (!row[0] || !row[1] || !(row[3] > 0)) return;
    if (state.editing >= 0) state.txns[state.editing] = row; else state.txns.push(row);
    state.editing = -1; persist(); render();
  },
  editTxn(i) { state.editing = i; render(); },
  cancelEdit() { state.editing = -1; render(); },
  delTxn(i) { if (confirm('Hapus transaksi "' + state.txns[i][1] + '"?')) { state.txns.splice(i, 1); persist(); render(); } },
  exportCSV() {
    const head = 'tanggal,deskripsi,kategori,jumlah,jenis\n';
    const body = state.txns.map((t) => [t[0], '"' + t[1].replace(/"/g, '""') + '"', t[2], t[3], t[4]].join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' }));
    a.download = 'dompetkeluarga-transaksi.csv'; a.click(); URL.revokeObjectURL(a.href);
  },
  envSpend(id, amt) {
    state.txns.push(['2026-11-26', 'Pakai amplop — ' + id, id, amt, 'keluar']);
    persist(); render();
  },
  envTopup(id, amt) {
    state.budgetOverride[id] = V.envBudget(state, id) + amt;
    persist(); render();
  },
  moveEnv(ev) {
    ev.preventDefault();
    const from = document.getElementById('mv-from').value, to = document.getElementById('mv-to').value;
    const amt = +document.getElementById('mv-amt').value;
    if (from === to || !(amt > 0)) return;
    state.budgetOverride[from] = V.envBudget(state, from) - amt;
    state.budgetOverride[to] = V.envBudget(state, to) + amt;
    persist(); render();
  },
  setBillMonth(m) { state.billMonth = m; render(); },
  toggleBill(name) {
    const key = state.billMonth + '|' + name;
    if (state.paidBills.has(key)) state.paidBills.delete(key); else state.paidBills.add(key);
    persist(); render();
  },
  setGoalMonthly(i, v) { state.goalMonthly[i] = v; persist(); render(); },
  goalDeposit(i, amt) {
    const g = GOALS[i];
    // Setoran menambah "terkumpul" pada data contoh bulan ini (disimpan di state).
    state.goalSaved = state.goalSaved || {};
    state.goalSaved[i] = (state.goalSaved[i] ?? g.saved) + amt;
    persist(); render();
  },
  setDebtExtra(v) { state.debtExtra = v; persist(); render(); },
  setCalc(k, v) { state.calc[k] = v; persist(); render(); },
};

window.addEventListener('hashchange', render);
render();

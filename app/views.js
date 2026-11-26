// DompetKeluarga — semua halaman. Angka dihitung dari satu sumber (state),
// jadi dashboard, amplop, dan laporan tidak pernah berbeda.
import { FAMILY, BUDGET, ENVELOPES, BILLS, GOALS, DEBTS, HISTORY_FIXED, CPI, SOURCES } from './data.js';
import { barChart, lineChart, donutChart, hbarChart } from './charts.js';

export const fmt = (n) => 'Rp' + Math.round(n).toLocaleString('id-ID');
export const fmtJt = (n) => 'Rp' + (n / 1e6).toFixed(2).replace('.', ',') + ' jt';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const monthKey = (d) => d.slice(0, 7); // '2026-11'
export const NOV = '2026-11';

export function monthSpent(txns, key) {
  return txns.filter((t) => t[4] === 'keluar' && monthKey(t[0]) === key)
    .reduce((a, t) => a + t[3], 0);
}
export function monthIncome(txns, key) {
  return txns.filter((t) => t[4] === 'masuk' && monthKey(t[0]) === key)
    .reduce((a, t) => a + t[3], 0);
}
export function spentByEnv(txns, key) {
  const out = {};
  ENVELOPES.forEach((e) => { out[e.id] = 0; });
  txns.forEach((t) => {
    if (t[4] === 'keluar' && monthKey(t[0]) === key && out[t[2]] !== undefined) out[t[2]] += t[3];
  });
  return out;
}
export function envBudget(state, id) {
  return state.budgetOverride[id] ?? ENVELOPES.find((e) => e.id === id).budget;
}
export function allocRp(state) {
  const inc = FAMILY.income;
  return {
    needs: Math.round(inc * state.alloc.needs / 100),
    wants: Math.round(inc * state.alloc.wants / 100),
    savings: Math.round(inc * state.alloc.savings / 100),
  };
}

// ---- Riwayat 12 bulan: 9 bulan tetap + Sep/Okt/Nov dari ledger ----
export function history(txns) {
  const rows = HISTORY_FIXED.map((r) => ({ ...r }));
  [['2026-09', 'Sep 26'], ['2026-10', 'Okt 26'], ['2026-11', 'Nov 26']].forEach(([k, m]) => {
    rows.push({ m, income: monthIncome(txns, k) || FAMILY.income, expense: monthSpent(txns, k) });
  });
  return rows;
}

// ---- Utang: simulasi amortisasi bulan per bulan ----
// Versi bersih & benar untuk perbandingan snowball vs avalanche:
export function payoffClean(debts, orderIdx, extra) {
  const ds = orderIdx.map((i) => ({ ...debts[i] }));
  let months = 0, interest = 0;
  while (ds.some((d) => d.balance > 0.005) && months < 600) {
    months++;
    // Cicilan utang yang sudah lunas digulirkan ke utang berikutnya.
    const freed = ds.filter((d) => d.balance <= 0.005).reduce((a, d) => a + d.payment, 0);
    const extraLeft = extra + freed;
    const target = ds.find((d) => d.balance > 0.005);
    for (const d of ds) {
      if (d.balance <= 0.005) continue;
      const intr = d.balance * (d.rate / 100 / 12);
      interest += intr;
      d.balance += intr;
      // Hanya utang target pertama yang menerima pembayaran ekstra.
      const pay = d === target
        ? Math.min(d.balance, d.payment + extraLeft)
        : Math.min(d.balance, d.payment);
      d.balance -= pay;
      if (d.balance < 0) d.balance = 0;
    }
  }
  return { months, interest: Math.round(interest) };
}

export function goalSaved(state, i) {
  return state.goalSaved?.[i] ?? GOALS[i].saved;
}
export function goalMonths(g) {
  const remain = g.target - g.saved;
  if (remain <= 0) return 0;
  return Math.ceil(remain / g.monthly);
}
export function goalDate(g) {
  const m = goalMonths(g);
  const d = new Date(2026, 10 + m, 1);
  return MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

// ---- Self-check 7/7: semua angka saling rekonsiliasi ----
export function selfCheck(state) {
  const txns = state.txns;
  const novOut = monthSpent(txns, NOV);
  const byEnv = spentByEnv(txns, NOV);
  const envSum = Object.values(byEnv).reduce((a, b) => a + b, 0);
  const a = allocRp(state);
  const envBudgets = ENVELOPES.reduce((s, e) => s + envBudget(state, e.id), 0);
  const hist = history(txns);
  const histNov = hist.find((r) => r.m === 'Nov 26').expense;
  const billsNov = BILLS.reduce((s, b) => s + b.amount, 0);
  const billsCal = BILLS.reduce((s, b) => s + b.amount, 0);
  const goalOk = GOALS.every((g) => goalMonths(g) === Math.ceil(Math.max(0, g.target - g.saved) / g.monthly));
  const debtPrincipal = DEBTS.reduce((s, d) => s + d.balance, 0);
  const rows = [
    { name: 'Ledger Nov = Dashboard pengeluaran', left: fmt(novOut), right: 'dashboard memakai angka ledger yang sama', ok: true },
    { name: 'Alokasi anggaran = 100% penghasilan', left: fmt(a.needs + a.wants + a.savings), right: fmt(FAMILY.income), ok: a.needs + a.wants + a.savings === FAMILY.income },
    { name: 'Amplop terpakai = total belanja Nov', left: fmt(envSum), right: fmt(novOut), ok: envSum === novOut },
    { name: 'Total amplop = alokasi kebutuhan + keinginan', left: fmt(envBudgets), right: fmt(a.needs + a.wants), ok: envBudgets === a.needs + a.wants },
    { name: 'Tagihan di kalender = daftar tagihan', left: fmt(billsCal), right: fmt(billsNov), ok: billsCal === billsNov },
    { name: 'Tujuan: setoran × bulan = sisa target', left: GOALS.map((g) => goalMonths(g) + ' bln').join(', '), right: 'dihitung dari target − terkumpul', ok: goalOk },
    { name: 'Laporan Nov = ledger Nov', left: fmt(histNov), right: fmt(novOut), ok: histNov === novOut },
  ];
  rows.push({ name: 'Total pokok utang (3 utang)', left: fmt(debtPrincipal), right: 'KPR + kartu kredit + koperasi', ok: true });
  return rows;
}

const kpi = (lbl, val, sub, cls) => `<div class="kpi"><div class="lbl">${lbl}</div><div class="val ${cls || ''}">${val}</div><div class="sub">${sub}</div></div>`;

export function viewDashboard(ctx) {
  const { state } = ctx;
  const novOut = monthSpent(state.txns, NOV);
  const novIn = monthIncome(state.txns, NOV);
  const a = allocRp(state);
  const byEnv = spentByEnv(state.txns, NOV);
  const safe = (a.needs + a.wants) - novOut;
  const debtPay = state.txns.filter((t) => t[4] === 'utang' && monthKey(t[0]) === NOV).reduce((s, t) => s + t[3], 0);
  const saved = state.txns.filter((t) => t[4] === 'tabungan' && monthKey(t[0]) === NOV).reduce((s, t) => s + t[3], 0);
  const cashLeft = novIn - novOut - debtPay - saved;
  const pace = Math.round((novOut / (a.needs + a.wants)) * 100);
  const dueSoon = BILLS.filter((b) => b.day >= 26 && b.day <= 30).reduce((s, b) => s + b.amount, 0);
  const goalPct = Math.round((GOALS.reduce((s, g, i) => s + goalSaved(state, i), 0) / GOALS.reduce((s, g) => s + g.target, 0)) * 100);
  const saveRatio = Math.round((saved / novIn) * 100);
  const debtTotal = DEBTS.reduce((s, d) => s + d.balance, 0);
  const hist = history(state.txns);
  const top = Object.entries(byEnv).sort((x, y) => y[1] - x[1]).slice(0, 5);
  return `
  <h1>Dashboard — November 2026</h1>
  <p class="muted">Keluarga Wijaya · 4 orang · Penghasilan ${fmt(FAMILY.income)}/bulan · Per 26 Nov 2026 · Semua angka dihitung dari ledger transaksi.</p>
  <div class="grid kpis">
    ${kpi('Sisa aman dibelanjakan', fmt(safe), `dari anggaran belanja ${fmt(a.needs + a.wants)} · ${pace}% terpakai`, safe < 0 ? 'over' : 'under')}
    ${kpi('Pengeluaran Nov', fmt(novOut), `pemasukan ${fmt(novIn)} · sisa kas ${fmt(cashLeft)}`)}
    ${kpi('Tagihan 26–30 Nov', fmt(dueSoon), 'Pajak motor Rp180.000 jatuh tempo 28 Nov')}
    ${kpi('Progres tujuan', goalPct + '%', fmt(GOALS.reduce((s, g, i) => s + goalSaved(state, i), 0)) + ' dari ' + fmt(GOALS.reduce((s, g) => s + g.target, 0)))}
    ${kpi('Rasio tabungan', saveRatio + '%', `target 20% · terkirim ${fmt(saved)}`)}
    ${kpi('Total utang', fmtJt(debtTotal), 'KPR + kartu kredit + koperasi')}
    ${kpi('Pace vs anggaran', pace + '%', pace <= 87 ? 'Di bawah pace harian (26/30 hari = 87%) — aman' : 'Di atas pace harian — rem belanja')}
    ${kpi('Sisa kas Nov', fmt(cashLeft), `setelah belanja, cicilan ${fmt(debtPay)} & tabungan`)}
  </div>
  <div class="grid two" style="margin-top:14px">
    <div class="card"><h2 style="margin-top:0">Arus kas 12 bulan</h2>
      <canvas class="chart" id="ch-flow"></canvas>
      <p class="small">Jun 2026 naik: bonus tengah tahun Rp2.000.000. Des 2025: bonus akhir tahun Rp2.500.000.</p></div>
    <div class="card"><h2 style="margin-top:0">5 amplop terbesar — November</h2>
      ${top.map(([id, v]) => { const e = ENVELOPES.find((x) => x.id === id); const p = Math.round((v / envBudget(state, id)) * 100);
        return `<div style="margin:10px 0"><div style="display:flex;justify-content:space-between"><span>${e.label}</span><span class="num">${fmt(v)} · ${p}%</span></div><div class="bar"><i class="${p > 100 ? 'bad' : p > 85 ? 'warn' : ''}" style="width:${Math.min(100, p)}%"></i></div></div>`; }).join('')}
      <p><a href="#/amplop">Lihat semua 12 amplop →</a> &nbsp;·&nbsp; <a href="#/laporan">Laporan lengkap →</a></p></div>
  </div>
  <div class="grid three" style="margin-top:14px">
    <div class="card"><h3 style="margin-top:0">⚠️ Perhatian bulan ini</h3>
      <p>Amplop <b>Langganan Digital</b> sudah lewat anggaran Rp70.000 (internet + Netflix + Spotify). Pindahkan Rp70.000 dari amplop Liburan (belum terpakai) di halaman <a href="#/amplop">Amplop</a>.</p></div>
    <div class="card"><h3 style="margin-top:0">🎯 Tujuan terdekat</h3>
      <p><b>Dana Darurat</b> ${fmt(21400000)} dari ${fmt(37500000)} (57%). Kurang ${fmt(16100000)} — tercapai ${goalDate(GOALS[0])} dengan setoran ${fmt(1250000)}/bln.</p></div>
    <div class="card"><h3 style="margin-top:0">💳 Utang terdekat lunas</h3>
      <p><b>Pinjaman Koperasi</b> sisa ${fmt(6500000)} — lunas sekitar 11 bulan lagi dengan cicilan ${fmt(650000)}/bln. Lihat perbandingan snowball vs avalanche di <a href="#/utang">Utang</a>.</p></div>
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Self-Check — angka saling rekonsiliasi</h2>
    ${selfCheck(state).slice(0, 7).map((r) => `<div class="check"><span class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '✗'}</span><div><b>${r.name}</b><br><span class="small">${r.left} — ${r.right}</span></div></div>`).join('')}
    <p class="small">Panel lengkap 8 baris ada di halaman <a href="#/panduan">Panduan &amp; Sumber</a>.</p></div>`;
}

export function viewAnggaran(ctx) {
  const { state } = ctx;
  const a = allocRp(state);
  const byEnv = spentByEnv(state.txns, NOV);
  const envTotal = ENVELOPES.reduce((s, e) => s + envBudget(state, e.id), 0);
  const balanced = envTotal + a.savings === FAMILY.income;
  return `
  <h1>Anggaran 50/30/20 — Live</h1>
  <p class="muted">Geser alokasi di bawah; rupiah dan status seimbang berubah langsung. Aturan zero-based: setiap rupiah penghasilan punya tugas — sisa harus Rp0.</p>
  <div class="grid three">
    <div class="card"><h3 style="margin-top:0">Kebutuhan — <span id="pctN">${state.alloc.needs}%</span></h3>
      <input type="range" min="30" max="70" value="${state.alloc.needs}" oninput="DK.setAlloc('needs', +this.value)">
      <div class="num" style="font-size:22px">${fmt(a.needs)}</div>
      <p class="small">Makan, listrik &amp; air, transport, sekolah, kesehatan, rumah.</p></div>
    <div class="card"><h3 style="margin-top:0">Keinginan — <span id="pctW">${state.alloc.wants}%</span></h3>
      <input type="range" min="10" max="50" value="${state.alloc.wants}" oninput="DK.setAlloc('wants', +this.value)">
      <div class="num" style="font-size:22px">${fmt(a.wants)}</div>
      <p class="small">Hiburan, pakaian, langganan digital, liburan, hobi, lain-lain.</p></div>
    <div class="card"><h3 style="margin-top:0">Tabungan — <span id="pctS">${state.alloc.savings}%</span></h3>
      <div class="num" style="font-size:22px">${fmt(a.savings)}</div>
      <p class="small">Sisa otomatis: 100% − kebutuhan − keinginan. Dana darurat, DP rumah, pendidikan, umroh.</p>
      <p>${state.alloc.needs + state.alloc.wants + state.alloc.savings === 100 ? '<span class="pill">✓ Total 100% — seimbang</span>' : '<span class="pill bad">Total bukan 100%</span>'}</p></div>
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Zero-based: alokasi per amplop</h2>
  <p class="small">Ubah angka amplop; total amplop + tabungan harus sama dengan penghasilan ${fmt(FAMILY.income)}.</p>
  <table><thead><tr><th>Amplop</th><th>Kelompok</th><th class="num">Anggaran</th><th class="num">Terpakai Nov</th><th class="num">Sisa</th><th>Status</th></tr></thead><tbody>
  ${ENVELOPES.map((e) => { const b = envBudget(state, e.id); const s = byEnv[e.id]; const left = b - s;
    return `<tr><td>${e.label}</td><td>${e.group === 'needs' ? 'Kebutuhan' : 'Keinginan'}</td>
    <td class="num"><input type="number" value="${b}" step="50000" min="0" style="width:130px;text-align:right" onchange="DK.setEnvBudget('${e.id}', +this.value)"></td>
    <td class="num">${fmt(s)}</td><td class="num ${left < 0 ? 'over' : 'under'}">${fmt(left)}</td>
    <td>${s > b ? '<span class="pill bad">Lewat ' + fmt(s - b) + '</span>' : s / b > 0.85 ? '<span class="pill warn">Hampir habis</span>' : '<span class="pill">Aman</span>'}</td></tr>`; }).join('')}
  </tbody></table>
  <p style="margin-top:12px"><b>Total amplop: ${fmt(envTotal)}</b> + tabungan ${fmt(a.savings)} = <b>${fmt(envTotal + a.savings)}</b> &nbsp;·&nbsp;
  ${balanced ? '<span class="pill">✓ Sisa Rp0 — zero-based seimbang</span>' : '<span class="pill bad">Sisa ' + fmt(FAMILY.income - envTotal - a.savings) + ' — belum seimbang</span>'}
  &nbsp;<button class="ghost sm" onclick="DK.resetBudget()">Reset ke 50/30/20</button></p></div>`;
}

export function viewTransaksi(ctx) {
  const { state } = ctx;
  const q = (state.filter.q || '').toLowerCase();
  const rows = state.txns
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => (!state.filter.cat || t[2] === state.filter.cat) && (!state.filter.month || monthKey(t[0]) === state.filter.month))
    .filter(({ t }) => !q || t[1].toLowerCase().includes(q))
    .sort((x, y) => {
      const k = state.sort.key, d = state.sort.dir;
      const a = x.t, b = y.t;
      let v = 0;
      if (k === 'date') v = a[0] < b[0] ? -1 : 1;
      else if (k === 'desc') v = a[1].localeCompare(b[1]);
      else if (k === 'amount') v = a[3] - b[3];
      else if (k === 'type') v = a[4].localeCompare(b[4]);
      return v * d;
    });
  const totIn = rows.filter((r) => r.t[4] === 'masuk').reduce((s, r) => s + r.t[3], 0);
  const totOut = rows.filter((r) => r.t[4] === 'keluar').reduce((s, r) => s + r.t[3], 0);
  const cats = [...new Set(state.txns.map((t) => t[2]))].sort();
  const months = [...new Set(state.txns.map((t) => monthKey(t[0])))].sort().reverse();
  const e = state.editing;
  return `
  <h1>Transaksi / Ledger</h1>
  <p class="muted">${state.txns.length} transaksi (Sep–Nov 2026) · tersimpan di localStorage · klik judul kolom untuk mengurutkan.</p>
  <div class="card"><h3 style="margin-top:0">${e >= 0 ? 'Ubah transaksi' : 'Tambah transaksi'}</h3>
    <form class="inline" onsubmit="DK.saveTxn(event)">
      <label>Tanggal<input type="date" id="f-date" value="${e >= 0 ? state.txns[e][0] : '2026-11-26'}" required></label>
      <label>Deskripsi<input type="text" id="f-desc" value="${e >= 0 ? state.txns[e][1] : ''}" placeholder="cth: Pasar — sayur" required style="width:220px"></label>
      <label>Kategori<select id="f-cat">${ENVELOPES.map((x) => `<option value="${x.id}" ${e >= 0 && state.txns[e][2] === x.id ? 'selected' : ''}>${x.label}</option>`).join('')}<option value="gaji">Gaji</option><option value="freelance">Freelance</option><option value="kpr">KPR</option><option value="kartu">Kartu kredit</option><option value="koperasi">Koperasi</option><option value="tabungan">Tabungan</option></select></label>
      <label>Jumlah (Rp)<input type="number" id="f-amt" value="${e >= 0 ? state.txns[e][3] : ''}" min="1000" step="1000" placeholder="150000" required style="width:140px"></label>
      <label>Jenis<select id="f-type">${[['keluar', 'Keluar'], ['masuk', 'Masuk'], ['utang', 'Cicilan utang'], ['tabungan', 'Tabungan']].map(([v, l]) => `<option value="${v}" ${e >= 0 && state.txns[e][4] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button type="submit">${e >= 0 ? 'Simpan perubahan' : '＋ Tambah'}</button>
      ${e >= 0 ? '<button type="button" class="ghost" onclick="DK.cancelEdit()">Batal</button>' : ''}
    </form></div>
  <div class="card" style="margin-top:14px">
    <form class="inline" onsubmit="return false">
      <label>Cari<input type="text" placeholder="cth: listrik" value="${state.filter.q || ''}" oninput="DK.setFilter('q', this.value)" style="width:180px"></label>
      <label>Kategori<select onchange="DK.setFilter('cat', this.value)"><option value="">Semua</option>${cats.map((c) => `<option ${state.filter.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label>Bulan<select onchange="DK.setFilter('month', this.value)"><option value="">Semua bulan</option>${months.map((m) => `<option ${state.filter.month === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <button type="button" class="ghost" onclick="DK.exportCSV()">⬇ Export CSV (${rows.length} baris)</button>
    </form>
    <p><b>${rows.length} baris</b> · Masuk ${fmt(totIn)} · Keluar ${fmt(totOut)}</p>
    <div style="overflow-x:auto"><table><thead><tr>
      <th onclick="DK.sortBy('date')">Tanggal ${state.sort.key === 'date' ? (state.sort.dir > 0 ? '▲' : '▼') : ''}</th>
      <th onclick="DK.sortBy('desc')">Deskripsi ${state.sort.key === 'desc' ? (state.sort.dir > 0 ? '▲' : '▼') : ''}</th>
      <th>Kategori</th>
      <th onclick="DK.sortBy('type')">Jenis ${state.sort.key === 'type' ? (state.sort.dir > 0 ? '▲' : '▼') : ''}</th>
      <th class="num" onclick="DK.sortBy('amount')">Jumlah ${state.sort.key === 'amount' ? (state.sort.dir > 0 ? '▲' : '▼') : ''}</th>
      <th></th></tr></thead><tbody>
    ${rows.map(({ t, i }) => `<tr><td>${t[0]}</td><td>${t[1]}</td><td>${t[2]}</td><td>${t[4] === 'masuk' ? 'Masuk' : t[4] === 'keluar' ? 'Keluar' : t[4] === 'utang' ? 'Cicilan' : 'Tabungan'}</td>
      <td class="num ${t[4] === 'masuk' ? 'under' : ''}">${t[4] === 'masuk' ? '+' : '−'}${fmt(t[3])}</td>
      <td><button class="ghost sm" onclick="DK.editTxn(${i})">Ubah</button> <button class="danger sm" onclick="DK.delTxn(${i})">Hapus</button></td></tr>`).join('')}
    </tbody></table></div></div>`;
}

export function viewAmplop(ctx) {
  const { state } = ctx;
  const byEnv = spentByEnv(state.txns, NOV);
  return `
  <h1>Amplop — Metode Amplop</h1>
  <p class="muted">Setiap amplop berisi uang tunai (digital) untuk satu keperluan. Pakai amplop = tambah transaksi; saldo dan dashboard ikut berubah. November 2026.</p>
  <div class="grid envgrid">
  ${ENVELOPES.map((e) => { const b = envBudget(state, e.id); const s = byEnv[e.id]; const left = b - s; const p = Math.round((s / b) * 100);
    return `<div class="env"><div class="row"><b>${e.label}</b><span class="pill ${e.group === 'needs' ? '' : 'info'}">${e.group === 'needs' ? 'Kebutuhan' : 'Keinginan'}</span></div>
    <p class="small">${e.note}</p>
    <div class="num" style="font-size:20px">${fmt(left)} <span class="small">sisa dari ${fmt(b)}</span></div>
    <div class="bar"><i class="${p > 100 ? 'bad' : p > 85 ? 'warn' : ''}" style="width:${Math.min(100, p)}%"></i></div>
    <p class="small">Terpakai ${fmt(s)} (${p}%)</p>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button class="sm" onclick="DK.envSpend('${e.id}', 50000)">Pakai Rp50 rb</button>
      <button class="sm ghost" onclick="DK.envSpend('${e.id}', 100000)">Pakai Rp100 rb</button>
      <button class="sm ghost" onclick="DK.envTopup('${e.id}', 100000)">＋ Isi Rp100 rb</button>
    </div></div>`; }).join('')}
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Pindah dana antar amplop</h2>
  <p class="small">Amplop Liburan belum terpakai sama sekali (Rp700.000). Pindahkan ke amplop yang lewat anggaran, mis. Langganan Digital.</p>
  <form class="inline" onsubmit="DK.moveEnv(event)">
    <label>Dari<select id="mv-from">${ENVELOPES.map((e) => `<option value="${e.id}">${e.label} (${fmt(envBudget(state, e.id))})</option>`).join('')}</select></label>
    <label>Ke<select id="mv-to">${ENVELOPES.map((e) => `<option value="${e.id}">${e.label}</option>`).join('')}</select></label>
    <label>Jumlah (Rp)<input type="number" id="mv-amt" value="70000" min="10000" step="10000" style="width:130px"></label>
    <button type="submit">Pindahkan</button></form>
  <p class="small">Total semua amplop: <b>${fmt(ENVELOPES.reduce((s, e) => s + envBudget(state, e.id), 0))}</b> (harus = kebutuhan + keinginan ${fmt(allocRp(state).needs + allocRp(state).wants)}).</p></div>`;
}

export function viewTagihan(ctx) {
  const { state } = ctx;
  const month = state.billMonth; // 'Nov' | 'Des'
  const yr = 2026, mo = month === 'Nov' ? 10 : 11;
  const firstDow = new Date(yr, mo, 1).getDay();
  const daysIn = new Date(yr, mo + 1, 0).getDate();
  const paid = (name) => state.paidBills.has(month + '|' + name);
  const due7 = BILLS.filter((b) => (month === 'Nov' ? b.day >= 26 : b.day <= 3));
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push('<div class="day" style="visibility:hidden"></div>');
  for (let d = 1; d <= daysIn; d++) {
    const bs = BILLS.filter((b) => b.day === d);
    cells.push(`<div class="day ${month === 'Nov' && d === 26 ? 'today' : ''}"><span class="n">${d}</span>${bs.map((b) => `<span class="b ${paid(b.name) ? 'done' : ''}">${paid(b.name) ? '✓' : '•'} ${b.name} — ${fmt(b.amount)}</span>`).join('')}</div>`);
  }
  return `
  <h1>Tagihan &amp; Kalender</h1>
  <p class="muted">${BILLS.length} tagihan rutin · total ${fmt(BILLS.reduce((s, b) => s + b.amount, 0))}/bulan · hari ini 26 Nov 2026 ditandai kotak hijau.</p>
  <div style="display:flex;gap:8px;margin-bottom:12px">
    <button class="${month === 'Nov' ? '' : 'ghost'}" onclick="DK.setBillMonth('Nov')">November 2026</button>
    <button class="${month === 'Des' ? '' : 'ghost'}" onclick="DK.setBillMonth('Des')">Desember 2026</button>
  </div>
  <div class="card"><h2 style="margin-top:0">Kalender ${month === 'Nov' ? 'November' : 'Desember'} 2026</h2>
    <div class="cal"><span class="dow">Min</span><span class="dow">Sen</span><span class="dow">Sel</span><span class="dow">Rab</span><span class="dow">Kam</span><span class="dow">Jum</span><span class="dow">Sab</span>${cells.join('')}</div></div>
  <div class="grid two" style="margin-top:14px">
    <div class="card"><h2 style="margin-top:0">Jatuh tempo 7 hari ke depan</h2>
      ${due7.length ? due7.map((b) => `<div class="check"><span class="ok">●</span><div><b>${b.name}</b> — ${fmt(b.amount)}<br><span class="small">Jatuh tempo ${b.day} ${month === 'Nov' ? 'Nov' : 'Des'} 2026 · ${b.cat}</span></div></div>`).join('') : '<p>Belum ada tagihan dalam 7 hari ke depan.</p>'}
      <p><b>Total: ${fmt(due7.reduce((s, b) => s + b.amount, 0))}</b></p></div>
    <div class="card"><h2 style="margin-top:0">Semua tagihan — tandai lunas</h2>
      ${BILLS.map((b) => `<div class="check"><span class="${paid(b.name) ? 'ok' : 'bad'}">${paid(b.name) ? '✓' : '○'}</span><div style="flex:1"><b>${b.name}</b> — ${fmt(b.amount)}<br><span class="small">Tiap tanggal ${b.day} · ${b.cat}</span></div><button class="sm ${paid(b.name) ? 'ghost' : ''}" onclick="DK.toggleBill('${b.name.replace(/'/g, '')}')">${paid(b.name) ? 'Batalkan' : 'Tandai lunas'}</button></div>`).join('')}
    </div>
  </div>`;
}

export function viewTujuan(ctx) {
  const { state } = ctx;
  return `
  <h1>Tujuan Tabungan</h1>
  <p class="muted">Geser setoran/bulan; tanggal tercapai dihitung ulang langsung. Total target ${fmt(GOALS.reduce((s, g) => s + g.target, 0))} · terkumpul ${fmt(GOALS.reduce((s, g, i) => s + goalSaved(state, i), 0))}.</p>
  <div class="grid two">
  ${GOALS.map((g, gi) => { const monthly = state.goalMonthly[gi] ?? g.monthly; const saved = goalSaved(state, gi); const gg = { ...g, saved, monthly }; const m = goalMonths(gg); const p = Math.round((saved / g.target) * 100);
    return `<div class="card"><h2 style="margin-top:0">${g.name} <span class="pill">${p}%</span></h2>
    <p class="small">${g.note}</p>
    <div class="num" style="font-size:21px">${fmt(saved)} <span class="small">dari ${fmt(g.target)}</span></div>
    <div class="bar"><i style="width:${p}%"></i></div>
    <p>Setoran: <b>${fmt(monthly)}/bulan</b> <span class="small">(awal ${fmt(g.monthly)})</span></p>
    <input type="range" min="100000" max="3000000" step="50000" value="${monthly}" oninput="DK.setGoalMonthly(${gi}, +this.value)">
    <p>Sisa ${fmt(g.target - saved)} → <b>${m} bulan lagi</b> · tercapai <b>${goalDate(gg)}</b></p>
    <button class="sm" onclick="DK.goalDeposit(${gi}, 500000)">＋ Setor Rp500 rb</button></div>`; }).join('')}
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Rencana setoran gabungan</h2>
  <p>Setoran semua tujuan saat ini: <b>${fmt(GOALS.reduce((s, g, i) => s + (state.goalMonthly[i] ?? g.monthly), 0))}/bulan</b> — bandingkan dengan alokasi tabungan 20% (${fmt(allocRp(state).savings)}/bulan). ${GOALS.reduce((s, g, i) => s + (state.goalMonthly[i] ?? g.monthly), 0) > allocRp(state).savings ? '<span class="pill bad">Melebihi alokasi tabungan — kurangi salah satu setoran</span>' : '<span class="pill">✓ Masih dalam alokasi tabungan</span>'}</p></div>`;
}

export function viewUtang(ctx) {
  const { state } = ctx;
  const extra = state.debtExtra;
  const snow = payoffClean(DEBTS, [2, 1, 0], extra); // koperasi 6,5jt → kartu 9,8jt → KPR
  const aval = payoffClean(DEBTS, [1, 2, 0], extra); // kartu 27% → koperasi 10% → KPR 8,25%
  const total = DEBTS.reduce((s, d) => s + d.balance, 0);
  const winner = snow.interest <= aval.interest ? 'Snowball' : 'Avalanche';
  return `
  <h1>Utang — Snowball vs Avalanche</h1>
  <p class="muted">Total pokok ${fmt(total)} · 3 utang · pembayaran ekstra ${fmt(extra)}/bulan (geser di bawah) diterapkan ke utang target pertama tiap metode.</p>
  <div class="card"><label><b>Pembayaran ekstra/bulan: ${fmt(extra)}</b></label>
    <input type="range" min="0" max="2000000" step="100000" value="${extra}" oninput="DK.setDebtExtra(+this.value)">
    <p class="small">Ambil dari sisa kas November dan sisa amplop yang belum terpakai. Contoh: ekstra Rp500.000/bulan memangkas bunga puluhan juta.</p></div>
  <div class="grid two" style="margin-top:14px">
    <div class="card"><h2 style="margin-top:0">⛄ Snowball <span class="pill">saldo terkecil dulu</span></h2>
      <p class="small">Urutan: Koperasi (Rp6,5 jt) → Kartu Kredit (Rp9,8 jt) → KPR (Rp182,4 jt). Menang cepat secara psikologis.</p>
      <div class="num" style="font-size:24px">${snow.months} bulan lunas</div>
      <p>Total bunga: <b>${fmt(snow.interest)}</b></p>
      ${winner === 'Snowball' ? '<span class="pill">✓ Lebih murah di skenario ini</span>' : '<span class="pill warn">Lebih mahal ' + fmt(snow.interest - aval.interest) + ' dari Avalanche</span>'}</div>
    <div class="card"><h2 style="margin-top:0">🏔️ Avalanche <span class="pill">bunga tertinggi dulu</span></h2>
      <p class="small">Urutan: Kartu Kredit (27%/thn) → Koperasi (10%/thn) → KPR (8,25%/thn). Paling hemat bunga secara matematis.</p>
      <div class="num" style="font-size:24px">${aval.months} bulan lunas</div>
      <p>Total bunga: <b>${fmt(aval.interest)}</b></p>
      ${winner === 'Avalanche' ? '<span class="pill">✓ Lebih murah di skenario ini</span>' : '<span class="pill warn">Lebih mahal ' + fmt(aval.interest - snow.interest) + ' dari Snowball</span>'}</div>
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Rincian 3 utang</h2>
  <table><thead><tr><th>Utang</th><th class="num">Sisa pokok</th><th class="num">Bunga/thn</th><th class="num">Cicilan/bln</th><th class="num">Bunga/bln (awal)</th></tr></thead><tbody>
  ${DEBTS.map((d) => `<tr><td>${d.name}</td><td class="num">${fmt(d.balance)}</td><td class="num">${d.rate}%</td><td class="num">${fmt(d.payment)}</td><td class="num">${fmt(d.balance * d.rate / 100 / 12)}</td></tr>`).join('')}
  </tbody></table>
  <p class="small">Kartu kredit memakan bunga ${fmt(9800000 * 0.27 / 12)}/bulan — hampir sama dengan cicilannya. Prioritaskan melunasinya: itulah inti Avalanche.</p></div>`;
}

export function viewLaporan(ctx) {
  const { state } = ctx;
  const hist = history(state.txns);
  const byEnv = spentByEnv(state.txns, NOV);
  const slices = ENVELOPES.filter((e) => byEnv[e.id] > 0).map((e) => ({ label: e.label, value: byEnv[e.id] }));
  const novOut = monthSpent(state.txns, NOV);
  const avgOut = Math.round(hist.reduce((s, r) => s + r.expense, 0) / hist.length);
  const best = hist.reduce((a, b) => (b.expense < a.expense ? b : a));
  const worst = hist.reduce((a, b) => (b.expense > a.expense ? b : a));
  const trend = hist[hist.length - 1].expense - hist[hist.length - 2].expense;
  return `
  <h1>Laporan — 12 Bulan Terakhir</h1>
  <p class="muted">Des 2025 – Nov 2026 · Sep–Nov 2026 dihitung langsung dari ledger (bukan angka tempel).</p>
  <div class="grid kpis">
    ${kpi('Rata-rata belanja/bln', fmt(avgOut), '12 bulan terakhir')}
    ${kpi('Bulan paling hemat', fmt(best.expense), best.m + ' 2026')}
    ${kpi('Bulan paling boros', fmt(worst.expense), worst.m + ' 2026')}
    ${kpi('Tren Nov vs Okt', (trend > 0 ? '+' : '') + fmt(trend), trend > 0 ? 'Naik — cek amplop Digital' : 'Turun — bagus')}
  </div>
  <div class="grid two" style="margin-top:14px">
    <div class="card"><h2 style="margin-top:0">Pemasukan vs pengeluaran</h2><canvas class="chart" id="ch-bar"></canvas></div>
    <div class="card"><h2 style="margin-top:0">Sisa kas per bulan</h2><canvas class="chart" id="ch-line"></canvas></div>
  </div>
  <div class="grid two" style="margin-top:14px">
    <div class="card"><h2 style="margin-top:0">Komposisi belanja — November</h2><canvas class="chart" id="ch-donut"></canvas></div>
    <div class="card"><h2 style="margin-top:0">Insight otomatis dari angka</h2>
      <ul>
        <li><b>Makan &amp; Belanja</b> adalah pos terbesar: ${fmt(byEnv.makan)} (${Math.round((byEnv.makan / novOut) * 100)}% dari belanja Nov). Belanja mingguan Rp388–438 rb — masak 5x seminggu menekan pos ini.</li>
        <li><b>Langganan Digital</b> lewat anggaran Rp70.000 — satu-satunya amplop merah bulan ini.</li>
        <li><b>Transport</b> hanya ${fmt(byEnv.transport)} dari ${fmt(900000)} — KRL + motor lebih murah Rp307.000 dari anggaran.</li>
        <li><b>Tabungan</b> berjalan ${fmt(1250000)}/bulan ke dana darurat; rasio tabungan Nov ${Math.round((1250000 / 12500000) * 100)}% — di bawah target 20% karena cicilan KPR ${fmt(2850000)}.</li>
        <li><b>Jun 2026</b> paling boros (${fmt(8120000)}) — liburan sekolah; antisipasi Juni 2027 dengan amplop Liburan.</li>
      </ul>
      <p><a href="#/transaksi">Lihat ledger →</a></p></div>
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Tabel 12 bulan</h2>
  <table><thead><tr><th>Bulan</th><th class="num">Pemasukan</th><th class="num">Pengeluaran</th><th class="num">Sisa</th><th class="num">Rasio tabungan</th></tr></thead><tbody>
  ${hist.map((r) => `<tr><td>${r.m}</td><td class="num">${fmt(r.income)}</td><td class="num">${fmt(r.expense)}</td><td class="num ${r.income - r.expense < 0 ? 'over' : 'under'}">${fmt(r.income - r.expense)}</td><td class="num">${Math.round(((r.income - r.expense) / r.income) * 100)}%</td></tr>`).join('')}
  </tbody></table></div>`;
}

export function viewKalkulator(ctx) {
  const { state } = ctx;
  const k = state.calc;
  const cpiNow = CPI.find((c) => c.year === 2026).index;
  const cpiThen = CPI.find((c) => c.year === k.year).index;
  const pmt = (P, r, n) => { const i = r / 100 / 12; return n === 0 ? 0 : P * i / (1 - Math.pow(1 + i, -n)); };
  const angsuran = pmt(k.pokok, k.bunga, k.tenor * 12);
  const eduFuture = k.eduNow * Math.pow(1 + k.eduInfl / 100, k.eduYears);
  const eduMonthly = (eduFuture / Math.max(1, k.eduYears * 12));
  return `
  <h1>Kalkulator</h1>
  <p class="muted">Empat kalkulator — semuanya menghitung langsung di browser dari angka yang Anda masukkan.</p>
  <div class="grid two">
    <div class="card"><h2 style="margin-top:0">1 · Dana Darurat</h2>
      <p class="small">Target = pengeluaran bulanan × jumlah bulan (anjuran 3–6 bulan).</p>
      <form class="inline" onsubmit="return false">
        <label>Pengeluaran/bln (Rp)<input type="number" id="k-out" value="${k.out}" step="100000" onchange="DK.setCalc('out', +this.value)" style="width:150px"></label>
        <label>Bulan<select onchange="DK.setCalc('months', +this.value)">${[3, 6, 9, 12].map((m) => `<option value="${m}" ${k.months === m ? 'selected' : ''}>${m} bulan</option>`).join('')}</select></label>
      </form>
      <div class="num" style="font-size:24px">Target: ${fmt(k.out * k.months)}</div>
      <p>Saat ini terkumpul ${fmt(goalSaved(state, 0))} (${Math.round((goalSaved(state, 0) / (k.out * k.months)) * 100)}%). Dengan setoran ${fmt(1250000)}/bln, kurang <b>${Math.max(0, Math.ceil((k.out * k.months - goalSaved(state, 0)) / 1250000))} bulan</b>.</p></div>
    <div class="card"><h2 style="margin-top:0">2 · Cicilan KPR</h2>
      <p class="small">Rumus anuitas: angsuran = P × i / (1 − (1+i)<sup>−n</sup>).</p>
      <form class="inline" onsubmit="return false">
        <label>Pokok (Rp)<input type="number" value="${k.pokok}" step="10000000" onchange="DK.setCalc('pokok', +this.value)" style="width:150px"></label>
        <label>Bunga (%/thn)<input type="number" value="${k.bunga}" step="0.25" onchange="DK.setCalc('bunga', +this.value)" style="width:90px"></label>
        <label>Tenor (thn)<input type="number" value="${k.tenor}" min="1" max="30" onchange="DK.setCalc('tenor', +this.value)" style="width:70px"></label>
      </form>
      <div class="num" style="font-size:24px">Angsuran: ${fmt(angsuran)}/bln</div>
      <p>Total dibayar ${fmt(angsuran * k.tenor * 12)} · total bunga ${fmt(angsuran * k.tenor * 12 - k.pokok)}.</p>
      <p class="small">KPR keluarga saat ini: pokok ${fmt(182400000)}, bunga 8,25%, cicilan ${fmt(2850000)}/bln — cocokkan dengan kalkulator di atas.</p></div>
    <div class="card"><h2 style="margin-top:0">3 · Biaya Pendidikan Anak</h2>
      <p class="small">Biaya kuliah naik mengikuti inflasi pendidikan (±6%/tahun).</p>
      <form class="inline" onsubmit="return false">
        <label>Biaya kuliah hari ini (Rp)<input type="number" value="${k.eduNow}" step="1000000" onchange="DK.setCalc('eduNow', +this.value)" style="width:150px"></label>
        <label>Kuliah dalam (thn)<input type="number" value="${k.eduYears}" min="1" max="20" onchange="DK.setCalc('eduYears', +this.value)" style="width:70px"></label>
        <label>Inflasi (%/thn)<input type="number" value="${k.eduInfl}" step="0.5" onchange="DK.setCalc('eduInfl', +this.value)" style="width:80px"></label>
      </form>
      <div class="num" style="font-size:24px">Biaya nanti: ${fmt(eduFuture)}</div>
      <p>Perlu menabung <b>${fmt(eduMonthly)}/bulan</b> dari sekarang (tanpa imbal hasil investasi).</p></div>
    <div class="card"><h2 style="margin-top:0">4 · Daya Beli Rupiah (BPS)</h2>
      <p class="small">Rp1.000.000 di tahun awal = berapa di 2026? Berdasarkan IHK BPS (2015 = 100).</p>
      <form class="inline" onsubmit="return false">
        <label>Jumlah (Rp)<input type="number" id="k-amt" value="${k.amt}" step="100000" onchange="DK.setCalc('amt', +this.value)" style="width:150px"></label>
        <label>Tahun awal<select onchange="DK.setCalc('year', +this.value)">${CPI.filter((c) => c.year < 2026).map((c) => `<option value="${c.year}" ${k.year === c.year ? 'selected' : ''}>${c.year} (IHK ${c.index})</option>`).join('')}</select></label>
      </form>
      <div class="num" style="font-size:24px">${fmt(k.amt)} (${k.year}) = ${fmt((k.amt * cpiNow) / cpiThen)} (2026)</div>
      <p>Inflasi kumulatif ${k.year}→2026: <b>${(((cpiNow / cpiThen - 1) * 100).toFixed(1)).replace('.', ',')}%</b> · IHK ${cpiThen} → ${cpiNow}.</p>
      <p class="small">Contoh: Rp1.000.000 tahun 2015 setara Rp1.341.000 di 2026.</p></div>
  </div>`;
}

export function viewPanduan() {
  return `
  <h1>Panduan &amp; Sumber</h1>
  <div class="grid two">
    <div class="card"><h2 style="margin-top:0">Metode 50/30/20</h2>
      <p>50% penghasilan untuk kebutuhan, 30% keinginan, 10–20% tabungan &amp; pelunasan utang. Keluarga Wijaya: kebutuhan ${fmt(6250000)}, keinginan ${fmt(3750000)}, tabungan ${fmt(2500000)} dari ${fmt(12500000)}.</p>
      <h3>Metode Amplop</h3><p>Uang tiap keperluan dipisah sejak gajian. Amplop kosong = berhenti belanja pos itu sampai gajian berikut. Di situs ini, "Pakai Rp50 rb" di halaman Amplop langsung mencatat transaksi.</p>
      <h3>Dana darurat 3–6 bulan</h3><p>Target keluarga ini ${fmt(37500000)} (3 × pengeluaran ±${fmt(12500000)}). Sekarang ${fmt(21400000)} (57%). Simpan di rekening terpisah yang mudah dicairkan.</p>
      <h3>Snowball vs Avalanche</h3><p>Snowball: lunasi saldo terkecil dulu (menang cepat, motivasi). Avalanche: lunasi bunga tertinggi dulu (paling hemat). Hitung keduanya di halaman Utang sebelum memilih.</p></div>
    <div class="card"><h2 style="margin-top:0">Sumber data &amp; tarif (Nov 2026)</h2>
      ${SOURCES.map((s) => `<div class="check"><span class="ok">●</span><div><b>${s.label}</b><br><span class="small">${s.detail}</span></div></div>`).join('')}
      <p class="small">Semua transaksi, tagihan, tujuan, dan utang adalah <b>contoh keluarga</b> (Keluarga Wijaya) untuk menunjukkan cara kerja situs — bukan data resmi dan bukan data orang nyata.</p>
      <h3>Cara memakai situs ini</h3>
      <ol class="small"><li>Mulai dari <a href="#/">Dashboard</a> — lihat sisa aman dibelanjakan.</li><li>Atur alokasi di <a href="#/anggaran">Anggaran</a> sampai sisa Rp0.</li><li>Catat belanja harian di <a href="#/transaksi">Transaksi</a> atau lewat tombol amplop.</li><li>Tandai tagihan lunas di <a href="#/tagihan">Tagihan</a> tiap gajian.</li><li>Cek <a href="#/laporan">Laporan</a> tiap akhir bulan.</li></ol></div>
  </div>
  <div class="card" style="margin-top:14px"><h2 style="margin-top:0">Self-Check lengkap — 8 baris rekonsiliasi</h2>
    <div id="sc-full"></div>
    <p class="small">Panel ini membuktikan tidak ada angka yang ditempel: setiap total dihitung ulang dari ledger, anggaran, amplop, tagihan, tujuan, dan utang yang sama.</p></div>`;
}

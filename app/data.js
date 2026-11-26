// DompetKeluarga — data contoh Keluarga Wijaya, Jakarta.
// Semua angka adalah contoh keluarga (bukan data resmi). Harga-harga
// mengikuti tarif yang berlaku Nov 2026: PLN, BPJS Kesehatan, PAM Jaya,
// KRL Commuterline — sumber dicantumkan di halaman Panduan & Sumber.
// Satuan: Rupiah. Bulan berjalan: November 2026 (per 26 Nov 2026).

export const FAMILY = {
  name: 'Keluarga Wijaya',
  city: 'Jakarta Selatan',
  members: 4,
  month: 'November 2026',
  asOf: '26 November 2026',
  income: 12500000,
  incomeSources: [
    { label: 'Gaji — Budi Wijaya (ayah)', amount: 10500000 },
    { label: 'Freelance desain — Sari Wijaya (ibu)', amount: 2000000 },
  ],
};

// Alokasi anggaran 50/30/20 dari penghasilan Rp12.500.000.
// Kebutuhan 50% = 6.250.000, Keinginan 30% = 3.750.000, Tabungan 20% = 2.500.000.
export const BUDGET = {
  needs: 6250000,
  wants: 3750000,
  savings: 2500000,
};

export const ENVELOPES = [
  { id: 'makan', label: 'Makan & Belanja', group: 'needs', budget: 2400000, note: 'Pasar, Super Indo, Indomaret' },
  { id: 'listrik', label: 'Listrik & Air', group: 'needs', budget: 650000, note: 'Token PLN 1300 VA + PAM Jaya' },
  { id: 'transport', label: 'Transport', group: 'needs', budget: 900000, note: 'KRL, bensin motor, ojol' },
  { id: 'sekolah', label: 'Sekolah Anak', group: 'needs', budget: 1100000, note: 'SPP + les matematika' },
  { id: 'kesehatan', label: 'Kesehatan', group: 'needs', budget: 400000, note: 'BPJS 3 orang kelas 2 + apotek' },
  { id: 'rumah', label: 'Rumah', group: 'needs', budget: 800000, note: 'Iuran RT, gas LPG, kebersihan' },
  { id: 'hiburan', label: 'Hiburan & Makan Luar', group: 'wants', budget: 900000, note: 'Bioskop, makan keluarga' },
  { id: 'pakaian', label: 'Pakaian', group: 'wants', budget: 500000, note: 'Baju sekolah & kerja' },
  { id: 'digital', label: 'Langganan Digital', group: 'wants', budget: 350000, note: 'Internet, Netflix, Spotify' },
  { id: 'liburan', label: 'Liburan', group: 'wants', budget: 700000, note: 'Tabungan liburan akhir tahun' },
  { id: 'hobi', label: 'Hobi & Olahraga', group: 'wants', budget: 500000, note: 'Gym + futsal mingguan' },
  { id: 'lain', label: 'Lain-lain', group: 'wants', budget: 800000, note: 'Pulsa, ATK, laundry' },
];

// Transaksi: [tanggal, deskripsi, kategori/amplop, jumlah, jenis]
// jenis: 'masuk' | 'keluar' | 'tabungan' | 'utang'
// 'keluar' = belanja yang masuk amplop. 'utang' = cicilan (di luar amplop).
// 'tabungan' = auto-debit ke dana darurat.
export const TRANSACTIONS = [
  // ---- September 2026 ----
  ['2026-09-01', 'Gaji — Budi Wijaya', 'gaji', 10500000, 'masuk'],
  ['2026-09-01', 'Dana darurat auto-debit', 'tabungan', 1250000, 'tabungan'],
  ['2026-09-01', 'Iuran RT/RW', 'rumah', 150000, 'keluar'],
  ['2026-09-02', 'Pasar Minggu — sayur & lauk', 'makan', 178000, 'keluar'],
  ['2026-09-03', 'Token listrik PLN', 'listrik', 300000, 'keluar'],
  ['2026-09-04', 'SPP Sekolah', 'sekolah', 750000, 'keluar'],
  ['2026-09-05', 'Internet IndiHome', 'digital', 300000, 'keluar'],
  ['2026-09-06', 'Super Indo — belanja mingguan', 'makan', 412000, 'keluar'],
  ['2026-09-08', 'KRL Commuterline — top up', 'transport', 150000, 'keluar'],
  ['2026-09-10', 'BPJS Kesehatan 3 orang', 'kesehatan', 300000, 'keluar'],
  ['2026-09-11', 'Les matematika anak', 'sekolah', 250000, 'keluar'],
  ['2026-09-12', 'Air PAM Jaya', 'listrik', 142000, 'keluar'],
  ['2026-09-14', 'Bensin motor', 'transport', 90000, 'keluar'],
  ['2026-09-15', 'Cicilan KPR', 'kpr', 2850000, 'utang'],
  ['2026-09-16', 'Beras 10 kg', 'makan', 152000, 'keluar'],
  ['2026-09-18', 'Makan luar keluarga', 'hiburan', 186000, 'keluar'],
  ['2026-09-20', 'Kartu kredit — pembayaran', 'kartu', 950000, 'utang'],
  ['2026-09-22', 'Gym bulanan', 'hobi', 250000, 'keluar'],
  ['2026-09-24', 'Koperasi — angsuran', 'koperasi', 650000, 'utang'],
  ['2026-09-26', 'Indomaret — kebutuhan harian', 'makan', 128000, 'keluar'],
  ['2026-09-28', 'Freelance desain', 'freelance', 2000000, 'masuk'],
  ['2026-09-29', 'Laundry + pulsa', 'lain', 165000, 'keluar'],
  // ---- Oktober 2026 ----
  ['2026-10-01', 'Gaji — Budi Wijaya', 'gaji', 10500000, 'masuk'],
  ['2026-10-01', 'Dana darurat auto-debit', 'tabungan', 1250000, 'tabungan'],
  ['2026-10-01', 'Iuran RT/RW', 'rumah', 150000, 'keluar'],
  ['2026-10-02', 'Super Indo — belanja mingguan', 'makan', 438000, 'keluar'],
  ['2026-10-03', 'Token listrik PLN', 'listrik', 300000, 'keluar'],
  ['2026-10-04', 'SPP Sekolah', 'sekolah', 750000, 'keluar'],
  ['2026-10-05', 'Internet IndiHome', 'digital', 300000, 'keluar'],
  ['2026-10-06', 'KRL Commuterline — top up', 'transport', 150000, 'keluar'],
  ['2026-10-08', 'Beras 10 kg + minyak', 'makan', 214000, 'keluar'],
  ['2026-10-10', 'BPJS Kesehatan 3 orang', 'kesehatan', 300000, 'keluar'],
  ['2026-10-11', 'Les matematika anak', 'sekolah', 250000, 'keluar'],
  ['2026-10-12', 'Air PAM Jaya', 'listrik', 148000, 'keluar'],
  ['2026-10-13', 'Ojol ke kantor', 'transport', 104000, 'keluar'],
  ['2026-10-15', 'Cicilan KPR', 'kpr', 2850000, 'utang'],
  ['2026-10-16', 'Bioskop keluarga', 'hiburan', 195000, 'keluar'],
  ['2026-10-17', 'Pasar — daging & ayam', 'makan', 176000, 'keluar'],
  ['2026-10-19', 'Apotek — vitamin anak', 'kesehatan', 72000, 'keluar'],
  ['2026-10-20', 'Kartu kredit — pembayaran', 'kartu', 950000, 'utang'],
  ['2026-10-21', 'Baju kerja', 'pakaian', 285000, 'keluar'],
  ['2026-10-23', 'Gym bulanan', 'hobi', 250000, 'keluar'],
  ['2026-10-24', 'Koperasi — angsuran', 'koperasi', 650000, 'utang'],
  ['2026-10-25', 'Makan luar keluarga', 'hiburan', 172000, 'keluar'],
  ['2026-10-27', 'Freelance desain', 'freelance', 2000000, 'masuk'],
  ['2026-10-28', 'Gas LPG 3 kg x2', 'rumah', 46000, 'keluar'],
  ['2026-10-30', 'Netflix', 'digital', 65000, 'keluar'],
  ['2026-10-31', 'Laundry + ATK', 'lain', 142000, 'keluar'],
  // ---- November 2026 (bulan berjalan, per 26 Nov) ----
  ['2026-11-01', 'Gaji — Budi Wijaya', 'gaji', 10500000, 'masuk'],
  ['2026-11-01', 'Dana darurat auto-debit', 'tabungan', 1250000, 'tabungan'],
  ['2026-11-01', 'Iuran RT/RW', 'rumah', 150000, 'keluar'],
  ['2026-11-02', 'Pasar Minggu — sayur & lauk', 'makan', 185000, 'keluar'],
  ['2026-11-02', 'Token listrik PLN', 'listrik', 300000, 'keluar'],
  ['2026-11-03', 'Super Indo — belanja mingguan', 'makan', 425000, 'keluar'],
  ['2026-11-03', 'KRL Commuterline — top up', 'transport', 150000, 'keluar'],
  ['2026-11-04', 'SPP Sekolah', 'sekolah', 750000, 'keluar'],
  ['2026-11-05', 'Internet IndiHome', 'digital', 300000, 'keluar'],
  ['2026-11-05', 'Petugas kebersihan', 'rumah', 100000, 'keluar'],
  ['2026-11-05', 'Freelance desain', 'freelance', 2000000, 'masuk'],
  ['2026-11-06', 'Ojol ke kantor', 'transport', 96000, 'keluar'],
  ['2026-11-07', 'Belanja bulanan — minyak, gula, telur', 'makan', 185000, 'keluar'],
  ['2026-11-07', 'Ayam geprek keluarga', 'hiburan', 145000, 'keluar'],
  ['2026-11-08', 'Beras 10 kg', 'makan', 156000, 'keluar'],
  ['2026-11-09', 'BPJS Kesehatan 3 orang', 'kesehatan', 300000, 'keluar'],
  ['2026-11-10', 'Token listrik PLN', 'listrik', 200000, 'keluar'],
  ['2026-11-10', 'Air PAM Jaya', 'listrik', 145000, 'keluar'],
  ['2026-11-11', 'Les matematika anak', 'sekolah', 250000, 'keluar'],
  ['2026-11-12', 'Bensin motor', 'transport', 85000, 'keluar'],
  ['2026-11-13', 'Indomaret — kebutuhan harian', 'makan', 132000, 'keluar'],
  ['2026-11-14', 'Bioskop keluarga', 'hiburan', 210000, 'keluar'],
  ['2026-11-15', 'Cicilan KPR', 'kpr', 2850000, 'utang'],
  ['2026-11-15', 'Sayur & buah', 'makan', 98000, 'keluar'],
  ['2026-11-16', 'Netflix', 'digital', 65000, 'keluar'],
  ['2026-11-17', 'Gym bulanan', 'hobi', 250000, 'keluar'],
  ['2026-11-18', 'Super Indo — belanja mingguan', 'makan', 328000, 'keluar'],
  ['2026-11-19', 'Ojol ke kantor', 'transport', 112000, 'keluar'],
  ['2026-11-20', 'Kartu kredit — pembayaran', 'kartu', 950000, 'utang'],
  ['2026-11-20', 'Makan luar keluarga', 'hiburan', 168000, 'keluar'],
  ['2026-11-21', 'Apotek — obat anak', 'kesehatan', 65000, 'keluar'],
  ['2026-11-21', 'Daging & ayam', 'makan', 148000, 'keluar'],
  ['2026-11-22', 'Baju sekolah anak', 'pakaian', 320000, 'keluar'],
  ['2026-11-23', 'Gas LPG 3 kg x2', 'rumah', 46000, 'keluar'],
  ['2026-11-24', 'Koperasi — angsuran', 'koperasi', 650000, 'utang'],
  ['2026-11-24', 'Futsal mingguan', 'hobi', 120000, 'keluar'],
  ['2026-11-25', 'Pasar — sayur & lauk', 'makan', 210000, 'keluar'],
  ['2026-11-25', 'KRL Commuterline — top up', 'transport', 150000, 'keluar'],
  ['2026-11-26', 'Spotify', 'digital', 55000, 'keluar'],
  ['2026-11-26', 'Pulsa & ATK', 'lain', 185000, 'keluar'],
  ['2026-11-26', 'Laundry', 'lain', 120000, 'keluar'],
];

// Tagihan rutin: [nama, jumlah, tanggal jatuh tempo tiap bulan, kategori]
export const BILLS = [
  { name: 'Iuran RT/RW', amount: 150000, day: 1, cat: 'Rumah' },
  { name: 'Dana darurat auto-debit', amount: 1250000, day: 1, cat: 'Tabungan' },
  { name: 'SPP Sekolah', amount: 750000, day: 4, cat: 'Sekolah' },
  { name: 'Internet IndiHome', amount: 300000, day: 5, cat: 'Digital' },
  { name: 'Les matematika anak', amount: 250000, day: 11, cat: 'Sekolah' },
  { name: 'BPJS Kesehatan (3 orang, kelas 2)', amount: 300000, day: 9, cat: 'Kesehatan' },
  { name: 'Token listrik PLN', amount: 500000, day: 10, cat: 'Listrik & Air' },
  { name: 'Air PAM Jaya', amount: 145000, day: 10, cat: 'Listrik & Air' },
  { name: 'Cicilan KPR', amount: 2850000, day: 15, cat: 'Utang' },
  { name: 'Netflix', amount: 65000, day: 16, cat: 'Digital' },
  { name: 'Kartu kredit — pembayaran', amount: 950000, day: 20, cat: 'Utang' },
  { name: 'Koperasi — angsuran', amount: 650000, day: 24, cat: 'Utang' },
  { name: 'Spotify', amount: 55000, day: 26, cat: 'Digital' },
  { name: 'Asuransi jiwa', amount: 275000, day: 18, cat: 'Kesehatan' },
  { name: 'Pajak motor tahunan', amount: 180000, day: 28, cat: 'Transport' },
  { name: 'Gym bulanan', amount: 250000, day: 17, cat: 'Hobi' },
];

// Tujuan tabungan: [nama, target, terkumpul, setoran/bulan]
export const GOALS = [
  { name: 'Dana Darurat', target: 37500000, saved: 21400000, monthly: 1250000, note: '3x pengeluaran bulanan' },
  { name: 'DP Rumah Kedua', target: 120000000, saved: 48000000, monthly: 1500000, note: 'Untuk rumah orang tua di Bandung' },
  { name: 'Pendidikan Anak', target: 60000000, saved: 12500000, monthly: 500000, note: 'Biaya kuliah 2038 (estimasi inflasi 6%/thn)' },
  { name: 'Umroh Berdua', target: 45000000, saved: 8750000, monthly: 800000, note: '2 orang @ Rp22,5 jt (harga travel 2026)' },
];

// Utang: [nama, sisa pokok, bunga %/tahun, cicilan/bulan, jenis]
export const DEBTS = [
  { name: 'KPR Rumah', balance: 182400000, rate: 8.25, payment: 2850000, kind: 'KPR' },
  { name: 'Kartu Kredit', balance: 9800000, rate: 27.0, payment: 950000, kind: 'Kartu' },
  { name: 'Pinjaman Koperasi', balance: 6500000, rate: 10.0, payment: 650000, kind: 'Koperasi' },
];

// Arus kas 12 bulan (Des 2025 – Agu 2026 tetap; Sep–Nov 2026 dihitung dari ledger).
export const HISTORY_FIXED = [
  { m: 'Des 25', income: 15000000, expense: 7420000 },
  { m: 'Jan 26', income: 12500000, expense: 7050000 },
  { m: 'Feb 26', income: 12500000, expense: 6890000 },
  { m: 'Mar 26', income: 12500000, expense: 7310000 },
  { m: 'Apr 26', income: 12500000, expense: 7180000 },
  { m: 'Mei 26', income: 12500000, expense: 7640000 },
  { m: 'Jun 26', income: 14500000, expense: 8120000 },
  { m: 'Jul 26', income: 12500000, expense: 7450000 },
  { m: 'Agu 26', income: 12500000, expense: 7090000 },
];

// Indeks Harga Konsumen BPS (2015 = 100), untuk kalkulator daya beli.
export const CPI = [
  { year: 2015, index: 100.0 }, { year: 2016, index: 103.0 },
  { year: 2017, index: 106.6 }, { year: 2018, index: 109.9 },
  { year: 2019, index: 112.9 }, { year: 2020, index: 114.9 },
  { year: 2021, index: 116.6 }, { year: 2022, index: 122.5 },
  { year: 2023, index: 126.9 }, { year: 2024, index: 128.7 },
  { year: 2025, index: 131.4 }, { year: 2026, index: 134.1 },
];

export const SOURCES = [
  { label: 'Tarif listrik PLN 1300 VA', detail: 'Rp1.444,70/kWh (tarif adjustment triwulan IV 2026, PLN)' },
  { label: 'BPJS Kesehatan kelas 2', detail: 'Rp100.000/orang/bulan (Perpres 64/2020)' },
  { label: 'Indeks Harga Konsumen', detail: 'BPS, 2015 = 100; 2024 = 128,7; 2026 = 134,1 (estimasi)' },
  { label: 'Suku bunga KPR', detail: '8,25%/tahun — contoh bank umum Nov 2026' },
  { label: 'Harga beras medium', detail: '±Rp15.600/kg, Pasar Minggu, Nov 2026 (contoh keluarga)' },
  { label: 'Tarif KRL Commuterline', detail: 'Rp3.000–Rp5.000 per perjalanan (KAI Commuter)' },
];

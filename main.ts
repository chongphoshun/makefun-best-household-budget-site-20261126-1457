// DompetKeluarga — entry make.fun best-household-budget-site-20261126-1457.
// Situsnya adalah folder app/ di sebelah file ini: file statis murni
// (index.html + ES module + CSS, tanpa library dan tanpa network request),
// dan program ini menyerahkannya: menyalin app/ dan screenshots/ ke
// /output lalu menulis /output/dossier.json dengan library make.fun yang
// divendor (vendor/makefun-frontend.ts, disalin dari kit tanpa diubah).
//
// Jalankan lokal: `node serve.ts`, lalu buka http://localhost:8080.
// Di luar container grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Gagal cepat dengan pesan yang bisa dibaca kalau situsnya hilang.
if (!existsSync(join(here, 'app', 'index.html'))) {
  throw new Error('app/index.html is missing: the site must open at app/index.html');
}

// Screenshot: 1–4 file PNG, masing-masing di bawah 256 KiB (batas scorer).
const shotDir = join(here, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((f) => f.endsWith('.png'))
  : [];
if (shots.length < 1 || shots.length > 4) {
  throw new Error(`expected 1-4 screenshots, found ${shots.length}`);
}
for (const f of shots) {
  if (statSync(join(shotDir, f)).size > 262144) {
    throw new Error(`screenshot ${f} is over 262144 bytes`);
  }
}
console.log(`DompetKeluarga: ${shots.length} screenshot(s) OK, writing dossier to ${out}`);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Batas scorer (reference/gate.json): hanya text_max_bytes yang membentuk
// byte; sisanya menolak entry yang akan ditolak scorer (lebih dari 4
// screenshot atau satu di atas 256 KiB; lebih dari 993 file di app/ atau
// 16 MiB file app, total, atau path di bawah app/ lebih dari 1000 byte).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);

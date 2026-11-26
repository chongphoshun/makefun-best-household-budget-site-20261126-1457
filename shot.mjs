// DompetKeluarga — screenshot + uji kontrol via CDP (Chrome 127.0.0.1:9222).
// Membaca shots.json di folder ini, memotret tiap halaman, lalu menguji
// kontrol utama lewat Runtime.evaluate dan mencetak hasilnya.
// Pakai: node shot.mjs  (pastikan `node serve.ts --port 8081` jalan)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const BASE = 'http://127.0.0.1:8081';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  let page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:8081'));
  if (!page) page = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  return { send, ws };
}

async function evalJs(send, expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return { error: r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description || '') };
  return r.result?.result?.value;
}

async function main() {
  const { send, ws } = await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  // Bersihkan state uji dari run sebelumnya, lalu verifikasi kosong.
  await send('Page.navigate', { url: BASE + '/' });
  await sleep(1000);
  await evalJs(send, `localStorage.clear()`);
  const lsLen = await evalJs(send, `localStorage.length`);
  console.log('localStorage after clear:', lsLen);
  await send('Page.reload', { ignoreCache: true });
  await sleep(1000);

  for (const s of shots) {
    const vp = s.viewport;
    await send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.width < 500 });
    await send('Page.navigate', { url: BASE + '/' + s.path.replace('#', '#') });
    await sleep(1500);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.result.data, 'base64');
    writeFileSync(join(here, 'screenshots', s.file), buf);
    console.log(s.file, buf.length, 'bytes', buf.length < 262144 ? 'OK' : 'OVER-CAP');
  }

  // ---- Uji kontrol (di halaman dashboard, viewport desktop) ----
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: BASE + '/#/' });
  await sleep(1200);
  const tests = {};
  tests.pageTitle = await evalJs(send, `document.title`);
  tests.kpiCount = await evalJs(send, `document.querySelectorAll('.kpi').length`);
  tests.kpi1 = await evalJs(send, `document.querySelector('.kpi .val')?.textContent`);
  tests.canvasDrawn = await evalJs(send, `(()=>{const c=document.getElementById('ch-flow'); if(!c) return 'no-canvas'; const x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=400){ if(d[i]>0) n++; } return n>50 ? 'drawn('+n+')' : 'blank';})()`);
  // Tambah transaksi Rp100.000 ke amplop Makan → KPI sisa aman harus turun 100rb
  tests.before = await evalJs(send, `document.querySelectorAll('.kpi .val')[0].textContent`);
  await evalJs(send, `DK.envSpend('makan', 100000)`);
  await sleep(400);
  tests.afterSpend = await evalJs(send, `document.querySelectorAll('.kpi .val')[0].textContent`);
  // Anggaran: geser kebutuhan 50→55 → tabungan harus jadi 15%
  await send('Page.navigate', { url: BASE + '/#/anggaran' });
  await sleep(900);
  await evalJs(send, `DK.setAlloc('needs', 55)`);
  await sleep(400);
  tests.allocSavings = await evalJs(send, `document.getElementById('pctS')?.textContent`);
  await evalJs(send, `DK.setAlloc('needs', 50)`);
  // Kalkulator daya beli: Rp1.000.000 (2015) → 2026
  await send('Page.navigate', { url: BASE + '/#/kalkulator' });
  await sleep(900);
  tests.calc2015 = await evalJs(send, `[...document.querySelectorAll('.card .num')].map(e=>e.textContent).find(t=>t.includes('2015'))`);
  // Toggle gelap
  await evalJs(send, `document.getElementById('themeBtn').click()`);
  await sleep(300);
  tests.theme = await evalJs(send, `document.documentElement.dataset.theme`);
  await evalJs(send, `document.getElementById('themeBtn').click()`);
  // Ledger: cari 'listrik' → baris berkurang; sort jumlah
  await send('Page.navigate', { url: BASE + '/#/transaksi' });
  await sleep(900);
  tests.rowsAll = await evalJs(send, `document.querySelectorAll('tbody tr').length`);
  await evalJs(send, `DK.setFilter('q','listrik')`);
  await sleep(400);
  tests.rowsListrik = await evalJs(send, `document.querySelectorAll('tbody tr').length`);
  await evalJs(send, `DK.setFilter('q','')`);
  // Tagihan: tandai lunas Netflix
  await send('Page.navigate', { url: BASE + '/#/tagihan' });
  await sleep(900);
  tests.billBefore = await evalJs(send, `document.body.textContent.includes('Netflix — Rp65.000')`);
  await evalJs(send, `DK.toggleBill('Netflix')`);
  await sleep(300);
  tests.billPaid = await evalJs(send, `[...document.querySelectorAll('.check')].some(e=>e.textContent.includes('Netflix') && e.textContent.includes('Batalkan'))`);
  // Utang: ekstra 500rb → avalanche vs snowball terhitung
  await send('Page.navigate', { url: BASE + '/#/utang' });
  await sleep(900);
  tests.debtText = await evalJs(send, `document.body.textContent.match(/\\d+ bulan lunas/g)?.join(', ')`);
  // Reset localStorage supaya screenshot/grading mulai dari data awal
  await evalJs(send, `localStorage.clear()`);
  const lsEnd = await evalJs(send, `localStorage.length`);
  console.log('localStorage at end:', lsEnd);
  console.log(JSON.stringify(tests, null, 2));
  ws.close();
}

main().catch((e) => { console.error('SHOT-FAIL', e); process.exit(1); });

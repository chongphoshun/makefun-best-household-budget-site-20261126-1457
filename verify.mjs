// Verifikasi sekali jalan: semua canvas di tiap halaman terisi (tidak kosong)
// dan tidak ada error JS. Pakai: node verify.mjs
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function main() {
  const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  let page = list.find((t) => t.type === 'page' && t.url.includes('127.0.0.1:8081'));
  if (!page) page = await (await fetch('http://127.0.0.1:9222/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result?.result?.value ?? ('ERR:' + JSON.stringify(r.result?.exceptionDetails?.text));
  };
  await ev(`localStorage.clear()`);
  const routes = ['#/', '#/anggaran', '#/transaksi', '#/amplop', '#/tagihan', '#/tujuan', '#/utang', '#/laporan', '#/kalkulator', '#/panduan'];
  for (const r of routes) {
    await send('Page.navigate', { url: 'http://127.0.0.1:8081/' + r });
    await sleep(900);
    const res = await ev(`(()=>{const out={route:'${r}', canvases:{}}; document.querySelectorAll('canvas').forEach(c=>{const x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=997){ if(d[i]>0) n++; } out.canvases[c.id||'anon']= n>20?'drawn':'BLANK';}); out.errors = window.__errs||[]; out.h1 = document.querySelector('h1')?.textContent||'NO-H1'; return out;})()`);
    console.log(JSON.stringify(res));
  }
  await ev(`localStorage.clear()`);
  ws.close();
}
main().catch((e) => { console.error('VERIFY-FAIL', e); process.exit(1); });

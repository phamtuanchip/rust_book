// Mở các trang đã build bằng Chrome headless và tìm lỗi trình bày:
//  - chữ trong hình tràn khỏi khung, bị mép hộp cắt ngang, hoặc đè lên chữ khác;
//  - trang tràn ngang ở bề rộng điện thoại (390px).
// Dùng: BOOK_DIR=<sách> node engine/check-figures.js [tên trang...]      SHOT=<thư mục> để chụp ảnh từng hình.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');

const DIST = path.join(path.resolve(process.env.BOOK_DIR || path.join(__dirname, '..', '..')), 'dist');
const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean).find((p) => fs.existsSync(p));
const only = process.argv.slice(2);
const pages = fs.readdirSync(DIST).filter((f) => f.endsWith('.html') && (!only.length || only.some((o) => f.startsWith(o))));

const probe = `(() => { const out = [];
document.querySelectorAll('.stepped').forEach((f) => f.classList.remove('live'));
document.querySelectorAll('svg.fig').forEach((s) => {
  const id = s.closest('.figure').id + (s.closest('.step') ? ' bước ' + ([...s.closest('.steps').children].indexOf(s.closest('.step')) + 1) : '');
  const vb = s.viewBox.baseVal;
  const T = [...s.querySelectorAll('text')].filter((e) => !e.getAttribute('transform') && e.textContent.trim()).map((e) => ({ b: e.getBBox(), s: e.textContent, lb: e.classList.contains('lbt') }));
  const R = [...s.querySelectorAll('.s')].map((e) => ({ b: e.getBBox(), d: e.tagName === 'path' && /L.*L.*L/.test(e.getAttribute('d')) }));
  const ov = (a, b) => [Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)];
  T.forEach((t, i) => {
    const b = t.b;
    if (b.x < 0 || b.y < -2 || b.x + b.width > vb.width || b.y + b.height > vb.height + 2) out.push(id + ': ngoài khung: ' + t.s);
    for (const r of R) { const [x, y] = ov(b, r.b); if (y > b.height * 0.45 && x > 3 && x < b.width - 1) { out.push(id + ': mép hộp cắt chữ: ' + t.s + ' (' + Math.round(b.width) + 'px)'); break; } }
    for (const r of R) if (!r.d) { const [x, y] = ov(b, r.b); if (x >= b.width - 1 && y > 2 && y < b.height * 0.72) { out.push(id + ': chữ lòi mép trên/dưới: ' + t.s); break; } }
    T.slice(i + 1).forEach((u) => { const [x, y] = ov(b, u.b); if (x > 2 && y > 6) out.push(id + ': đè chữ: ' + t.s + ' / ' + u.s); });
  });
});
return out; })()`;

(async () => {
  if (!CHROME) throw new Error('Không tìm thấy Chrome/Edge. Đặt biến CHROME_PATH.');
  const port = 9391, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fig-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank']);
  let target;
  for (let i = 0; i < 60 && !target; i++) { await new Promise((r) => setTimeout(r, 200)); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* chờ Chrome */ } }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const wait = {};
  ws.onmessage = (e) => { const m = JSON.parse(e.data); wait[m.id]?.(m.result); };
  const cdp = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await cdp('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception)); return r.result.value; };
  await cdp('Page.enable');
  let bad = 0, figs = 0;
  for (const p of pages) {
    for (const [w, mobile] of [[1280, false], [390, true]]) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile });
      await cdp('Page.navigate', { url: 'file:///' + path.join(DIST, p).replace(/\\/g, '/') });
      await new Promise((r) => setTimeout(r, 250));
      await run('document.fonts.ready.then(() => 1)');
      if (mobile) {
        const o = await run('(()=>{const m=document.documentElement.scrollWidth-innerWidth;if(m<2)return null;const e=[...document.querySelectorAll("main *")].filter(x=>x.getBoundingClientRect().right>innerWidth+1&&!x.closest(".canvas,.step,.table-wrap,pre,.opener,svg"))[0];return m+"px "+(e?e.tagName+"."+e.className:"")})()');
        if (o) { bad++; console.log(`${p}: tràn ngang ở 390px: ${o}`); }
      } else {
        figs += await run('document.querySelectorAll("svg.fig").length');
        for (const l of await run(probe)) { bad++; console.log(`${p}: ${l}`); }
        if (process.env.SHOT) {
          fs.mkdirSync(process.env.SHOT, { recursive: true });
          for (const [name, x, y, width, height] of await run('[...document.querySelectorAll(".figure")].map(f=>{const r=f.getBoundingClientRect();return [f.id,r.x,r.y+scrollY,r.width,r.height]})')) {
            const s = await cdp('Page.captureScreenshot', { captureBeyondViewport: true, clip: { x, y, width, height, scale: 1 } });
            fs.writeFileSync(path.join(process.env.SHOT, name + '.png'), Buffer.from(s.data, 'base64'));
          }
        }
      }
    }
  }
  console.log(`${pages.length} trang, ${figs} hình, ${bad} lỗi trình bày`);
  ws.close(); proc.kill(); process.exit(bad ? 1 : 0);
})();

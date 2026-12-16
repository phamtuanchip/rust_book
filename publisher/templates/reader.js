'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Trình duyệt có thể chặn localStorage: khi đó sách vẫn đọc bình thường, chỉ không nhớ lựa chọn.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* bỏ qua */ } },
};
const root = document.documentElement, body = document.body;
// Mỗi quyển một tiền tố khóa (html data-store) vì mọi sách cùng tên miền github.io dùng chung localStorage.
const K = (k) => (root.dataset.store || 'rb') + '-' + k;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

// ---- mục lục ----
const menu = $('[data-act=menu]'), narrow = matchMedia('(max-width: 960px)'), isHome = body.classList.contains('p-home');
const syncMenu = () => menu.setAttribute('aria-expanded', String(narrow.matches ? body.classList.contains('nav-open') : !body.classList.contains('nav-closed')));
const closeMenu = () => { body.classList.remove('nav-open'); syncMenu(); };
if (isHome || store.get(K('nav')) === '0') body.classList.add('nav-closed');
menu.addEventListener('click', () => {
  if (narrow.matches) body.classList.toggle('nav-open');
  else { const closed = body.classList.toggle('nav-closed'); if (!isHome) store.set(K('nav'), closed ? '0' : null); }
  syncMenu();
});
narrow.addEventListener('change', closeMenu);
document.addEventListener('click', (e) => { if (body.classList.contains('nav-open') && !e.target.closest('.sidebar, [data-act=menu]')) closeMenu(); });
syncMenu();
const active = $('.sidebar a.active');
if (active) { const side = $('.sidebar'); side.scrollTop = active.offsetTop - side.clientHeight / 2; }

// ---- cỡ chữ và màu ----
const typeBtn = $('[data-act=type]'), panel = $('.type-panel');
const showType = (on) => { panel.hidden = !on; typeBtn.setAttribute('aria-expanded', String(on)); };
typeBtn.addEventListener('click', () => showType(panel.hidden));
document.addEventListener('click', (e) => { if (!panel.hidden && !e.target.closest('.type-panel, [data-act=type]')) showType(false); });
const themes = $$('[data-theme-set]');
const markTheme = () => themes.forEach((b) => b.setAttribute('aria-pressed', String(root.dataset.theme === b.dataset.themeSet)));
themes.forEach((b) => b.addEventListener('click', () => { root.dataset.theme = b.dataset.themeSet; store.set(K('theme'), b.dataset.themeSet); markTheme(); }));
markTheme();
$$('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
  const z = Math.min(1.4, Math.max(0.84, (Number(store.get(K('size'))) || 1) + 0.08 * b.dataset.zoom)).toFixed(2);
  root.style.setProperty('--zoom', z);
  store.set(K('size'), z);
}));

// ---- tiến độ, mục đang đọc, đọc tiếp ----
const page = location.pathname.split('/').pop();
const links = $$('.page-toc a'), heads = links.map((a) => document.getElementById(a.hash.slice(1)));
let ticking = false;
const onScroll = () => {
  ticking = false;
  const max = root.scrollHeight - innerHeight;
  $('.progress').style.setProperty('--p', (max > 0 ? Math.min(1, scrollY / max) : 1).toFixed(4));
  let cur = -1;
  heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 120) cur = i; });
  links.forEach((a, i) => a.classList.toggle('on', i === cur));
  if (!isHome && scrollY > 200) store.set(K('last'), JSON.stringify([page, Math.round(scrollY), $('.opener h1').textContent]));
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();
try {
  const last = JSON.parse(store.get(K('last'))), cont = $('[data-continue]');
  if (cont && last) { cont.href = `${last[0]}#doc-tiep`; cont.textContent = `Đọc tiếp: ${last[2]}`; }
  if (last?.[0] === page && location.hash === '#doc-tiep') addEventListener('load', () => scrollTo({ top: last[1], behavior: 'instant' }));
} catch { /* dữ liệu cũ hỏng: đọc từ đầu */ }

// ---- code: sao chép, gập đoạn dài ----
for (const fig of $$('.code')) {
  const code = $('code', fig);
  if (navigator.clipboard?.writeText) {
    const b = el('button', { type: 'button', className: 'copy', textContent: 'Sao chép' });
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code.textContent); b.textContent = 'Đã sao chép'; } catch { b.textContent = 'Chưa sao chép được'; }
      setTimeout(() => { b.textContent = 'Sao chép'; }, 1800);
    });
    $('figcaption', fig).append(b);
  }
  if (!fig.classList.contains('code-long')) continue;
  const b = el('button', { type: 'button', className: 'unfold' });
  const set = (folded) => {
    fig.classList.toggle('folded', folded);
    b.textContent = folded ? `Xem đủ ${fig.dataset.lines} dòng` : 'Thu gọn';
    b.setAttribute('aria-expanded', String(!folded));
  };
  b.addEventListener('click', () => { const folded = fig.classList.contains('folded'); set(!folded); if (!folded) fig.scrollIntoView({ block: 'start' }); });
  set(true);
  fig.append(b);
}

// ---- hình nhiều bước ----
for (const fig of $$('.figure.stepped')) {
  const steps = $$('.step', fig);
  let i = 0;
  const prev = el('button', { type: 'button', textContent: 'Bước trước' }), next = el('button', { type: 'button', textContent: 'Bước sau' }), pos = el('span');
  const show = (k) => {
    i = k;
    steps.forEach((s, j) => s.classList.toggle('on', j === i));
    prev.disabled = i === 0;
    next.disabled = i === steps.length - 1;
    pos.textContent = `${i + 1}/${steps.length}`;
  };
  prev.addEventListener('click', () => show(i - 1));
  next.addEventListener('click', () => show(i + 1));
  $('.steps', fig).setAttribute('aria-live', 'polite');
  fig.classList.add('live');
  $('.steps', fig).after(el('div', { className: 'step-ctl' }, prev, pos, next));
  show(0);
}

// ---- phóng to hình ----
const zoom = el('dialog', { className: 'zoom' });
zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });
body.append(zoom);
for (const c of $$('.figure .canvas')) {
  const go = () => {
    const x = el('button', { type: 'button', textContent: 'Đóng' });
    x.addEventListener('click', () => zoom.close());
    zoom.replaceChildren(x, $('svg', c).cloneNode(true));
    zoom.showModal();
  };
  c.classList.add('zoomable');
  c.tabIndex = 0;
  c.setAttribute('role', 'button');
  c.setAttribute('aria-label', `Phóng to hình: ${$('svg', c).getAttribute('aria-label')}`);
  c.addEventListener('click', go);
  c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
}

// ---- tìm kiếm (không cần gõ dấu) ----
const dlg = $('dialog.search'), input = $('input', dlg), list = $('.results', dlg);
const fold = (s) => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/\p{M}/gu, '');
const say = (t) => list.replaceChildren(el('li', {}, el('p', { textContent: t })));
let data = null;
async function openSearch() {
  dlg.showModal();
  input.focus();
  if (data) return;
  say('Đang tải nội dung sách…');
  try {
    data = await (await fetch('search.json')).json();
    data.f = data.s.map((s) => [fold(s[2]), fold(s[3])]);
    search();
  } catch { data = null; say('Không tải được chỉ mục tìm kiếm. Kiểm tra mạng rồi mở lại.'); }
}
function search() {
  if (!data) return;
  const q = fold(input.value.trim()), terms = q.split(/\s+/).filter(Boolean);
  if (!terms.length) { say('Gõ một từ, ví dụ: borrow checker, vong doi, rayon.'); return; }
  const hits = [];
  data.f.forEach(([h, t], i) => {
    if (!terms.every((w) => h.includes(w) || t.includes(w))) return;
    hits.push([(h.includes(q) ? 60 : 0) + (t.includes(q) ? 20 : 0) + terms.filter((w) => h.includes(w)).length * 10 + Math.min(9, t.split(terms[0]).length), i]);
  });
  if (!hits.length) { say(`Không có mục nào chứa “${input.value.trim()}”. Thử từ ngắn hơn.`); return; }
  hits.sort((a, b) => b[0] - a[0]);
  list.replaceChildren(...hits.slice(0, 30).map(([, i]) => {
    const [c, id, h, text] = data.s[i], [href, title] = data.c[c], ft = data.f[i][1];
    let at = ft.indexOf(q);
    const exact = at >= 0 && ft.length === text.length;
    if (at < 0) at = Math.max(0, ft.indexOf(terms[0]));
    const from = Math.max(0, at - 60), end = exact ? at + q.length : at;
    const small = el('small', {}, (from ? '…' : '') + text.slice(from, at), el('mark', { textContent: text.slice(at, end) }), `${text.slice(end, at + 130)}…`);
    return el('li', {}, el('a', { href: href + (id ? `#${id}` : '') }, el('b', { textContent: h ? `${title}: ${h}` : title }), small));
  }));
}
$('[data-act=search]').addEventListener('click', openSearch);
input.addEventListener('input', search);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('a', list)?.click(); } });
list.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });

// ---- phím tắt: mũi tên trái/phải lật chương, / mở tìm kiếm ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!panel.hidden) { showType(false); typeBtn.focus(); }
    if (body.classList.contains('nav-open')) { closeMenu(); menu.focus(); }
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || $('dialog[open]') || e.target.closest?.('input, pre, .canvas, .table-wrap')) return;
  if (e.key === '/') { e.preventDefault(); openSearch(); }
  const a = e.key === 'ArrowLeft' ? $('.turn-prev') : e.key === 'ArrowRight' ? $('.turn-next') : null;
  if (a) location.href = a.href;
});

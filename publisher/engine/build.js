// my_books/publisher — dựng một quyển sách từ manuscript/**.md ra dist/ (HTML, GitHub Pages) và formats/<pdf> (Chrome headless).
// Mọi thông tin riêng của từng quyển (tên, repo, tên file PDF, tên các phần, màu...) nằm trong metadata.yaml của quyển đó.
// Dùng:  BOOK_DIR=<thư mục sách> node engine/build.js check | html | pdf | all | info
//        (trong repo sách, bản sao ở publisher/engine/ tự lấy thư mục sách là hai cấp trên.)
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const MarkdownIt = require('markdown-it');
const hljs = require('highlight.js');
const { Drawing, rosette } = require('./svg');

const ROOT = path.resolve(process.env.BOOK_DIR || path.join(__dirname, '..', '..'));
const TEMPLATES = path.join(__dirname, '..', 'templates');
const SRC = path.join(ROOT, 'manuscript');
const DIST = path.join(ROOT, 'dist');
const FORMATS = path.join(ROOT, 'formats');
const meta = readMeta(path.join(ROOT, 'metadata.yaml'));
const REPO = meta.repo || 'https://github.com/phamtuanchip/' + path.basename(ROOT);
const PDF_NAME = meta.pdf || path.basename(ROOT) + '.pdf';
const STORE = meta.store || path.basename(ROOT).replace(/[^a-z0-9]/gi, '').slice(0, 6);
const MARK = meta.mark || meta.title.normalize('NFD').replace(/\p{M}/gu, '').replace(/^.*?([A-Z]).*$/, '$1');
const ACCENT = meta.accent || '#8c1526';
// Đường dẫn của {{bin:chapter-NN/ten}}: Rust là code/chapter-NN/src/bin/ten.rs, C là code/chapter-NN/ten.c...
const BIN = meta.bin || 'code/{ch}/src/bin/{name}.rs';
// CSS riêng của quyển (màu chủ đạo...): <sách>/templates/book.extra.css, cộng thêm accent trong metadata.yaml.
const EXTRA_CSS = (meta.accent ? `:root{--son:${meta.accent};--nhan:${meta.accent};${meta.accent_dark ? `--son-dam:${meta.accent_dark};` : ''}}\n:root[data-theme=dark]{--son:${meta.accent_dark || meta.accent};${meta.accent_light ? `--nhan:${meta.accent_light};` : ''}}\n` : '') +
  (fs.existsSync(path.join(ROOT, 'templates', 'book.extra.css')) ? fs.readFileSync(path.join(ROOT, 'templates', 'book.extra.css'), 'utf8') : '');
const BOOK_TITLE = `${meta.title} — ${meta.subtitle}`;

const LANG_NAME = { rust: 'Rust', toml: 'TOML', bash: 'Dòng lệnh', sh: 'Dòng lệnh', powershell: 'PowerShell', text: '', c: 'C', cpp: 'C++', java: 'Java', go: 'Go', python: 'Python', wgsl: 'WGSL', js: 'JavaScript', javascript: 'JavaScript', cu: 'CUDA C++', html: 'HTML', json: 'JSON', yaml: 'YAML', asm: 'Hợp ngữ', markdown: 'Markdown' };
const md = new MarkdownIt({ html: true, linkify: true });
// Thông báo của trình biên dịch: kiểu Rust (error[E0382]: ...) hoặc kiểu GCC/Clang (file.c:3:5: error: ...).
const COMPILER_MSG = /^(?:(error|warning)(\[E\d+\])?:|\S+:\d+:\d+: (?:fatal error|error|warning):)/m;
function highlightCode(str, lang) {
  const l = ({ toml: 'ini', wgsl: 'rust', cu: 'cpp', sh: 'bash', asm: 'x86asm' })[lang] || lang;
  return l && l !== 'text' && hljs.getLanguage(l) ? hljs.highlight(str, { language: l }).value : md.utils.escapeHtml(str);
}
// Một khối code có ba dạng: mã nguồn (kèm đường dẫn file), kết quả chạy, và thông báo của trình biên dịch.
md.renderer.rules.fence = (tokens, i) => {
  const info = tokens[i].info.trim().split(/\s+/), lang = info[0] || 'text';
  const file = (info.find((x) => x.startsWith('file=')) || '').slice(5), str = tokens[i].content.replace(/\n$/, '');
  const compiler = lang === 'text' && COMPILER_MSG.test(str);
  const out = info.includes('out');
  let label = '', cls = 'code';
  if (file) label = `<a href="${REPO}/blob/main/${file}">${file}</a>`;
  else if (out) { label = 'Kết quả chạy'; cls += ' code-out'; }
  else if (compiler) { label = 'Trình biên dịch trả lời'; cls += ' code-err'; }
  else label = LANG_NAME[lang] ?? lang;
  let body = highlightCode(str, lang);
  if (compiler) body = body.replace(/^((?:\S+:\d+:\d+: )?(?:fatal error|error|warning)(?:\[E\d+\])?:.*)$/gm, '<b class="e1">$1</b>').replace(/^(\s*\|?.*?)([\^]+|-{3,})(.*)$/gm, '$1<b class="e2">$2</b>$3').replace(/^(\s*= ?)?(help|note):/gm, '$1<b class="e3">$2</b>:');
  const lines = str.split('\n').length;
  return `<figure class="${cls}${lines > 46 ? ' code-long' : ''}" data-lines="${lines}"><figcaption>${label ? `<span>${label}</span>` : '<span></span>'}</figcaption><pre tabindex="0"><code>${body}</code></pre></figure>\n`;
};
// "chương 15" trong thân bài tự thành liên kết tới chương đó.
const HREF = {};
md.renderer.rules.text = (tokens, i, o, env) => {
  const out = md.utils.escapeHtml(tokens[i].content);
  let link = 0;
  for (let j = 0; j < i; j++) link += tokens[j].type === 'link_open' ? 1 : tokens[j].type === 'link_close' ? -1 : 0;
  if (link || !env?.self) return out;
  return out.replace(/([Cc]hương) (\d{1,2})(?!\d|[.,]\d)/g, (m, w, n) => (HREF[n] && Number(n) !== env.self ? `<a class="xref" href="${HREF[n]}">${w} ${n}</a>` : m));
};
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';

// ---------- doc nguon ----------
function readMeta(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([\w-]+):\s*(.+)$/);
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, '');
  }
  return out;
}

function parseFrontMatter(text) {
  text = text.replace(/^﻿/, '');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const fm = {};
  if (!m) return { fm, body: text };
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].replace(/^"|"$/g, '');
  }
  return { fm, body: text.slice(m[0].length) };
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

function loadChapters() {
  return walk(SRC)
    .filter((f) => f.endsWith('.md'))
    .sort((a, b) => path.relative(SRC, a).localeCompare(path.relative(SRC, b)))
    .map((file) => {
      const { fm, body } = parseFrontMatter(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
      const rel = path.relative(SRC, file).replace(/\\/g, '/');
      // Trang mở đầu mỗi phần đều tên 00-mo-dau.md -> thêm tên thư mục phần để không trùng.
      const base = path.basename(file, '.md');
      const slug = fm.intro === 'true' ? `${rel.split('/')[0]}-${base}` : base;
      const heading = (body.match(/^#\s+(.+)$/m) || [])[1] || slug;
      return {
        file, rel, slug, fm, body,
        part: rel.split('/')[0],
        front: rel.startsWith('00-front-matter/') || fm.intro === 'true',
        intro: fm.intro === 'true',
        num: fm.chapter ? Number(fm.chapter) : null,
        title: fm.title || heading,
        href: `${slug}.html`,
      };
    });
}

// Tên phần lấy từ metadata.yaml:  part_<tên thư mục>: "Phần 1 — Nền tảng"
const PART_NAMES = { '00-front-matter': 'Mở đầu' };
for (const [k, v] of Object.entries(meta)) if (k.startsWith('part_')) PART_NAMES[k.slice(5)] = v;
const VERSION = process.env.BOOK_VERSION || meta.version || 'dev';
const RELEASE_TAG = process.env.BOOK_RELEASE_TAG;
const PDF_URL = RELEASE_TAG
  ? `${REPO}/releases/download/${encodeURIComponent(RELEASE_TAG)}/${PDF_NAME}`
  : `${REPO}/releases/latest/download/${PDF_NAME}`;

// Chen ma nguon that tu code/ vao sach:
//   {{bin:chapter-04/ownership}}  -> code/chapter-04/src/bin/ownership.rs
//   {{code:chapter-29/src/shader.wgsl}} -> file bat ky trong code/
//   {{out:chapter-04/ownership}}  -> code/chapter-04/out/ownership.txt (output that, sinh boi engine/verify-<lang>.js)
const EXT_LANG = { rs: 'rust', toml: 'toml', wgsl: 'wgsl', c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp', cu: 'cpp', sh: 'bash', md: 'markdown', mk: 'makefile', py: 'python', java: 'java', go: 'go', js: 'js', ts: 'typescript', cs: 'csharp', kt: 'kotlin', json: 'json', yaml: 'yaml', yml: 'yaml', txt: 'text' };
function codePath(kind, p) {
  if (kind === 'bin') { const [ch, name] = p.split('/'); return path.join(ROOT, BIN.replace('{ch}', ch).replace('{name}', name)); }
  if (kind === 'out') { const [ch, name] = p.split('/'); return path.join(ROOT, 'code', ch, 'out', name + '.txt'); }
  return path.join(ROOT, 'code', p);
}
function inlineCode(src) {
  return src
    .replace(/\{\{(code|bin):([^}]+)\}\}/g, (_, kind, p) => {
      const f = codePath(kind, p);
      if (!fs.existsSync(f)) throw new Error(`Thieu file code: ${path.relative(ROOT, f)}`);
      const lang = /(^|\/)Makefile$/.test(f) ? 'makefile' : EXT_LANG[path.extname(f).slice(1)] || 'text';
      const rel = path.relative(ROOT, f).replace(/\\/g, '/');
      const ticks = /^\s*```/m.test(fs.readFileSync(f, 'utf8')) ? '````' : '```';
      return ticks + lang + ' file=' + rel + '\n' + fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n' + ticks;
    })
    .replace(/\{\{out:([^}]+)\}\}/g, (_, p) => {
      const f = codePath('out', p);
      if (!fs.existsSync(f)) return '> *Chạy ví dụ trên máy bạn để xem kết quả.*';
      return '```text out\n' + fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n```';
    });
}

// ---------- hình minh họa: figures/*.js, chèn bằng {{fig:ten-hinh}} ----------
const FIGURES = {};
for (const f of fs.existsSync(path.join(ROOT, 'figures')) ? fs.readdirSync(path.join(ROOT, 'figures')).filter((x) => x.endsWith('.js')).sort() : []) {
  for (const [id, fig] of Object.entries(require(path.join(ROOT, 'figures', f)))) {
    if (FIGURES[id]) throw new Error(`Trung ten hinh: ${id}`);
    FIGURES[id] = fig;
  }
}
const strip = (s) => s.replace(/[`*]/g, '');
function figureHtml(id, number) {
  const fig = FIGURES[id];
  if (!fig) throw new Error(`Thieu hinh: ${id}`);
  const name = number ? `Hình ${number}` : 'Hình';
  const draw = (fn, key, alt) => { const d = new Drawing(key); fn(d); return d.svg(strip(alt)); };
  const cap = `<figcaption><strong>${name}.</strong> ${md.renderInline(fig.cap)}</figcaption>`;
  if (fig.steps) {
    const steps = fig.steps.map((st, i) => `<li class="step"><p class="step-cap"><span class="step-no">Bước ${i + 1}</span> ${md.renderInline(st.cap)}</p>${draw(st.draw, `${id}-${i + 1}`, st.alt || st.cap)}</li>`).join('');
    return `<figure class="figure stepped" id="${id}"><ol class="steps">${steps}</ol>${cap}</figure>\n`;
  }
  return `<figure class="figure" id="${id}"><div class="canvas">${draw(fig.draw, id, fig.alt || fig.cap)}</div>${cap}</figure>\n`;
}

// Hộp ghi chú:  :::meo Tiêu đề ... :::   (loại: meo, nho, can-than, thuc-te, hoi)
const NOTE = { meo: 'Mẹo', nho: 'Ghi nhớ', 'can-than': 'Cẩn thận', 'thuc-te': 'Trong thực tế', hoi: 'Thử đoán trước' };
function notes(src) {
  let fence = null, open = null;
  return src.split('\n').map((line) => {
    const f = line.match(/^\s*(`{3,})/);
    if (f) { if (!fence) fence = f[1]; else if (f[1].length >= fence.length) fence = null; return line; }
    if (fence) return line;
    const m = line.match(/^:::([a-z-]+)\s*(.*)$/);
    if (m) {
      if (!NOTE[m[1]]) throw new Error(`Loai ghi chu la: ${m[1]}`);
      open = m[1];
      const title = md.renderInline(m[2] || NOTE[open]);
      return open === 'hoi' ? `<details class="note note-hoi"><summary>${title}</summary>\n` : `<aside class="note note-${open}"><p class="note-title">${title}</p>\n`;
    }
    if (/^:::\s*$/.test(line) && open) { const t = open === 'hoi' ? '</details>' : '</aside>'; open = null; return `\n${t}\n`; }
    return line;
  }).join('\n');
}

const slugify = (label) => label.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'muc';
const SECTION = [[/^Mục tiêu/, 'muc-tieu'], [/^Câu chuyện/, 'chuyen'], [/^Góc chuyên sâu/, 'sau'], [/^Lỗi thường gặp/, 'loi'], [/^Bài tập/, 'bai-tap'], [/^Lời giải/, 'loi-giai'], [/^Tóm tắt/, 'tom-tat']];

/** Dựng thân một chương: gom mỗi mục h2 thành <section>, đánh số hình, gắn id cho tiêu đề. */
function renderChapter(c) {
  let nfig = 0;
  const figs = [];
  if (!HREF[1]) for (const x of loadChapters()) if (x.num) HREF[x.num] = x.href;
  const prefix = c.num ? `${c.num}.` : '';
  let src = notes(inlineCode(c.body)).replace(/^\{\{fig:([\w-]+)\}\}\s*$/gm, (_, id) => {
    figs.push(figureHtml(id, c.num ? prefix + ++nfig : ''));
    return `<!--fig${figs.length - 1}-->`;
  }).replace(/\{\{hinh:([\w-]+)\}\}/g, (_, id) => `[[hinh:${id}]]`);
  const numbers = {};
  for (const m of figs.map((f) => f.match(/id="([^"]+)".*?<figcaption><strong>(Hình [\d.]*\d)\./s)).filter(Boolean)) numbers[m[1]] = m[2];
  const env = { self: c.num || -1 };
  const tokens = md.parse(src, env);
  const ids = new Set(), sections = [];
  tokens.forEach((t, i) => {
    if (t.type !== 'heading_open' || (t.tag !== 'h2' && t.tag !== 'h3')) return;
    const label = (tokens[i + 1].children || []).map((x) => (x.type === 'text' || x.type === 'code_inline' ? x.content : '')).join('');
    let id = slugify(label);
    for (let n = 2; ids.has(id); n++) id = `${slugify(label)}-${n}`;
    ids.add(id);
    t.attrSet('id', id);
    sections.push({ level: t.tag === 'h2' ? 2 : 3, id, label });
  });
  let html = md.renderer.render(tokens, md.options, env).replace(/^\s*<h1>[\s\S]*?<\/h1>\s*/, '');
  html = html.replace(/<h[2-4][^>]*>[\s\S]*?<\/h[2-4]>/g, (h) => h.replace(/<\/?a\b[^>]*>/g, ''));
  html = html.replace(/<!--fig(\d+)-->/g, (_, i) => figs[i])
    .replace(/\[\[hinh:([\w-]+)\]\]/g, (_, id) => { if (!numbers[id]) throw new Error(`${c.rel}: tham chieu hinh khong co trong chuong: ${id}`); return `<a href="#${id}">${numbers[id]}</a>`; });
  const parts = html.split(/(?=<h2 )/);
  html = parts.map((p) => {
    const m = p.match(/^<h2 [^>]*>([\s\S]*?)<\/h2>/);
    if (!m) return p;
    const kind = (SECTION.find(([re]) => re.test(m[1])) || [])[1];
    if (kind === 'loi-giai') return `<section class="sec sec-loi-giai"><details><summary>${m[0]}</summary>${p.slice(m[0].length)}</details></section>`;
    const lead = (p.slice(m[0].length).match(/^\s*<p>([\s\S]*?)<\/p>/) || ['', ''])[1].replace(/<[^>]+>/g, '');
    const cap = kind === 'chuyen' && lead.length > 170 && /^\p{L}/u.test(lead) ? ' dropcap' : '';
    return kind ? `<section class="sec sec-${kind}${cap}">${p}</section>` : p;
  }).join('');
  return { html, sections, figures: nfig };
}

// ---------- HTML ----------
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const minutes = (html) => Math.max(1, Math.round(words(html) / 210));
const shortTitle = (c) => (c.intro ? 'Mở phần' : c.title);

function sidebar(chapters, active) {
  let h = `<aside class="sidebar" id="muc-luc"><nav aria-label="Mục lục sách"><a class="side-title" href="index.html">${meta.title}</a>`;
  const groups = [];
  for (const c of chapters) { if (!groups.length || groups.at(-1)[0] !== c.part) groups.push([c.part, []]); groups.at(-1)[1].push(c); }
  for (const [part, list] of groups) {
    const here = list.some((c) => c.href === active);
    h += `<details class="side-part"${here || active === 'index.html' && part === '00-front-matter' ? ' open' : ''}><summary>${PART_NAMES[part] || part}</summary><ul>`;
    for (const c of list) h += `<li><a${c.href === active ? ' class="active" aria-current="page"' : ''} href="${c.href}">${c.num ? `<span class="n">${c.num}</span>` : '<span class="n"></span>'}<span>${inlineTitle(shortTitle(c))}</span></a></li>`;
    h += '</ul></details>';
  }
  return h + `<p class="side-links"><a href="${PDF_URL}">Tải bản PDF</a><a href="${REPO}/tree/main/code">Code mẫu trên GitHub</a></p></nav></aside>`;
}
const inlineTitle = (t) => md.renderInline(t);

function shell({ title, desc, cls, chapters, href, main }) {
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${strip(title)}</title><meta name="description" content="${md.utils.escapeHtml(strip(desc || meta.description))}"><meta name="theme-color" content="${ACCENT}"><link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='5' fill='${ACCENT.replace('#', '%23')}'/><path d='M6 0v32' stroke='${(meta.accent_dark || '#6d0f1d').replace('#', '%23')}' stroke-width='4'/><text x='18' y='23' font-family='sans-serif' font-size='19' font-weight='700' text-anchor='middle' fill='%23f3d68b'>${MARK}</text></svg>">
<link rel="stylesheet" href="fonts.css"><link rel="stylesheet" href="style.css">${EXTRA_CSS ? '<link rel="stylesheet" href="book.css">' : ''}<script>(function(r){var t,z;r.dataset.store='${STORE}';try{t=localStorage.getItem('${STORE}-theme');z=localStorage.getItem('${STORE}-size')}catch(e){}r.dataset.theme=t||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');if(z)r.style.setProperty('--zoom',z)})(document.documentElement)</script><script src="reader.js" defer></script></head>
<body class="${cls}"><a class="skip-link" href="#noi-dung">Đến nội dung</a>
<header class="bar"><button class="bar-btn" type="button" data-act="menu" aria-controls="muc-luc" aria-expanded="false">Mục lục</button><a class="bar-title" href="index.html">${meta.title}</a><span class="bar-space"></span><button class="bar-btn" type="button" data-act="search">Tìm kiếm</button><button class="bar-btn" type="button" data-act="type" aria-expanded="false" aria-controls="tuy-chon">Cỡ chữ và màu</button><div class="type-panel" id="tuy-chon" hidden><div class="seg" role="group" aria-label="Cỡ chữ"><button type="button" data-zoom="-1">Nhỏ hơn</button><button type="button" data-zoom="1">Lớn hơn</button></div><div class="seg" role="group" aria-label="Màu nền"><button type="button" data-theme-set="light">Sáng</button><button type="button" data-theme-set="sepia">Giấy</button><button type="button" data-theme-set="dark">Tối</button></div></div><div class="progress" aria-hidden="true"><i></i></div></header>
<div class="layout">${sidebar(chapters, href)}<main id="noi-dung" tabindex="-1">${main}</main></div>
<dialog class="search" aria-label="Tìm trong sách"><form method="dialog"><input type="search" placeholder="Tìm trong sách, không cần gõ dấu" aria-label="Từ khóa" autocomplete="off"><button type="submit">Đóng</button></form><ol class="results"></ol></dialog></body></html>
`;
}

function opener(c, mins) {
  const label = c.num ? `Chương ${c.num}` : c.intro ? (PART_NAMES[c.part] || '').split(' — ')[0] : '';
  const title = c.intro ? c.title.replace(/^Phần \d+\s*—\s*/, '') : c.title;
  const seed = c.num || (c.intro ? 40 + Number(c.part.match(/\d+/)[0]) : 33);
  return `<header class="opener${c.intro ? ' opener-part' : ''}">${rosette(seed)}<div class="opener-in">${label ? `<p class="opener-no">${label}</p>` : ''}<h1>${inlineTitle(title)}</h1>${c.fm.summary ? `<p class="opener-sum">${inlineTitle(c.fm.summary)}</p>` : ''}${mins ? `<p class="opener-meta">Đọc khoảng ${mins} phút${c.fm.code ? `, <a href="${REPO}/tree/main/${c.fm.code}">mở code của chương</a>` : ''}</p>` : ''}</div></header>`;
}

function buildHtml() {
  const chapters = loadChapters();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, 'fonts'), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATES, 'book.css'), path.join(DIST, 'style.css'));
  fs.copyFileSync(path.join(TEMPLATES, 'reader.js'), path.join(DIST, 'reader.js'));
  if (EXTRA_CSS) fs.writeFileSync(path.join(DIST, 'book.css'), EXTRA_CSS);
  const { css, files } = fontCss('fonts/');
  fs.writeFileSync(path.join(DIST, 'fonts.css'), css);
  for (const f of files) fs.copyFileSync(f, path.join(DIST, 'fonts', path.basename(f)));
  if (fs.existsSync(path.join(ROOT, 'assets'))) fs.cpSync(path.join(ROOT, 'assets'), path.join(DIST, 'assets'), { recursive: true });
  const index = [];
  let figures = 0;
  const done = chapters.map((c) => { const r = renderChapter(c); figures += r.figures; c.mins = minutes(r.html); return r; });
  chapters.forEach((c, i) => {
    const { html, sections } = done[i], prev = chapters[i - 1], next = chapters[i + 1];
    const toc = sections.filter((x) => x.level === 2).length > 1 ? `<nav class="page-toc" aria-label="Trong chương này"><p>Trong chương này</p><ul>${sections.filter((x) => x.level === 2 || /^\d+\./.test(x.label)).map((x) => `<li class="l${x.level}"><a href="#${x.id}">${md.utils.escapeHtml(x.label)}</a></li>`).join('')}</ul></nav>` : '';
    const nav = `<nav class="turn" aria-label="Chuyển chương">${prev ? `<a class="turn-prev" rel="prev" href="${prev.href}"><span>Chương trước</span><strong>${inlineTitle(prev.title)}</strong></a>` : '<span></span>'}${next ? `<a class="turn-next" rel="next" href="${next.href}"><span>${next.intro ? 'Sang phần mới' : 'Đọc tiếp'}</span><strong>${inlineTitle(next.title)}</strong></a>` : '<span></span>'}</nav>`;
    const main = `${opener(c, c.mins)}<div class="page"><article class="${c.intro ? 'prose intro' : 'prose'}">${html}</article>${toc}</div>${nav}`;
    fs.writeFileSync(path.join(DIST, c.href), shell({ title: `${c.title} — ${meta.title}`, desc: c.fm.summary, cls: 'p-chapter', chapters, href: c.href, main }), 'utf8');
    // chỉ mục tìm kiếm: cắt theo tiêu đề h2/h3
    const plain = html.replace(/<svg[\s\S]*?<\/svg>|<figure class="code[\s\S]*?<\/figure>/g, ' ');
    plain.split(/(?=<h[23] )/).forEach((seg) => {
      const h = seg.match(/^<h[23] id="([^"]+)"[^>]*>([\s\S]*?)<\/h[23]>/);
      const text = (h ? seg.slice(h[0].length) : seg).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      if (text) index.push([chapters.indexOf(c), h ? h[1] : '', h ? h[2].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '', text]);
    });
  });
  fs.writeFileSync(path.join(DIST, 'search.json'), JSON.stringify({ c: chapters.map((c) => [c.href, (c.num ? `${c.num}. ` : '') + strip(c.title)]), s: index }));
  fs.writeFileSync(path.join(DIST, 'index.html'), shell({ title: `${meta.title} — ${meta.subtitle}`, cls: 'p-home', chapters, href: 'index.html', main: home(chapters) }), 'utf8');
  console.log(`HTML: ${chapters.length} trang, ${figures} hinh -> dist/`);
}

function cover() {
  return `<div class="cover">${rosette(32, { curves: 13 })}<div class="cover-in"><p class="cover-title">${meta.title}</p><p class="cover-sub">${meta.subtitle}</p><p class="cover-author">${meta.author}</p></div></div>`;
}

function home(chapters) {
  const first = chapters[0], total = chapters.reduce((a, c) => a + c.mins, 0);
  let toc = '', last = null;
  for (const c of chapters) {
    if (c.part !== last) {
      if (last) toc += '</ol></section>';
      const intro = chapters.find((x) => x.part === c.part && x.intro);
      toc += `<section class="home-part"><h2>${PART_NAMES[c.part] || c.part}</h2>${intro?.fm.summary ? `<p>${inlineTitle(intro.fm.summary)}</p>` : ''}<ol>`;
      last = c.part;
    }
    if (c.intro) { toc += `<li class="is-intro"><a href="${c.href}"><span class="n"></span><span class="t">Mở phần: ${inlineTitle(c.title.replace(/^Phần \d+\s*—\s*/, ''))}</span></a></li>`; continue; }
    toc += `<li><a href="${c.href}"><span class="n">${c.num || ''}</span><span class="t">${inlineTitle(c.title)}${c.fm.summary ? `<small>${inlineTitle(c.fm.summary)}</small>` : ''}</span><span class="m">${c.mins} phút</span></a></li>`;
  }
  toc += '</ol></section>';
  return `<section class="hero">${cover()}<div class="hero-text"><h1>${meta.title}</h1><p class="lead">${meta.description}</p><p class="hero-act"><a class="btn" data-continue href="${first.href}">Bắt đầu đọc</a><a class="btn btn-line" href="${PDF_URL}">Tải bản PDF</a></p><p class="hero-note">${chapters.filter((c) => c.num).length} chương, khoảng ${Math.round(total / 60)} giờ đọc. Phiên bản ${VERSION}${meta.note ? `, ${meta.note}` : ''}.</p></div></section>${FIGURES['ban-do-sach'] ? `<div class="home-fig">${figureHtml('ban-do-sach', '')}</div>` : ''}<div class="home-toc">${toc}</div>`;
}

// Font đi kèm sách (OFL): Literata cho thân bài, Be Vietnam Pro cho tiêu đề, JetBrains Mono cho code.
function fontCss(base) {
  const files = [];
  const pkgDir = (pkg) => path.dirname(require.resolve(pkg + '/package.json', { paths: [__dirname, ROOT] }));
  const src = [['@fontsource-variable/literata', ['index.css', 'wght-italic.css']], ['@fontsource/be-vietnam-pro', ['500.css', '600.css', '700.css']], ['@fontsource-variable/jetbrains-mono', ['index.css']]];
  let css = '';
  for (const [pkg, sheets] of src) for (const sh of sheets) {
    for (const face of fs.readFileSync(path.join(pkgDir(pkg), sh), 'utf8').match(/\/\*[^*]*\*\/\s*@font-face \{[\s\S]*?\}/g)) {
      const file = face.match(/url\(\.\/files\/([^)]+\.woff2)\)/)[1];
      if (!/-(latin|latin-ext|vietnamese)-/.test(file)) continue;
      const full = path.join(pkgDir(pkg), 'files', file);
      if (!files.includes(full)) files.push(full);
      const url = base || 'file:///' + path.dirname(full).replace(/\\/g, '/') + '/';
      css += face.replace(/\/\*[^*]*\*\/\s*/, '').replace(/src:[\s\S]*?;/, `src: url(${url}${file}) format('woff2');`) + '\n';
    }
  }
  return { css, files };
}

// ---------- PDF ----------
function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = cands.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Khong tim thay Chrome/Edge. Dat bien CHROME_PATH.');
  return found;
}

// Trong PDF mọi chương nằm chung một trang HTML: id tiêu đề và liên kết nội bộ phải gắn tên chương; link sang chương khác trỏ vào phần tương ứng.
function scopeIds(html, slug) {
  return html.replace(/<(h[23]|figure)([^>]*) id="([^"]+)"/g, `<$1$2 id="${slug}--$3"`).replace(/<a href="#([^"]+)"/g, `<a href="#${slug}--$1"`).replace(/<a href="([\w-]+)\.html(?:#([^"]+))?"/g, (_, s, h) => `<a href="#${h ? `${s}--${h}` : `c-${s}`}"`).replace(/<details(?![^>]* open)/g, '<details open');
}

function buildPdf() {
  const chapters = loadChapters();
  const css = fontCss('').css + fs.readFileSync(path.join(TEMPLATES, 'book.css'), 'utf8') + '\n' + EXTRA_CSS +
    '\n' + fs.readFileSync(path.join(TEMPLATES, 'print.css'), 'utf8');
  let toc = '<nav class="toc"><h1>Mục lục</h1>';
  let body = '';
  let lastPart = null;
  for (const c of chapters) {
    if (c.part !== lastPart && (!c.front || c.intro)) {
      toc += `<div class="toc-part">${PART_NAMES[c.part] || c.part}</div>`;
    }
    lastPart = c.part;
    const id = `c-${c.slug}`;
    toc += `<div class="toc-item"><a href="#${id}">${c.num ? c.num + '. ' : ''}${c.title}</a></div>`;
    body += `<section class="chapter" id="${id}">${opener(c)}<article class="prose${c.intro ? ' intro' : ''}">${scopeIds(renderChapter(c).html, c.slug)}</article></section>`;
  }
  toc += '</nav>';
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${BOOK_TITLE}</title><style>${css}</style></head><body class="print">${cover()}<p class="cover-version">Phiên bản ${VERSION}</p>${toc}${body}</body></html>`;
  fs.mkdirSync(path.join(FORMATS, '_tmp'), { recursive: true });
  const htmlFile = path.join(FORMATS, '_tmp', 'book-print.html');
  fs.writeFileSync(htmlFile, html, 'utf8');
  const pdf = path.join(FORMATS, PDF_NAME);
  execFileSync(findChrome(), [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--generate-pdf-document-outline',
    `--print-to-pdf=${pdf}`, '--virtual-time-budget=20000', '--allow-file-access-from-files',
    'file:///' + htmlFile.replace(/\\/g, '/'),
  ], { stdio: 'ignore' });
  console.log(`PDF: ${path.relative(ROOT, pdf)} (${(fs.statSync(pdf).size / 1024).toFixed(0)} KB)`);
}

// ---------- kiem tra ----------
function check() {
  const chapters = loadChapters();
  const errors = [];
  const used = new Set(['ban-do-sach']);
  let prev = 0;
  for (const c of chapters) {
    if (c.front) { for (const m of c.body.matchAll(/\{\{fig:([\w-]+)\}\}/g)) used.add(m[1]); continue; }
    if (!c.num) errors.push(`${c.rel}: thieu 'chapter:' trong front-matter`);
    else if (c.num !== prev + 1) errors.push(`${c.rel}: so chuong ${c.num} khong lien tuc (truoc do ${prev})`);
    if (c.num) prev = c.num;
    if (c.fm.code && !fs.existsSync(path.join(ROOT, c.fm.code))) errors.push(`${c.rel}: thu muc code '${c.fm.code}' khong ton tai`);
    for (const m of c.body.matchAll(/\{\{(code|bin):([^}]+)\}\}/g)) {
      if (!fs.existsSync(codePath(m[1], m[2]))) errors.push(`${c.rel}: thieu ${path.relative(ROOT, codePath(m[1], m[2]))}`);
    }
    for (const m of c.body.matchAll(/\{\{fig:([\w-]+)\}\}/g)) { if (!FIGURES[m[1]]) errors.push(`${c.rel}: thieu hinh ${m[1]}`); else used.add(m[1]); }
    if (/^[ \t]*```\s*$/m.test(c.body.replace(/```[^\n]+\n[\s\S]*?\n[ \t]*```[ \t]*(?=\n|$)/g, ''))) errors.push(`${c.rel}: co code fence khong khai bao ngon ngu`);
  }
  for (const id of Object.keys(FIGURES)) if (!used.has(id)) errors.push(`figures: hinh ${id} khong duoc dung`);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`Check OK: ${chapters.length} file.`);
}

const cmd = process.argv[2] || 'all';
if (cmd === 'info') { console.log(JSON.stringify({ root: ROOT, title: meta.title, version: VERSION, repo: REPO, pdf: PDF_NAME, lang: meta.lang || 'rust' })); process.exit(0); }
if (cmd === 'pdfname') { console.log(PDF_NAME); process.exit(0); }
if (cmd === 'check' || cmd === 'all') check();
if (cmd === 'html' || cmd === 'all') buildHtml();
if (cmd === 'pdf' || cmd === 'all') buildPdf();
if (!['check', 'html', 'pdf', 'all'].includes(cmd)) { console.error('Dung: node engine/build.js html|pdf|check|all|info|pdfname'); process.exit(1); }

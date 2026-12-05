// Build sach tu manuscript/**.md -> dist/ (HTML, GitHub Pages) va formats/lap-trinh-rust.pdf (Chrome headless).
// Dung:  node tools/build.js html | pdf | check | all
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const MarkdownIt = require('markdown-it');
const hljs = require('highlight.js');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'manuscript');
const DIST = path.join(ROOT, 'dist');
const FORMATS = path.join(ROOT, 'formats');
const REPO = 'https://github.com/phamtuanchip/rust_book';

const meta = readMeta(path.join(ROOT, 'metadata.yaml'));
const BOOK_TITLE = `${meta.title} — ${meta.subtitle}`;

const md = new MarkdownIt({
  html: true,
  linkify: true,
  highlight(str, lang) {
    const l = ({ toml: 'ini', wgsl: 'rust', cu: 'cpp', sh: 'bash' })[lang] || lang;
    const body = l && hljs.getLanguage(l) ? hljs.highlight(str, { language: l }).value : md.utils.escapeHtml(str);
    return `<pre class="hljs"><code>${body}</code></pre>`;
  },
});

// ---------- doc nguon ----------
function readMeta(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^(\w+):\s*(.+)$/);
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
      const { fm, body } = parseFrontMatter(fs.readFileSync(file, 'utf8'));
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

const PART_NAMES = {
  '00-front-matter': 'Mở đầu',
  'part1-nen-tang': 'Phần 1 — Nền tảng',
  'part2-trung-cap': 'Phần 2 — Trung cấp',
  'part3-nang-cao': 'Phần 3 — Nâng cao',
  'part4-du-an-thuc-te': 'Phần 4 — Dự án thực tế: chuyển sang Rust',
  'part5-gpu': 'Phần 5 — Rust và GPU',
  'part6-phu-luc': 'Phần 6 — Phụ lục',
};
const VERSION = process.env.BOOK_VERSION || meta.version || 'dev';
const PDF_URL = `${REPO}/releases/latest/download/lap-trinh-rust.pdf`;

// Chen ma nguon that tu code/ vao sach:
//   {{bin:chapter-04/ownership}}  -> code/chapter-04/src/bin/ownership.rs
//   {{code:chapter-29/src/shader.wgsl}} -> file bat ky trong code/
//   {{out:chapter-04/ownership}}  -> code/chapter-04/out/ownership.txt (output that, sinh boi tools/verify.js)
const EXT_LANG = { rs: 'rust', toml: 'toml', wgsl: 'wgsl', c: 'c', h: 'c', cu: 'cpp', sh: 'bash', md: 'markdown' };
function codePath(kind, p) {
  if (kind === 'bin') { const [ch, name] = p.split('/'); return path.join(ROOT, 'code', ch, 'src', 'bin', name + '.rs'); }
  if (kind === 'out') { const [ch, name] = p.split('/'); return path.join(ROOT, 'code', ch, 'out', name + '.txt'); }
  return path.join(ROOT, 'code', p);
}
function inlineCode(src) {
  return src
    .replace(/\{\{(code|bin):([^}]+)\}\}/g, (_, kind, p) => {
      const f = codePath(kind, p);
      if (!fs.existsSync(f)) throw new Error(`Thieu file code: ${path.relative(ROOT, f)}`);
      const lang = EXT_LANG[path.extname(f).slice(1)] || 'text';
      const label = `<div class="code-label">${path.relative(ROOT, f).replace(/\\/g, '/')}</div>`;
      return label + '\n\n```' + lang + '\n' + fs.readFileSync(f, 'utf8').replace(/\s+$/, '') + '\n```';
    })
    .replace(/\{\{out:([^}]+)\}\}/g, (_, p) => {
      const f = codePath('out', p);
      if (!fs.existsSync(f)) return '> *Chạy ví dụ trên máy bạn để xem kết quả.*';
      return '<div class="code-label">Kết quả chạy</div>\n\n```text\n' + fs.readFileSync(f, 'utf8').replace(/\s+$/, '') + '\n```';
    });
}

const render = (c) => md.render(inlineCode(c.body));

function renderChapterHtml(c) {
  const env = {};
  const tokens = md.parse(inlineCode(c.body), env);
  const sections = [];
  const ids = new Set();
  tokens.forEach((token, i) => {
    if (token.type !== 'heading_open' || token.tag !== 'h2') return;
    const heading = tokens[i + 1];
    const label = (heading.children || []).map((item) =>
      item.type === 'text' || item.type === 'code_inline' ? item.content : '').join('');
    const slug = label.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'muc';
    let id = slug;
    for (let n = 2; ids.has(id); n++) id = slug + '-' + n;
    ids.add(id);
    token.attrSet('id', id);
    sections.push('<li><a href="#' + id + '">' + md.utils.escapeHtml(label) + '</a></li>');
  });
  const toc = sections.length > 1 ? '<nav class="chapter-toc" aria-label="Trong chương này"><strong>Trong chương này</strong><ul>' + sections.join('') + '</ul></nav>' : '';
  const body = md.renderer.render(tokens, md.options, env);
  return body.replace(/<\/h1>/i, '</h1>' + toc);
}

// ---------- HTML ----------
function sidebar(chapters, active) {
  let h = `<details class="sidebar" open><summary>Mục lục sách</summary><nav aria-label="Mục lục sách"><div class="sidebar-title"><a href="index.html">${meta.title}</a></div><ul class="part-list">`;
  let lastPart = null;
  for (const c of chapters) {
    if (c.part !== lastPart) {
      if (lastPart) h += '</ul></li>';
      h += `<li class="part"><div class="part-title">${PART_NAMES[c.part] || c.part}</div><ul class="chapter-list">`;
      lastPart = c.part;
    }
    const label = c.num ? `${c.num}. ${c.title}` : c.title;
    h += `<li><a class="chapter-link${c.href === active ? ' active' : ''}" href="${c.href}"${c.href === active ? ' aria-current="page"' : ''}>${label}</a></li>`;
  }
  h += `</ul></li><li class="part"><div class="part-title">Mã nguồn</div><ul class="chapter-list"><li><a class="chapter-link" href="${REPO}/tree/main/code">Code mẫu trên GitHub</a></li><li><a class="chapter-link" href="${PDF_URL}">Tải bản PDF</a></li></ul></li></ul></nav></details>`;
  return h;
}

function page({ title, body, chapters, href, prev, next }) {
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — ${meta.title}</title><link rel="stylesheet" href="style.css"><script src="reader.js" defer></script></head>
<body><a class="skip-link" href="#noi-dung">Đến nội dung</a><div class="layout">${sidebar(chapters, href)}<main class="content" id="noi-dung" tabindex="-1"><article>
${body}
</article><div class="chapter-nav">${prev ? `<a class="nav-prev" href="${prev.href}">&larr; ${prev.title}</a>` : '<span></span>'}${next ? `<a class="nav-next" href="${next.href}">${next.title} &rarr;</a>` : '<span></span>'}</div></main></div></body></html>
`;
}

function buildHtml() {
  const chapters = loadChapters();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'templates', 'book.css'), path.join(DIST, 'style.css'));
  fs.copyFileSync(path.join(ROOT, 'templates', 'reader.js'), path.join(DIST, 'reader.js'));
  if (fs.existsSync(path.join(ROOT, 'assets'))) fs.cpSync(path.join(ROOT, 'assets'), path.join(DIST, 'assets'), { recursive: true });
  chapters.forEach((c, i) => {
    const html = page({ title: c.title, body: renderChapterHtml(c), chapters, href: c.href, prev: chapters[i - 1], next: chapters[i + 1] });
    fs.writeFileSync(path.join(DIST, c.href), html, 'utf8');
  });
  const first = chapters[0];
  const indexBody = `<h1>${meta.title}</h1><p class="subtitle">${meta.subtitle}. ${meta.description}</p><p><a class="start-link" href="${first.href}">Bắt đầu đọc &rarr;</a></p><p>Phiên bản sách: <b>${VERSION}</b> · <a href="${PDF_URL}">Tải PDF bản phát hành mới nhất</a></p><p>Mã nguồn: <a href="${REPO}">${REPO}</a></p>`;
  fs.writeFileSync(path.join(DIST, 'index.html'), `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${meta.title}</title><link rel="stylesheet" href="style.css"><script src="reader.js" defer></script></head>
<body><a class="skip-link" href="#noi-dung">Đến nội dung</a><div class="layout">${sidebar(chapters, 'index.html')}<main class="content" id="noi-dung" tabindex="-1"><article>${indexBody}</article></main></div></body></html>
`, 'utf8');
  console.log(`HTML: ${chapters.length} trang -> dist/`);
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

function buildPdf() {
  const chapters = loadChapters();
  const css = fs.readFileSync(path.join(ROOT, 'templates', 'book.css'), 'utf8') +
    '\n' + fs.readFileSync(path.join(ROOT, 'templates', 'print.css'), 'utf8');
  let toc = '<nav class="toc"><h1>Mục lục</h1>';
  let body = '';
  let lastPart = null;
  for (const c of chapters) {
    if (c.part !== lastPart && (!c.front || c.intro)) {
      toc += `<div class="toc-part">${PART_NAMES[c.part] || c.part}</div>`;
      body += `<section class="part-page"><h1>${PART_NAMES[c.part] || c.part}</h1></section>`;
    }
    lastPart = c.part;
    const id = `c-${c.slug}`;
    toc += `<div class="toc-item"><a href="#${id}">${c.num ? c.num + '. ' : ''}${c.title}</a></div>`;
    body += `<section class="chapter" id="${id}">${render(c)}</section>`;
  }
  toc += '</nav>';
  const cover = `<section class="cover"><h1>${meta.title}</h1><p class="cover-sub">${meta.subtitle}</p><p class="cover-author">${meta.author}</p><p class="cover-version">Phiên bản ${VERSION}</p></section>`;
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${BOOK_TITLE}</title><style>${css}</style></head><body>${cover}${toc}${body}</body></html>`;
  fs.mkdirSync(path.join(FORMATS, '_tmp'), { recursive: true });
  const htmlFile = path.join(FORMATS, '_tmp', 'book-print.html');
  fs.writeFileSync(htmlFile, html, 'utf8');
  const pdf = path.join(FORMATS, 'lap-trinh-rust.pdf');
  execFileSync(findChrome(), [
    '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
    `--print-to-pdf=${pdf}`, '--virtual-time-budget=10000',
    'file:///' + htmlFile.replace(/\\/g, '/'),
  ], { stdio: 'ignore' });
  console.log(`PDF: ${path.relative(ROOT, pdf)} (${(fs.statSync(pdf).size / 1024).toFixed(0)} KB)`);
}

// ---------- kiem tra ----------
function check() {
  const chapters = loadChapters();
  const errors = [];
  let prev = 0;
  for (const c of chapters) {
    if (c.front) continue;
    if (!c.num) errors.push(`${c.rel}: thieu 'chapter:' trong front-matter`);
    else if (c.num !== prev + 1) errors.push(`${c.rel}: so chuong ${c.num} khong lien tuc (truoc do ${prev})`);
    if (c.num) prev = c.num;
    if (c.fm.code && !fs.existsSync(path.join(ROOT, c.fm.code))) errors.push(`${c.rel}: thu muc code '${c.fm.code}' khong ton tai`);
    for (const m of c.body.matchAll(/\{\{(code|bin):([^}]+)\}\}/g)) {
      if (!fs.existsSync(codePath(m[1], m[2]))) errors.push(`${c.rel}: thieu ${path.relative(ROOT, codePath(m[1], m[2]))}`);
    }
    if (/^[ \t]*```\s*$/m.test(c.body.replace(/```[^\n]+\n[\s\S]*?\n[ \t]*```[ \t]*(?=\n|$)/g, ''))) errors.push(`${c.rel}: co code fence khong khai bao ngon ngu`);
  }
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`Check OK: ${chapters.length} file.`);
}

const cmd = process.argv[2] || 'all';
if (cmd === 'check' || cmd === 'all') check();
if (cmd === 'html' || cmd === 'all') buildHtml();
if (cmd === 'pdf' || cmd === 'all') buildPdf();
if (!['check', 'html', 'pdf', 'all'].includes(cmd)) { console.error('Dung: node tools/build.js html|pdf|check|all'); process.exit(1); }

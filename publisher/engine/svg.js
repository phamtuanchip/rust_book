// Bộ vẽ hình minh họa của sách. Mỗi hình là một hàm nhận `d` (Drawing) và đặt hộp, mũi tên, ô nhớ...
// Màu lấy từ biến CSS nên hình tự đổi theo giao diện sáng/tối và dùng lại được cho bản PDF.
// Loại màu: giay (trung tính), son (nhấn/chủ sở hữu), muc (luồng chính), luc (đúng/an toàn), vang (chú ý), do (lỗi), mo (đã mất/hết hiệu lực).
'use strict';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = (n) => Math.round(n * 10) / 10;
const LH = 1.35;

// Ước lượng bề rộng chữ (Be Vietnam Pro / JetBrains Mono) để xuống dòng. engine/check-figures.js đo lại bằng trình duyệt.
function textWidth(s, size, mono, bold) {
  if (mono) return [...s].length * size * 0.602;
  let w = 0;
  for (const c of s.normalize('NFC')) {
    const b = c.normalize('NFD')[0];
    if (/[iIljtfr.,:;'|!()\[\] ]/.test(b)) w += 0.33;
    else if (/[mwMW@%]/.test(b)) w += 0.88;
    else if (/[A-ZĐ&]/.test(b)) w += 0.7;
    else if (/[→←↑↓≥≤]/.test(b)) w += 0.85;
    else w += 0.575;
  }
  return w * size * (bold ? 1.05 : 1);
}
function wrap(s, max, size, mono, bold) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const word of para.split(mono ? /(?!)/ : ' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && textWidth(next, size, mono, bold) > max) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

class Drawing {
  constructor(id) { this.id = id; this.out = []; this.w = 760; this.h = 300; this.marks = new Set(); }
  size(w, h) { this.w = w; this.h = h; return this; }
  raw(s) { this.out.push(s); return this; }

  /** Chữ tự do. o: {size, bold, mono, anchor: start|middle|end, kind, max, muted} */
  text(x, y, s, o = {}) {
    const size = o.size || 13;
    const lines = o.max ? wrap(s, o.max, size, o.mono, o.bold) : String(s).split('\n');
    const cls = ['t', o.mono && 'mono', o.bold && 'b', o.muted && 'muted', o.kind && 'c-' + o.kind].filter(Boolean).join(' ');
    lines.forEach((l, i) => this.raw(`<text class="${cls}" x="${r1(x)}" y="${r1(y + i * size * LH)}" font-size="${size}" text-anchor="${o.anchor || 'start'}"${o.mono ? ' xml:space="preserve"' : ''}>${esc(l)}</text>`));
    return { lines: lines.length, bottom: y + (lines.length - 1) * size * LH };
  }

  /** Hộp. t: chuỗi hoặc [tiêu đề, dòng phụ...]. o: {shape: rect|pill|diamond|cyl|doc, mono, size, sub, align: middle|start, dash} */
  box(x, y, w, h, t, kind = 'giay', o = {}) {
    const shape = o.shape || 'rect';
    const g = [`<g class="k-${kind}${o.dash ? ' dash' : ''}">`];
    if (shape === 'diamond') g.push(`<path class="s" d="M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z"/>`);
    else if (shape === 'cyl') g.push(`<path class="s" d="M${x} ${y + 9}a${w / 2} 9 0 0 1 ${w} 0v${h - 18}a${w / 2} 9 0 0 1 ${-w} 0Z"/><path class="l" d="M${x} ${y + 9}a${w / 2} 9 0 0 0 ${w} 0"/>`);
    else if (shape === 'doc') g.push(`<path class="s" d="M${x} ${y}h${w - 14}l14 14v${h - 14}h${-w}Z"/><path class="l" d="M${x + w - 14} ${y}v14h14"/>`);
    else g.push(`<rect class="s" x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape === 'pill' ? h / 2 : 5}"/>`);
    this.raw(g.join(''));
    const arr = Array.isArray(t) ? t : t ? [t] : [];
    const pad = shape === 'diamond' ? w * 0.22 : 9;
    const size = o.size || 14, sub = o.sub || 12;
    const blocks = arr.map((s, i) => {
      const head = i === 0, mono = o.mono === true || (o.mono === 'sub' && !head) || (o.mono === 'head' && head);
      const fs = head ? size : sub;
      return { head, mono, fs, lines: wrap(s, w - pad * 2, mono ? fs * 0.94 : fs, mono, head) };
    });
    const total = blocks.reduce((a, b) => a + b.lines.length * b.fs * LH, 0);
    let cy = y + h / 2 - total / 2 + (shape === 'cyl' ? 6 : 0);
    for (const b of blocks) for (const l of b.lines) {
      const fs = b.mono ? b.fs * 0.94 : b.fs;
      const tx = o.align === 'start' ? x + pad + 2 : x + w / 2;
      this.raw(`<text class="t${b.head && arr.length >= 1 && !o.plain ? ' b' : ''}${b.mono ? ' mono' : ''}${b.head ? '' : ' sub'}" x="${r1(tx)}" y="${r1(cy + b.fs * 1.0)}" font-size="${r1(fs)}" text-anchor="${o.align === 'start' ? 'start' : 'middle'}"${b.mono ? ' xml:space="preserve"' : ''}>${esc(l)}</text>`);
      cy += b.fs * LH;
    }
    this.raw('</g>');
    return { x, y, w, h };
  }

  /** Khung nhóm có nhãn ở mép trên. */
  group(x, y, w, h, label, kind = 'giay') {
    this.raw(`<g class="k-${kind}"><rect class="g" x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/></g>`);
    if (label) this.text(x + 13, y + 20, label, { size: 12.5, bold: true, kind });
    return { x, y, w, h };
  }

  /** Dãy ô nhớ liền nhau. items: chuỗi hoặc {t, k, top, w}. Trả về {x,y,w,h, at(i)} */
  cells(x, y, items, o = {}) {
    const w = o.w || 34, h = o.h || 34, size = o.size || 13;
    let cx = x;
    const pos = [];
    items.forEach((it, i) => {
      const c = typeof it === 'object' && it ? it : { t: it };
      const cw = c.w || w;
      this.raw(`<g class="k-${c.k || o.kind || 'giay'}"><rect class="s" x="${cx}" y="${y}" width="${cw}" height="${h}"/><text class="t mono" x="${cx + cw / 2}" y="${r1(y + h / 2 + size * 0.36)}" font-size="${size}" text-anchor="middle">${esc(c.t ?? '')}</text></g>`);
      if (o.index) this.text(cx + cw / 2, y + h + 14, String(i + (o.base || 0)), { size: 10.5, anchor: 'middle', muted: true, mono: true });
      if (c.top) this.text(cx + cw / 2, y - 7, c.top, { size: 11, anchor: 'middle', muted: true });
      pos.push({ x: cx, y, w: cw, h });
      cx += cw;
    });
    return { x, y, w: cx - x, h, at: (i) => pos[i] };
  }

  /** Bảng trường nhớ theo chiều dọc: rows [[tên, giá trị, loại?]]. */
  fields(x, y, w, title, rows, kind = 'giay', o = {}) {
    const rh = o.rh || 28, th = title ? 26 : 0, lw = o.lw || w * 0.42;
    if (title) this.text(x + w / 2, y + 17, title, { size: 13, bold: true, mono: o.mono !== false, anchor: 'middle', kind });
    const pos = [];
    rows.forEach(([n, v, k], i) => {
      const ry = y + th + i * rh;
      this.raw(`<g class="k-${k || kind}"><rect class="s" x="${x}" y="${ry}" width="${w}" height="${rh}"/><path class="l" d="M${x + lw} ${ry}v${rh}"/><text class="t mono" x="${x + 9}" y="${ry + rh / 2 + 4.4}" font-size="12">${esc(n)}</text><text class="t mono" x="${x + lw + 9}" y="${ry + rh / 2 + 4.4}" font-size="12">${esc(v)}</text></g>`);
      pos.push({ x, y: ry, w, h: rh });
    });
    return { x, y: y + th, w, h: rows.length * rh, at: (i) => pos[i] };
  }

  side(b, s, f = 0.5) {
    return { t: [b.x + b.w * f, b.y], b: [b.x + b.w * f, b.y + b.h], l: [b.x, b.y + b.h * f], r: [b.x + b.w, b.y + b.h * f] }[s];
  }

  /** Mũi tên giữa hai hộp hoặc hai điểm [x,y]. o: {from,to: t|b|l|r, ff, tf: vị trí 0..1 trên cạnh, label, kind, dash, curve, both, lx, ly, via, plain} */
  arrow(a, b, o = {}) {
    const ctr = (q) => (Array.isArray(q) ? q : [q.x + q.w / 2, q.y + q.h / 2]);
    const [ax, ay] = ctr(a), [bx, by] = ctr(b);
    let sa = o.from, sb = o.to;
    if (!sa && !Array.isArray(a) && !Array.isArray(b)) {
      const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)), gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
      if (gapX >= gapY) { sa = bx > ax ? 'r' : 'l'; sb = sb || (bx > ax ? 'l' : 'r'); } else { sa = by > ay ? 'b' : 't'; sb = sb || (by > ay ? 't' : 'b'); }
    }
    if (!sa && !Array.isArray(a)) sa = Math.abs(bx - ax) > Math.abs(by - ay) ? (bx > ax ? 'r' : 'l') : (by > ay ? 'b' : 't');
    if (!sb && !Array.isArray(b)) sb = Math.abs(bx - ax) > Math.abs(by - ay) ? (bx > ax ? 'l' : 'r') : (by > ay ? 't' : 'b');
    const p = Array.isArray(a) ? a : this.side(a, sa, o.ff), q = Array.isArray(b) ? b : this.side(b, sb, o.tf);
    let pts;
    const H = (s) => s === 'l' || s === 'r';
    if (o.via) pts = [p, ...o.via, q];
    else if (o.straight || Math.abs(p[0] - q[0]) < 1 || Math.abs(p[1] - q[1]) < 1) pts = [p, q];
    else if (o.curve) pts = null;
    else if (H(sa) && H(sb)) { const m = o.mid ?? (p[0] + q[0]) / 2; pts = [p, [m, p[1]], [m, q[1]], q]; }
    else if (!H(sa) && sa && !H(sb) && sb) { const m = o.mid ?? (p[1] + q[1]) / 2; pts = [p, [p[0], m], [q[0], m], q]; }
    else if (H(sa)) pts = [p, [q[0], p[1]], q];
    else if (sa) pts = [p, [p[0], q[1]], q];
    else pts = [p, q];
    let path, mid;
    if (!pts) {
      const k = Math.max(30, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.4), v = { l: [-k, 0], r: [k, 0], t: [0, -k], b: [0, k] };
      const c1 = [p[0] + v[sa][0], p[1] + v[sa][1]], c2 = [q[0] + v[sb][0], q[1] + v[sb][1]];
      path = `M${r1(p[0])} ${r1(p[1])}C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(q[0])} ${r1(q[1])}`;
      mid = [(p[0] + 3 * c1[0] + 3 * c2[0] + q[0]) / 8, (p[1] + 3 * c1[1] + 3 * c2[1] + q[1]) / 8];
    } else {
      path = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
      for (let i = 1; i < pts.length; i++) {
        const c = pts[i], n = pts[i + 1], pr = pts[i - 1];
        if (!n) { path += `L${r1(c[0])} ${r1(c[1])}`; break; }
        const d1 = Math.hypot(c[0] - pr[0], c[1] - pr[1]), d2 = Math.hypot(n[0] - c[0], n[1] - c[1]), rr = Math.min(8, d1 / 2, d2 / 2);
        const u = [c[0] - ((c[0] - pr[0]) / (d1 || 1)) * rr, c[1] - ((c[1] - pr[1]) / (d1 || 1)) * rr];
        const w = [c[0] + ((n[0] - c[0]) / (d2 || 1)) * rr, c[1] + ((n[1] - c[1]) / (d2 || 1)) * rr];
        path += `L${r1(u[0])} ${r1(u[1])}Q${r1(c[0])} ${r1(c[1])} ${r1(w[0])} ${r1(w[1])}`;
      }
      let best = 0;
      for (let i = 1; i < pts.length; i++) {
        const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (L > best) { best = L; mid = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2]; }
      }
    }
    const kind = o.kind || 'giay';
    this.marks.add(kind);
    const m = `url(#m-${this.id}-${kind})`;
    this.raw(`<path class="a a-${kind}${o.dash ? ' dash' : ''}" d="${path}"${o.plain ? '' : ` marker-end="${m}"`}${o.both ? ` marker-start="${m}"` : ''}/>`);
    if (o.label) this.label(o.lx ?? mid[0], o.ly ?? mid[1], o.label, kind, o);
    return this;
  }

  /** Nhãn có nền, đặt trên đường. */
  label(x, y, s, kind, o = {}) {
    const size = o.size || 11.5, lines = String(s).split('\n');
    const w = Math.max(...lines.map((l) => textWidth(l, size, o.mono))) + 10, h = lines.length * size * LH + 3;
    this.raw(`<rect class="lb" x="${r1(x - w / 2)}" y="${r1(y - h / 2)}" width="${r1(w)}" height="${r1(h)}"/>`);
    lines.forEach((l, i) => this.raw(`<text class="t lbt${o.mono ? ' mono' : ''}${kind ? ' c-' + kind : ''}" x="${r1(x)}" y="${r1(y - h / 2 + size * 1.12 + i * size * LH)}" font-size="${size}" text-anchor="middle">${esc(l)}</text>`));
    return this;
  }

  line(x1, y1, x2, y2, kind = 'giay', dash) { return this.raw(`<path class="a a-${kind}${dash ? ' dash' : ''}" d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}"/>`); }
  dot(x, y, kind = 'son', r = 5) { return this.raw(`<circle class="d-${kind}" cx="${x}" cy="${y}" r="${r}"/>`); }
  bar(x, y, w, h, kind = 'muc') { return this.raw(`<rect class="f-${kind}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="2"/>`); }
  cross(x, y, r = 9) { return this.raw(`<path class="a a-do x" d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}"/>`); }

  /** Biểu đồ thanh ngang. rows: [[nhãn, giá trị, chữ ghi, loại?]] */
  hbars(x, y, w, rows, o = {}) {
    const lw = o.lw || 170, rh = o.rh || 34, max = o.max || Math.max(...rows.map((r) => r[1])), tail = o.tail || 90;
    rows.forEach(([n, v, t, k], i) => {
      const cy = y + i * rh;
      this.text(x + lw - 10, cy + rh / 2 + 1, n, { anchor: 'end', size: 13 });
      this.bar(x + lw, cy + 4, Math.max(2, ((w - lw - tail) * v) / max), rh - 14, k || 'muc');
      this.text(x + lw + Math.max(2, ((w - lw - tail) * v) / max) + 8, cy + rh / 2 + 1, t ?? String(v), { size: 12.5, bold: true });
    });
    return y + rows.length * rh;
  }

  /** Sơ đồ tuần tự. actors: [[tên, loại?]]; msgs: [từ, đến, chữ, {dash, kind}] hoặc {note, at, w, kind}. */
  seq(actors, msgs, o = {}) {
    const top = o.top || 14, bw = o.bw || 132, x0 = o.x || 10, step = o.step || 42;
    const gap = actors.length > 1 ? (this.w - 2 * x0 - bw) / (actors.length - 1) : 0;
    const cx = actors.map((_, i) => x0 + bw / 2 + i * gap);
    const end = top + 40 + msgs.length * step + 14;
    cx.forEach((x) => this.raw(`<path class="life" d="M${r1(x)} ${top + 38}V${end}"/>`));
    actors.forEach(([n, k], i) => this.box(r1(cx[i] - bw / 2), top, bw, 38, n, k || 'giay', { size: 13 }));
    msgs.forEach((m, i) => {
      const y = top + 40 + (i + 0.72) * step;
      if (!Array.isArray(m)) { const w = m.w || 170; this.box(r1(cx[m.at] - w / 2), y - 21, w, 30, m.note, m.kind || 'vang', { size: 12, plain: true }); return; }
      const [a, b, t, q = {}] = m;
      if (a === b) { this.raw(`<path class="a a-${q.kind || 'giay'}" d="M${r1(cx[a])} ${y - 12}h26v14h-22"/>`); this.text(cx[a] + 32, y, t, { size: 12 }); return; }
      const s = cx[b] > cx[a] ? 1 : -1;
      this.arrow([cx[a] + 3 * s, y], [cx[b] - 3 * s, y], { kind: q.kind || 'muc', dash: q.dash, straight: true });
      this.text((cx[a] + cx[b]) / 2, y - 7, t, { size: 12, anchor: 'middle', mono: q.mono });
    });
    this.h = end + 8;
    return this;
  }

  /** Trục thời gian ngang. items: [[năm, tiêu đề, chữ phụ, loại?]] — đặt so le trên/dưới. */
  timeline(items, o = {}) {
    const x0 = 46, x1 = this.w - 46, y = o.y || this.h / 2, gap = (x1 - x0) / (items.length - 1);
    this.line(x0 - 30, y, x1 + 30, y, 'giay');
    items.forEach(([yr, t, s, k], i) => {
      const x = x0 + i * gap, up = i % 2 === 0, d = o.d || 26;
      this.line(x, y, x, up ? y - d : y + d, k || 'giay'); this.dot(x, y, k || 'giay', 6);
      const max = o.max || gap * 1.72, sl = wrap(s || '', max, 11.5), tl = wrap(t, max, 13, false, true);
      const hgt = 18 + tl.length * 17.5 + sl.length * 15.5;
      let cy = up ? y - d - hgt + 8 : y + d + 16;
      const anchor = 'middle', tx = Math.min(Math.max(x, max / 2 + 4), this.w - max / 2 - 4);
      this.text(tx, cy, yr, { size: 14, bold: true, kind: k && k !== 'giay' ? k : 'son', anchor }); cy += 18;
      tl.forEach((l) => { this.text(tx, cy, l, { size: 13, bold: true, anchor }); cy += 17.5; });
      sl.forEach((l) => { this.text(tx, cy, l, { size: 11.5, muted: true, anchor }); cy += 15.5; });
    });
    return this;
  }

  svg(alt) {
    const defs = [...this.marks].map((k) => `<marker id="m-${this.id}-${k}" class="m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse"><path d="M0 .8L9.5 5L0 9.2Z"/></marker>`).join('');
    return `<svg class="fig" viewBox="0 0 ${r1(this.w)} ${r1(this.h)}" style="max-width:${r1(this.w)}px" role="img" aria-label="${esc(alt)}">${defs ? `<defs>${defs}</defs>` : ''}${this.out.join('')}</svg>`;
  }
}

/** Hoa văn guilloche kiểu giấy chứng nhận: mỗi chương một mẫu, sinh từ số chương. */
function rosette(n, o = {}) {
  const petals = 5 + (n % 13), k = 2 + (n % 5), size = o.size || 400, c = size / 2, curves = o.curves || 11, N = 220;
  let out = '';
  for (let j = 0; j < curves; j++) {
    const R = c * (0.30 + 0.6 * (j / (curves - 1))), amp = c * (0.085 + 0.02 * Math.sin(n + j)), ph = (j * Math.PI * 2) / curves;
    let dd = '';
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const r = R + amp * Math.sin(petals * t + ph) * Math.cos(k * t * (j % 2 ? 1 : 0)) * 0.999;
      dd += `${i ? 'L' : 'M'}${r1(c + r * Math.cos(t))} ${r1(c + r * Math.sin(t))}`;
    }
    out += `<path d="${dd}Z"/>`;
    if (j % 2 === 0) {
      let e = '';
      for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, r = R - amp * Math.sin(petals * t + ph); e += `${i ? 'L' : 'M'}${r1(c + r * Math.cos(t))} ${r1(c + r * Math.sin(t))}`; }
      out += `<path d="${e}Z"/>`;
    }
  }
  return `<svg class="rosette" viewBox="0 0 ${size} ${size}" aria-hidden="true">${out}</svg>`;
}

module.exports = { Drawing, rosette, esc, textWidth };

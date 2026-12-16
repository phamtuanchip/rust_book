// Hình của Phần 4 (chương 23–27). Cách vẽ: xem publisher/engine/svg.js.
'use strict';
const F = {};
const mid = (o = {}) => ({ anchor: 'middle', size: 12.5, ...o });
const nho = (o = {}) => ({ size: 12.5, muted: true, ...o });
const M = { mono: true, size: 13 };
const H = { mono: 'head', size: 13.5, sub: 12 };
const R3 = [0, 1, 2], R4 = [0, 1, 2, 3];

// ---- chương 23 ----
F['ch23-du-an'] = {
  cap: 'Bốn tháng của thư viện thẻ. Phần AI làm chỉ là vạch mỏng đầu tiên; phần còn lại là kiểm chứng.',
  draw(d) {
    d.size(760, 226);
    const X = 218, S = 35.5;
    [0, 2, 4, 6, 8, 10, 12, 14].forEach((t) => { d.line(X + t * S, 28, X + t * S, 206, 'mo', true); d.text(X + t * S, 20, t ? `tuần ${t}` : 'bắt đầu', mid({ size: 11.5, muted: true })); });
    [['Bản dịch đầu tiên, do AI', 0, 0.15, 'son', '9 000 dòng, một buổi chiều'], ['Sửa 143 lỗi biên dịch', 0.15, 2, 'vang', ''], ['Test với dữ liệu vàng', 2.15, 6, 'muc', ''], ['Chạy song song với bản C', 8.15, 4.3, 'muc', ''], ['Review mọi khối unsafe', 12.45, 2, 'luc', '']].forEach(([t, a, n, k, s], i) => { const y = 36 + i * 34; d.text(206, y + 17, t, { size: 13, anchor: 'end' }); d.bar(X + a * S, y + 2, n * S, 22, k); if (s) d.text(X + n * S + 12, y + 17, s, nho()); });
  },
};
F['ch23-nam-loi'] = {
  cap: 'Năm lớp lỗi kinh điển bị chặn ở đâu. Trong C, cả năm đều có thể đi lọt tới production.',
  draw(d) {
    d.size(760, 258);
    const C = [250, 420, 590];
    [['Lúc biên dịch', 'luc'], ['Lúc chạy, có kiểm soát', 'vang'], ['C: lọt tới production', 'do']].forEach(([t, k], i) => d.text(C[i] + 75, 22, t, mid({ bold: true, kind: k })));
    [['Dùng sau khi giải phóng', 'E0505, E0382', 0], ['Data race', 'E0277, E0499', 0], ['Con trỏ null', 'phải mở Option', 0], ['Đọc, ghi quá biên', 'None hoặc panic', 1], ['Tràn số khi cấp phát', 'None hoặc panic', 1]].forEach(([t, s, c], i) => { const y = 36 + i * 44; d.text(10, y + 23, t, { size: 13, bold: true }); if (c) d.line(250, y + 18, 420, y + 18, 'giay', true); d.box(C[c], y, 150, 36, s, c ? 'vang' : 'luc', { size: 12.5, plain: true }); d.box(C[2], y, 150, 36, 'lỗ hổng âm thầm', 'do', { size: 12.5, plain: true }); });
  },
};
F['ch23-quyet-dinh'] = {
  cap: 'Có nên chuyển không? Ba trong bốn nhánh không dẫn tới "viết lại".',
  draw(d) {
    d.size(760, 282);
    const q = [['Có nỗi đau đo được?', 'không', 'Để yên', 'code cũ ổn định là tài sản', 'giay'], ['Ngôn ngữ hiện tại sửa được?', 'được', 'Sửa tại chỗ', 'rẻ nhất, nhanh nhất', 'giay'], ['Có ranh giới nhỏ để cắt ra?', 'chưa', 'Tạo ranh giới trước', 'giao diện C, API mạng, module', 'vang']]; let p;
    q.forEach(([t, l, r, s, k], i) => { const y = 10 + i * 70, b = d.box(10, y, 272, 48, t, 'giay', { shape: 'pill', size: 13.5 }), c = d.box(392, y, 340, 48, [r, s], k, { size: 13.5 }); d.arrow(b, c, { label: l }); if (p) d.arrow(p, b, { from: 'b', to: 't', label: i === 1 ? 'có' : 'không' }); p = b; });
    const e = d.box(10, 220, 722, 50, ['Viết một lát cắt bằng Rust, chạy song song, so từng kết quả, rồi mới bật', 'và từ nay code mới ở vùng đó viết bằng Rust'], 'son', { size: 13.5 });
    d.arrow(p, e, { from: 'b', to: 't', tf: 0.188, kind: 'son', straight: true, label: 'có' });
  },
};

// ---- chương 24 ----
F['ch24-gc'] = {
  cap: 'Đi tìm vài đối tượng đã chết giữa hàng triệu đối tượng còn sống. GC phải đi qua tất cả; Rust biết ngay ai vừa bị đẩy ra.',
  draw(d) {
    d.size(760, 240);
    const g = (x0, hot) => { for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) d.box(x0 + c * 27, 44 + r * 27, 22, 22, '', r === 3 && c === 8 ? 'do' : hot ? 'vang' : 'mo'); };
    d.text(14, 26, 'GC: quét mọi đối tượng còn sống', { size: 13.5, bold: true, kind: 'vang' }); g(14, true); d.text(14, 202, 'công việc tỉ lệ với kích thước cache,', nho()); d.text(14, 220, 'dồn vào một thời điểm', nho());
    d.text(420, 26, 'Rust: giải phóng đúng một ô', { size: 13.5, bold: true, kind: 'luc' }); g(420, false); d.text(420, 202, 'công việc tỉ lệ với số phần tử bị đẩy ra,', nho()); d.text(420, 220, 'trả ngay tại chỗ, từng chút một', nho());
  },
};
const lru = (d, slots, list, note, hot) => {
  d.size(760, 208);
  d.text(10, 34, 'HashMap', { ...M, bold: true }); d.fields(10, 44, 130, '', slots.map((k, i) => [k, String(i)]), 'muc', { lw: 70, rh: 26 });
  d.text(220, 34, 'Vec<Nut>: ô nhớ không bao giờ dời chỗ', { size: 13, bold: true });
  slots.forEach((k, i) => d.box(220 + i * 130, 48, 96, 42, [k, `ô số ${i}`], hot === i ? 'son' : 'giay', { size: 14, sub: 11 }));
  d.text(10, 172, 'thứ tự dùng', { size: 13, bold: true }); d.text(150, 172, 'mới nhất', nho({ size: 11.5 })); d.text(590, 172, 'cũ nhất', nho({ size: 11.5 }));
  list.forEach((k, i) => { d.box(220 + i * 130, 148, 96, 38, `${k}, ô ${slots.indexOf(k)}`, i === 0 ? 'luc' : i === list.length - 1 ? 'do' : 'giay', { size: 13 }); if (i) d.arrow([186 + i * 130, 167], [220 + i * 130, 167], { both: true }); });
  d.text(600, 74, note, { size: 12.5, kind: 'son' });
};
F['ch24-lru'] = {
  cap: 'Cache LRU ba ô, dùng "arena cộng chỉ số". Chỉ các con số `truoc` và `sau` thay đổi; dữ liệu nằm yên.',
  steps: [
    { cap: 'Đã ghi A, B, C. C mới nhất, A cũ nhất.', draw(d) { lru(d, ['A', 'B', 'C'], ['C', 'B', 'A'], ''); } },
    { cap: 'Đọc A: gỡ A khỏi cuối danh sách, đặt lên đầu. Chỉ vài phép gán số nguyên.', draw(d) { lru(d, ['A', 'B', 'C'], ['A', 'C', 'B'], 'A vừa được dùng', 0); } },
    { cap: 'Ghi D khi cache đầy: B cũ nhất nên bị thay. D dùng lại đúng ô số 1, không cấp phát gì.', draw(d) { lru(d, ['A', 'D', 'C'], ['D', 'A', 'C'], 'ghi đè tại chỗ', 1); } },
  ],
};
F['ch24-manh'] = {
  cap: 'Tám luồng cùng dùng một cache, theo output của lời giải bài 2. Cùng một cấu trúc dữ liệu, chỉ khác số khóa. Đơn vị: triệu thao tác mỗi giây.',
  draw(d) { d.size(760, 160); d.hbars(10, 6, 740, [['1 khóa', 3.3, '3,3', 'do'], ['4 mảnh', 8.6, '8,6', 'vang'], ['16 mảnh', 22.7, '22,7', 'muc'], ['64 mảnh', 38.7, '38,7', 'luc']], { lw: 90, tail: 60, rh: 37 }); },
};
F['ch24-pingora'] = {
  cap: 'Vì sao Cloudflare thay kiến trúc. Trong NGINX mỗi tiến trình giữ kết nối riêng; trong Pingora mọi luồng dùng chung một kho.',
  draw(d) {
    d.size(760, 280);
    d.group(6, 8, 366, 264, 'NGINX: nhiều tiến trình', 'vang');
    R3.forEach((i) => { const x = 22 + i * 116, w = d.box(x, 42, 102, 40, `worker ${i + 1}`, 'giay', { size: 13 }), p = d.box(x, 112, 102, 52, ['kho riêng', i === 1 ? '3 rảnh' : 'trống'], i === 1 ? 'luc' : 'mo', { size: 13 }); d.arrow(w, p); });
    const o = d.box(100, 218, 178, 42, 'máy chủ gốc', 'giay', { size: 13 }); d.arrow([73, 164], [73, 239], { kind: 'do', plain: true }); d.arrow([73, 239], o, { to: 'l', kind: 'do' }); d.text(84, 188, 'worker 1 phải bắt tay TCP và TLS lại,', { size: 12, kind: 'do' }); d.text(84, 205, 'dù worker 2 đang có kết nối rảnh', { size: 12, kind: 'do' });
    d.group(388, 8, 366, 264, 'Pingora: nhiều luồng', 'luc'); const p = d.box(420, 112, 302, 52, ['Kho kết nối dùng chung', 'mọi luồng đều lấy được, có khóa bảo vệ'], 'son', { size: 13.5 });
    R3.forEach((i) => { const w = d.box(404 + i * 116, 42, 102, 40, `luồng ${i + 1}`, 'muc', { size: 13 }); d.arrow(w, p, { from: 'b', to: 't', tf: 0.12 + i * 0.38, straight: true, kind: 'muc' }); });
    const q = d.box(482, 218, 178, 42, 'máy chủ gốc', 'giay', { size: 13 }); d.arrow(p, q, { kind: 'luc', label: 'dùng lại kết nối cũ' });
  },
};
F['ch24-proxy'] = {
  cap: 'Một yêu cầu đi qua `mini_proxy`. Mỗi kết nối là một tác vụ async; hàng nghìn đường như thế này chạy trên vài luồng.',
  draw(d) { d.size(760, 340); d.seq([['Client', 'giay'], ['Proxy (một tác vụ)', 'son'], ['Backend', 'muc']], [[0, 1, 'kết nối, accept()', {}], [1, 2, 'mở kết nối tới upstream', { kind: 'son' }], [0, 1, 'yêu cầu', { kind: 'luc' }], [1, 2, 'copy_bidirectional', { kind: 'luc', mono: true }], [2, 1, 'phản hồi', { kind: 'vang' }], [1, 0, 'copy_bidirectional', { kind: 'vang', mono: true }]], { bw: 150, step: 44 }); },
};
F['ch24-duoi'] = {
  cap: 'Xác suất gặp ít nhất một lời gọi chậm, khi mỗi dịch vụ chậm ở 1% số yêu cầu. Tính theo công thức ở trên.',
  draw(d) { d.size(760, 158); d.hbars(10, 6, 740, [[1, 'muc'], [10, 'muc'], [50, 'vang'], [100, 'do']].map(([n, k]) => { const v = (1 - 0.99 ** n) * 100; return [`gọi ${n} dịch vụ`, v, v.toFixed(n === 1 ? 0 : 1).replace('.', ',') + '%', k]; }), { lw: 130, tail: 60, max: 100, rh: 37 }); },
};

// ---- chương 25 ----
F['ch25-moc'] = {
  cap: 'Rust đi vào những nơi từng chỉ có C và C++.',
  draw(d) { d.size(760, 290); d.timeline([['2018', 'Firecracker', 'AWS mở mã nguồn microVM'], ['2021', 'Android 12', 'Rust được dùng trong AOSP', 'luc'], ['12/2022', 'Linux 6.1', 'hạ tầng Rust vào nhân', 'son'], ['2023', 'Nhân Windows', 'một phần GDI viết lại', 'muc'], ['2025', 'fish 4.0', 'thay hết C++, sau khoảng hai năm'], ['Cuối 2025', 'Hết thử nghiệm', 'Rust trong nhân Linux, theo LWN', 'son']], { y: 146 }); },
};
const sung = (d, k) => {
  d.size(760, 178); d.box(10, 12, 740, 36, 'Giao diện C, không đổi suốt quá trình', 'vang', { size: 13.5 });
  ['ISO 8583', 'kiểm chữ ký', 'đọc thẻ', 'nhật ký'].forEach((t, i) => { const b = d.box(10 + i * 188, 84, 176, 56, [t, i < k ? 'Rust' : 'C'], i < k ? 'son' : 'giay', { size: 13.5 }); d.arrow([98 + i * 188, 48], b, { to: 't', kind: i < k ? 'son' : 'giay' }); });
  d.text(10, 168, k === 0 ? 'Trước tiên: viết test ở mức giao diện, để mọi bước sau có đáp án.' : k === 4 ? 'Chỉ bây giờ mới nên nghĩ tới việc thiết kế lại chính giao diện.' : 'Phát hành được ở mọi bước; hỏng thì quay lui đúng một module.', nho());
};
F['ch25-thay-dan'] = {
  cap: 'Thay ruột, giữ vỏ. Ở mọi thời điểm, hệ thống đều chạy được và phát hành được.',
  steps: [
    { cap: 'Trước khi đụng vào bất cứ thứ gì.', draw(d) { sung(d, 0); } },
    { cap: 'Thay module rủi ro nhất trước: nơi đọc dữ liệu không tin cậy.', draw(d) { sung(d, 1); } },
    { cap: 'Đi tiếp từng module.', draw(d) { sung(d, 3); } },
    { cap: 'Tấm ván gốc cuối cùng được thay.', draw(d) { sung(d, 4); } },
  ],
};
F['ch25-firecracker'] = {
  cap: 'Firecracker đứng đúng ở ranh giới cách ly. Mọi thứ phía trên vạch đỏ có thể là code của kẻ tấn công.',
  draw(d) {
    d.size(760, 300);
    R3.forEach((i) => { const x = 20 + i * 246, k = i === 1 ? 'do' : 'giay'; d.group(x, 8, 228, 162, `microVM ${i + 1}`, k); d.box(x + 16, 40, 196, 30, i === 1 ? 'code không tin cậy' : 'hàm Lambda của khách', k, { size: 12.5 }); d.box(x + 16, 76, 196, 30, 'nhân Linux khách', 'giay', { size: 12.5 }); d.box(x + 16, 128, 196, 32, 'Firecracker, một tiến trình', 'son', { size: 12.5 }); d.arrow([x + 114, 160], [x + 114, 196], { kind: 'muc' }); });
    d.line(10, 117, 750, 117, 'do', true); d.box(20, 196, 720, 40, 'KVM trong nhân Linux của máy chủ', 'muc', { size: 13.5 }); d.box(20, 250, 720, 38, 'Phần cứng: ảo hóa của CPU', 'giay', { size: 13.5 });
  },
};
F['ch25-tlv'] = {
  cap: 'Gói TLV nói dối về độ dài. Bản C tin con số 65535; bản Rust so nó với số byte thật sự còn lại.',
  draw(d) {
    d.size(760, 220);
    d.cells(20, 34, [{ t: '01', k: 'muc' }, { t: 'FF', k: 'do' }, { t: 'FF', k: 'do' }, { t: '61', k: 'luc' }, { t: '62', k: 'luc' }], { w: 52, h: 42 }); d.text(46, 27, 'kiểu', mid({ size: 11, muted: true })); d.text(124, 27, 'dài: 65535', mid({ size: 11, kind: 'do' })); d.text(228, 94, 'chỉ còn 2 byte', mid({ size: 12, kind: 'luc' }));
    d.cells(290, 34, [...Array(8)].map(() => ({ t: '??', k: 'mo' })), { w: 52, h: 42 }); d.text(498, 27, 'bộ nhớ khác: khóa, mật khẩu, cookie', mid({ size: 12, muted: true }));
    d.arrow([176, 110], [706, 110], { kind: 'do' }); d.text(440, 130, 'C: memcpy(dich, p, 65535) đọc lố, như Heartbleed', mid({ kind: 'do', bold: true }));
    const a = d.box(20, 160, 260, 44, 'con.split_at_checked(65535)', 'giay', M), b = d.box(340, 160, 90, 44, 'None', 'vang', M), c = d.box(490, 160, 250, 44, 'Err(DaiQua { 65535, 2 })', 'luc', M); d.arrow(a, b); d.arrow(b, c, { kind: 'luc' });
  },
};

// ---- chương 26 ----
F['ch26-ci'] = {
  cap: 'Pipeline của Vy trước và sau, theo lời kể trong chương.',
  draw(d) {
    d.size(760, 150); const X = 70, S = 2.75;
    const row = (y, t, ps) => { d.text(10, y + 23, t, { size: 13.5, bold: true }); let x = X; ps.forEach(([s, n, k]) => { const w = s * S; d.box(x, y, w, 36, n || '', k, { size: 12 }); x += w; }); return x; };
    row(10, 'Trước', [[120, 'pip, 2 phút', 'do'], [90, 'Flake8, isort, Black, 90 giây', 'vang'], [30, 'còn lại', 'giay']]); const x = row(64, 'Sau', [[10, '', 'luc'], [2, '', 'luc'], [30, 'còn lại', 'giay']]); d.text(x + 14, 87, 'uv khoảng 10 giây, Ruff dưới 1 giây', { size: 12.5, kind: 'luc', bold: true });
    [0, 60, 120, 180, 240].forEach((s) => d.text(X + s * S, 132, s ? `${s / 60} phút` : '0', mid({ size: 11.5, muted: true })));
  },
};
F['ch26-mot-luot'] = {
  cap: 'Nhanh hơn nhờ kiến trúc, không chỉ nhờ ngôn ngữ. Đọc và phân tích file một lần, rồi hỏi mọi luật trên cùng một cây.',
  draw(d) {
    d.size(760, 240);
    d.group(6, 8, 366, 224, 'Mỗi công cụ một lượt', 'vang');
    ['Flake8', 'isort', 'Black'].forEach((t, i) => { let p, x = 26; [['đọc', 58], ['phân tích', 86], [t, 80]].forEach(([n, w], j) => { const b = d.box(x, 46 + i * 60, w, 40, n, j === 2 ? 'vang' : 'giay', { size: 12 }); if (p) d.arrow(p, b); p = b; x += w + 34; }); });
    d.group(388, 8, 366, 224, 'Ruff: một lượt', 'luc'); const a = d.box(402, 104, 54, 44, 'đọc', 'giay', { size: 12 }), b = d.box(482, 104, 88, 44, ['phân tích', 'một cây'], 'giay', { size: 12, sub: 11 }); d.arrow(a, b);
    ['luật E501', 'luật F401', 'luật I001', 'hàng trăm luật'].forEach((t, i) => d.arrow(b, d.box(622, 42 + i * 47, 120, 34, t, 'luc', { size: 12 }), { from: 'r', to: 'l', kind: 'luc' }));
  },
};
F['ch26-kien-truc'] = {
  cap: 'Kiến trúc của một linter kiểu Ruff. Cả đường ống chạy song song theo từng file; file không đổi thì đi đường tắt qua cache.',
  draw(d) {
    d.size(760, 282);
    const f = d.box(8, 30, 108, 56, ['file .py', 'nội dung'], 'giay', { shape: 'doc', ...H }), h = d.box(168, 18, 150, 80, 'Đã có trong cache?', 'giay', { shape: 'diamond', size: 12 }); d.arrow(f, h);
    d.group(8, 126, 744, 100, '', 'son'); d.text(330, 146, 'Rayon: mỗi file một việc, chia cho mọi nhân CPU', { size: 12.5, bold: true, kind: 'son' });
    const s = [['Lexer', 'token là cặp vị trí', 'muc'], ['Parser', 'cây trong arena', 'muc'], ['Một lượt duyệt', 'mọi luật đang bật', 'son'], ['Chẩn đoán', 'kèm bản sửa', 'luc']].map(([a, b, k], i) => d.box(24 + i * 186, 158, 152, 54, [a, b], k, { size: 13.5 })); s.slice(1).forEach((q, i) => d.arrow(s[i], q, { kind: 'muc' }));
    d.arrow(h, s[0], { from: 'b', to: 't', kind: 'muc', label: 'chưa', mid: 112, lx: 170, ly: 112 }); const o = d.box(578, 30, 162, 56, ['Báo cáo', 'đúng thứ tự file'], 'luc', { size: 14 }); d.arrow(h, o, { from: 'r', to: 'l', kind: 'luc', label: 'có: dùng lại kết quả cũ' }); d.arrow([700, 158], [700, 86], { kind: 'luc' });
    const c = d.box(290, 242, 210, 34, 'cache: hash nội dung, lỗi', 'giay', { size: 12.5 }); d.arrow(s[3], c, { from: 'b', to: 'r', dash: true });
  },
};

// ---- chương 27 ----
const ws = (d, rows, them) => {
  d.size(760, 190);
  rows.forEach(([t, run, n, k], i) => { const y = 10 + i * 46; d.text(10, y + 24, t, { size: 13, bold: true }); d.box(84, y, 160, 36, run, k, { size: 12.5, plain: true }); if (n) { d.text(262, y + 23, 'hàng', nho({ size: 11.5 })); for (let j = 0; j < n; j++) d.box(306 + j * 66, y, 60, 36, 'nặng', 'vang', { size: 12, plain: true }); } else d.text(262, y + 23, 'hàng trống', nho({ size: 11.5 })); });
  if (them) them();
};
F['ch27-trom'] = {
  cap: 'Work stealing với ảnh Mandelbrot. Phần giữa của ảnh nặng hơn hẳn, nhưng không luồng nào phải ngồi chờ.',
  steps: [
    { cap: 'Ảnh được chia thành bốn dải. Luồng 2 nhận phần nặng, và chia tiếp thành khối nhỏ trong hàng của mình.', draw(d) { ws(d, [['Luồng 1', 'dải trên, nhẹ', 0, 'luc'], ['Luồng 2', 'khối nặng', 4, 'son'], ['Luồng 3', 'dải dưới, nhẹ', 0, 'luc'], ['Luồng 4', 'dải cuối, nhẹ', 0, 'luc']]); } },
    { cap: 'Luồng 1 xong sớm. Hàng của nó trống, nên nó sang lấy khối ở đầu xa của luồng 2.', draw(d) { ws(d, [['Luồng 1', 'khối vừa trộm', 0, 'vang'], ['Luồng 2', 'khối nặng', 3, 'son'], ['Luồng 3', 'dải dưới, nhẹ', 0, 'luc'], ['Luồng 4', 'dải cuối, nhẹ', 0, 'luc']], () => { d.box(504, 56, 60, 36, '', 'mo'); d.arrow([534, 56], [340, 28], { kind: 'vang', via: [[534, 28]], label: 'trộm khối lớn nhất', lx: 440, ly: 28 }); }); } },
    { cap: 'Luồng 3 và 4 cũng tới. Việc nặng giờ được chia đều, không ai phải đoán trước.', draw(d) { ws(d, [['Luồng 1', 'khối nặng', 0, 'vang'], ['Luồng 2', 'khối nặng', 1, 'son'], ['Luồng 3', 'khối nặng', 0, 'vang'], ['Luồng 4', 'khối nặng', 0, 'vang']], () => d.text(420, 124, 'bốn luồng cùng bận', { size: 13, kind: 'luc', bold: true })); } },
  ],
};
F['ch27-amdahl'] = {
  cap: 'Định luật Amdahl. Với 10% việc tuần tự, nghìn nhân cũng không vượt nổi 10 lần. Tính theo công thức 1 / (s + (1 − s) / n), với s là phần tuần tự.',
  draw(d) {
    d.size(760, 290); const X = 60, Y = 246, W = 560, K = 9, x = (i) => X + (W * i) / 10, y = (v) => Y - K * v;
    [0, 5, 10, 15, 20].forEach((v) => { d.line(X, y(v), X + W, y(v), v ? 'mo' : 'giay', !!v); d.text(X - 10, y(v) + 4, v ? `${v}x` : '0', { size: 12, anchor: 'end', muted: true }); });
    for (let i = 0; i <= 10; i += 2) d.text(x(i), Y + 20, String(2 ** i), mid({ size: 12, muted: true })); d.text(X + W / 2, Y + 38, 'số nhân', mid({ muted: true }));
    [[0.05, 'luc'], [0.1, 'son'], [0.25, 'muc']].forEach(([s, k]) => { const f = (i) => 1 / (s + (1 - s) / 2 ** i); for (let i = 0; i < 10; i += 0.25) d.line(x(i), y(f(i)), x(i + 0.25), y(f(i + 0.25)), k); d.text(X + W + 8, y(f(10)) + 4, `${s * 100}% tuần tự`, { size: 12.5, bold: true, kind: k }); });
  },
};
F['ch27-false-sharing'] = {
  cap: 'False sharing. Bốn luồng ghi bốn biến khác nhau, nhưng phần cứng chỉ biết chuyển nguyên cả cache line. Số đo lấy từ output của lời giải.',
  draw(d) {
    d.size(760, 226);
    d.text(10, 22, 'Chung một cache line: 369 ms', { size: 13.5, bold: true, kind: 'do' }); R4.forEach((i) => d.arrow(d.box(13 + i * 81, 36, 70, 32, `nhân ${i + 1}`, 'muc', { size: 12 }), [48 + i * 81, 134], { from: 'b', kind: 'do' })); d.group(6, 122, 340, 60, '', 'do'); d.cells(14, 134, R4.map((i) => ({ t: `đếm ${i + 1}`, k: 'do' })), { w: 81, h: 36, size: 12 }); d.text(10, 206, 'line nhảy qua lại giữa bốn nhân', nho());
    d.text(400, 22, 'Mỗi bộ đếm một line: 61 ms', { size: 13.5, bold: true, kind: 'luc' }); R4.forEach((i) => { const x = 396 + i * 90, n = d.box(x + 5, 36, 70, 32, `nhân ${i + 1}`, 'muc', { size: 12 }); d.group(x, 122, 80, 60, '', 'luc'); d.box(x + 7, 134, 66, 36, `đếm ${i + 1}`, 'luc', { mono: true, size: 12, plain: true }); d.arrow(n, [x + 40, 134], { from: 'b', kind: 'luc' }); }); d.text(400, 206, 'tốn thêm chỗ, đổi lấy sự yên tĩnh', nho());
  },
};

module.exports = F;

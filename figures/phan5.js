// Hình của Phần 5 và Phần 6 (chương 28–32). Cách vẽ: xem publisher/engine/svg.js.
'use strict';
const F = {};
const mid = (o = {}) => ({ anchor: 'middle', size: 12.5, ...o });
const nho = (o = {}) => ({ size: 12.5, muted: true, ...o });
const M = { mono: true, size: 13 };
const R3 = [0, 1, 2], R4 = [0, 1, 2, 3], R8 = [...Array(8).keys()];

// ---- chương 28 ----
F['ch28-cpu-gpu'] = {
  cap: 'Cùng một diện tích chip, hai cách tiêu. CPU dành phần lớn cho bộ đệm và điều khiển; GPU dành phần lớn cho đơn vị tính. Hình minh họa tỉ lệ, không theo con chip cụ thể nào.',
  draw(d) {
    d.size(760, 270);
    d.group(6, 8, 366, 254, 'CPU: ít nhân, nhân nào cũng giỏi', 'muc');
    R4.forEach((i) => { const x = 22 + (i % 2) * 170, y = 40 + Math.floor(i / 2) * 78; d.box(x, y, 78, 66, 'Điều khiển', 'vang', { size: 12, plain: true }); d.box(x + 82, y, 76, 66, 'Tính toán', 'luc', { size: 12, plain: true }); });
    d.box(22, 200, 328, 46, 'Bộ đệm lớn', 'muc', { size: 13.5 });
    d.group(388, 8, 366, 254, 'GPU: rất nhiều đơn vị tính đơn giản', 'luc');
    for (let r = 0; r < 6; r++) { const y = 40 + r * 26; d.box(402, y, 18, 20, '', 'vang'); d.box(424, y, 24, 20, '', 'muc'); for (let c = 0; c < 12; c++) d.box(454 + c * 24, y, 20, 20, '', 'luc'); }
    d.box(402, 200, 336, 46, 'Bộ đệm nhỏ, băng thông RAM rất rộng', 'muc', { size: 13.5 });
  },
};
F['ch28-che-do-tre'] = {
  cap: 'GPU che độ trễ bộ nhớ. Warp này chờ RAM thì warp khác chạy, nên đơn vị tính gần như không nghỉ. Chỉ có một warp thì nó ngồi chơi gần hết thời gian.',
  draw(d) {
    d.size(760, 264); const X = 120, W = 72;
    d.text(10, 22, 'Một warp', { size: 13.5, bold: true, kind: 'do' }); d.box(X, 32, W, 28, 'tính', 'luc', { size: 12, plain: true }); d.box(X + W, 32, W * 5, 28, 'chờ bộ nhớ, cả đơn vị tính đứng không', 'mo', { size: 12, plain: true }); d.box(X + W * 6, 32, W, 28, 'tính', 'luc', { size: 12, plain: true });
    d.text(10, 96, 'Sáu warp xen kẽ', { size: 13.5, bold: true, kind: 'luc' });
    for (let i = 0; i < 6; i++) { const y = 106 + i * 21; d.text(X - 12, y + 13, `warp ${i + 1}`, { size: 11.5, anchor: 'end', muted: true }); d.bar(X + i * W, y, W, 16, 'luc'); d.line(X + (i + 1) * W, y + 8, X + W * 7, y + 8, 'mo', true); if (i) d.line(X, y + 8, X + i * W, y + 8, 'mo', true); }
    d.bar(X + 6 * W, 106, W, 16, 'luc');
    d.text(10, 254, 'đơn vị tính', { size: 12, bold: true }); d.box(X, 238, W * 7, 22, 'luôn có việc', 'luc', { size: 12, plain: true });
  },
};
const simt = (d, then, els) => {
  d.size(760, 176); const v = [3, -1, 4, -5, 9, -2, 6, -8];
  d.text(10, 45, 'x của mỗi luồng', { size: 13, bold: true }); d.text(10, 101, 'if x > 0', M); d.text(10, 149, 'else', M);
  v.forEach((x, i) => { const px = 170 + i * 72; d.box(px, 24, 60, 32, String(x), 'giay', { mono: true, size: 13, plain: true }); d.box(px, 80, 60, 32, then ? (x > 0 ? 'chạy' : 'tắt') : '', then && x > 0 ? 'luc' : 'mo', { size: 12.5, plain: true }); d.box(px, 128, 60, 32, els ? (x > 0 ? 'tắt' : 'chạy') : '', els && x <= 0 ? 'son' : 'mo', { size: 12.5, plain: true }); });
};
F['ch28-phan-ky'] = {
  cap: 'Divergence trong một nhóm tám luồng. Cả nhóm chỉ có một con trỏ lệnh, nên gặp hai nhánh thì phải đi cả hai, lần lượt.',
  steps: [
    { cap: 'Tám luồng, mỗi luồng một giá trị x, cùng đi tới câu lệnh if.', draw(d) { simt(d, 0, 0); } },
    { cap: 'Lượt một: chạy nhánh if. Bốn luồng có x âm bị tắt, nhưng vẫn phải chờ.', draw(d) { simt(d, 1, 0); } },
    { cap: 'Lượt hai: chạy nhánh else. Giờ tới bốn luồng kia chờ. Tổng thời gian là cả hai nhánh cộng lại.', draw(d) { simt(d, 1, 1); } },
  ],
};
F['ch28-phan-cap'] = {
  cap: 'Ba cấp công việc và nơi mỗi cấp để dữ liệu. Trong một workgroup thì chia sẻ và chờ nhau được; khác workgroup thì không.',
  draw(d) {
    d.size(760, 300); d.group(6, 8, 748, 226, 'Dispatch: lưới các workgroup', 'giay');
    R3.forEach((i) => { const x = 22 + i * 244, k = i === 1 ? 'son' : 'muc'; d.group(x, 40, 228, 182, i === 2 ? 'workgroup n' : `workgroup ${i}`, k); R8.forEach((j) => d.box(x + 14 + (j % 4) * 51, 72 + Math.floor(j / 4) * 40, 46, 32, String(j), 'giay', { size: 12, plain: true })); d.box(x + 14, 164, 200, 42, 'bộ nhớ workgroup', k, { size: 13 }); });
    d.box(6, 250, 748, 40, 'Storage buffer (bộ nhớ global): mọi invocation đều thấy, nhưng xa', 'vang', { size: 13.5 });
    R3.forEach((i) => d.arrow([136 + i * 244, 206], [136 + i * 244, 250], { both: true }));
  },
};
F['ch28-bo-nho'] = {
  cap: 'Càng xuống dưới càng rộng và càng xa. Ba quy tắc vàng ở trên đều nói một điều: giữ dữ liệu ở bậc cao nhất có thể.',
  draw(d) {
    d.size(760, 286); const t = [['Thanh ghi', 'của riêng một luồng', 'luc', 220], ['Bộ nhớ workgroup', 'vài chục tới vài trăm KB, trên chip', 'muc', 320], ['Bộ nhớ global', 'nhiều GB, trễ hàng trăm chu kỳ', 'vang', 420], ['RAM của máy chủ', 'đi qua PCIe nếu là GPU rời', 'do', 520]];
    t.forEach(([a, b, k, w], i) => { const y = 8 + i * 70; d.box(280 - w / 2, y, w, 50, [a, b], k, { size: 14 }); if (i) d.arrow([280, y - 20], [280, y], { both: true }); });
    ['giữ giá trị hay dùng ở đây', 'cả nhóm nạp chung một lần', 'đọc những ô liền nhau', 'càng ít lượt chép càng tốt'].forEach((s, i) => d.text(552, 38 + i * 70, s, nho({ size: 12 })));
  },
};
F['ch28-duong-di'] = {
  cap: 'Bản đồ các con đường từ Rust tới GPU. Sách đi đường đầu tiên vì nó tới được mọi chiếc máy.',
  draw(d) {
    d.size(760, 318);
    d.text(110, 18, 'Viết bằng', mid({ bold: true })); d.text(370, 18, 'Đi qua', mid({ bold: true })); d.text(640, 18, 'Tới', mid({ bold: true }));
    const L = [['wgpu + WGSL', 'chương 29, 31', 'son'], ['rust-gpu', 'kernel bằng Rust', 'giay'], ['CubeCL, Burn', 'kernel bằng Rust', 'giay'], ['cudarc', 'kernel CUDA C++', 'giay'], ['Rust-CUDA, nvptx', 'kernel bằng Rust', 'giay']].map(([a, b, k], i) => d.box(10, 32 + i * 57, 200, 46, [a, b], k, { size: 13.5 }));
    const A = [['Vulkan, DX12, Metal, GL', 'muc', 46], ['ROCm', 'muc', 146], ['CUDA', 'luc', 246]].map(([t, k, y]) => d.box(285, y, 170, 44, t, k, { size: 13 }));
    const G = [['Intel, Apple, di động', 'giay', 32], ['AMD', 'giay', 118], ['NVIDIA', 'giay', 246]].map(([t, k, y]) => d.box(550, y, 190, 44, t, k, { size: 13.5 }));
    const S = { straight: true, from: 'r', to: 'l' };
    d.arrow(L[0], A[0], { ...S, kind: 'son' }); d.arrow(L[1], A[0], { ...S, tf: 0.75 }); d.arrow(L[2], A[0], { ...S, ff: 0.2, tf: 0.95 }); d.arrow(L[2], A[1], S); d.arrow(L[2], A[2], { ...S, ff: 0.8, tf: 0.1 }); d.arrow(L[3], A[2], { ...S, kind: 'luc', tf: 0.4 }); d.arrow(L[4], A[2], { ...S, kind: 'luc', tf: 0.8 });
    d.arrow(A[0], G[0], { ...S, kind: 'son', ff: 0.3 }); d.arrow(A[0], G[1], { ...S, kind: 'son', ff: 0.6, tf: 0.3 }); d.arrow(A[0], G[2], { ...S, kind: 'son', ff: 0.9, tf: 0.2 }); d.arrow(A[1], G[1], { ...S, tf: 0.75 }); d.arrow(A[2], G[2], { ...S, kind: 'luc', tf: 0.6 });
  },
};

// ---- chương 29 ----
F['ch29-bay-buoc'] = {
  cap: 'Một lần tính trên GPU, nhìn theo thời gian. `submit` trả về ngay; CPU chỉ thật sự đứng chờ ở `poll`.',
  draw(d) {
    d.size(760, 452);
    d.seq([['Chương trình Rust', 'son'], ['Hàng đợi (queue)', 'giay'], ['GPU', 'luc']], [[0, 2, '1. chọn adapter, mở device', {}], [0, 2, '2. tạo buffer, chép dữ liệu lên', {}], [0, 2, '3, 4. dịch WGSL, dựng pipeline', {}], [0, 2, '5. gắn buffer vào binding', {}], [0, 1, '6. submit', { kind: 'son', mono: true }], [1, 2, 'dispatch', { kind: 'luc', mono: true }], [0, 1, '7. map_async, poll', { kind: 'son', mono: true }], [2, 0, 'kết quả về buffer staging', { kind: 'luc' }]], { bw: 170, step: 45 });
  },
};
F['ch29-chia-viec'] = {
  cap: '1000 phần tử, mỗi workgroup 256 luồng. Phải gửi bốn workgroup, và 24 luồng cuối không có việc gì để làm.',
  draw(d) {
    d.size(760, 168);
    R4.forEach((i) => { const x = 12 + i * 186; d.group(x, 10, 176, 92, `workgroup ${i}`, i === 3 ? 'vang' : 'muc'); if (i < 3) d.box(x + 12, 44, 152, 42, `${i * 256} tới ${i * 256 + 255}`, 'muc', { ...M, plain: true }); else { d.box(x + 12, 44, 104, 42, '768 tới 999', 'muc', { mono: true, size: 12, plain: true }); d.box(x + 120, 44, 44, 42, 'thừa', 'do', { size: 12, plain: true }); } });
    d.text(12, 130, '1000.div_ceil(256) = 4', M); d.text(12, 154, 'if (i < arrayLength(&out))', M); d.text(250, 154, 'giữ cho 24 luồng thừa không ghi lung tung', nho());
  },
};
const grid = (d, x, y, n, s, f) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) d.box(x + c * s, y + r * s, s - 3, s - 3, '', f(r, c)); };
const tile = (d, t, pha) => {
  d.size(760, 262); const s = 22, Y = 40;
  d.text(88, 24, 'A (global)', mid({ bold: true })); grid(d, 0, Y, 8, s, (r, c) => (r >= 2 && r < 4 && c >= 2 * t && c < 2 * t + 2 ? 'son' : r >= 2 && r < 4 ? 'giay' : 'mo'));
  d.text(290, 24, 'B (global)', mid({ bold: true })); grid(d, 202, Y, 8, s, (r, c) => (c >= 4 && c < 6 && r >= 2 * t && r < 2 * t + 2 ? 'muc' : c >= 4 && c < 6 ? 'giay' : 'mo'));
  d.text(672, 24, 'C', mid({ bold: true })); grid(d, 584, Y, 8, s, (r, c) => (r >= 2 && r < 4 && c >= 4 && c < 6 ? 'luc' : 'mo'));
  d.group(404, Y, 156, 173, 'workgroup', pha ? 'luc' : 'vang'); grid(d, 420, 82, 2, 28, () => (pha < 0 ? 'mo' : 'son')); grid(d, 490, 82, 2, 28, () => (pha < 0 ? 'mo' : 'muc')); d.text(482, 162, pha === 0 ? 'nạp, rồi rào' : 'nhân, cộng dồn,', mid()); d.text(482, 180, pha === 0 ? 'chờ cả nhóm' : 'rồi lại rào', mid());
  d.text(0, 246, pha === 0 ? 'Mỗi luồng chỉ đọc đúng một ô của A và một ô của B từ bộ nhớ xa.' : 'Mọi phép nhân đọc từ bộ nhớ workgroup. Không lần nào phải ra bộ nhớ xa.', nho());
};
F['ch29-tiled'] = {
  cap: 'Kernel `tiled`, thu nhỏ còn ma trận 8 × 8 và khối 2 × 2. Bốn luồng của một workgroup cùng lo một khối của C.',
  steps: [
    { cap: 'Vòng 1, nạp. Bốn luồng góp nhau một khối của A và một khối của B.', draw(d) { tile(d, 0, 0); } },
    { cap: 'Vòng 1, tính. Cả bốn luồng dùng lại những số vừa nạp.', draw(d) { tile(d, 0, 1); } },
    { cap: 'Vòng 2. Khối của A trượt sang phải, khối của B trượt xuống dưới.', draw(d) { tile(d, 1, 0); } },
    { cap: 'Vòng cuối. Đi hết hàng và cột thì khối của C cũng xong.', draw(d) { tile(d, 3, 1); } },
  ],
};
F['ch29-matmul'] = {
  cap: 'Nhân hai ma trận 1024 × 1024, theo output ở trên. Thời gian GPU gồm cả dựng pipeline và chép kết quả về. Đơn vị: mili giây, càng ngắn càng tốt.',
  draw(d) { d.size(760, 124); d.hbars(10, 6, 740, [['CPU, 1 luồng', 121.37, '121,4', 'do'], ['GPU naive', 27.99, '28,0', 'vang'], ['GPU tiled', 20.35, '20,4', 'luc']], { lw: 120, tail: 70, rh: 37 }); },
};
F['ch29-naga'] = {
  cap: 'Một shader WGSL đi tới mọi loại GPU. Chính naga, viết bằng Rust, làm phần dịch.',
  draw(d) {
    d.size(760, 248); const w = d.box(8, 102, 96, 44, 'WGSL', 'son', { size: 14 }), n = d.box(146, 98, 108, 52, ['naga', 'kiểm tra, dịch'], 'muc', { size: 14 }); d.arrow(w, n, { kind: 'son' });
    [['SPIR-V', 'Vulkan', 'Windows, Linux, Android'], ['MSL', 'Metal', 'macOS, iOS'], ['HLSL', 'DXC, DirectX 12', 'Windows'], ['GLSL', 'OpenGL, WebGL', 'máy cũ, trình duyệt cũ']].forEach(([a, b, c], i) => { const y = 8 + i * 62, p = d.box(322, y, 84, 44, a, 'giay', M), q = d.box(450, y, 290, 44, [b, c], 'luc', { size: 13.5 }); d.arrow(n, p, { from: 'r', to: 'l' }); d.arrow(p, q); });
  },
};

// ---- chương 30 ----
F['ch30-ptx'] = {
  cap: 'Hai tầng mã máy của CUDA. PTX ổn định qua các thế hệ, nên nó là cánh cửa cho mọi ngôn ngữ, trong đó có Rust.',
  draw(d) {
    d.size(760, 240);
    const c = d.box(8, 24, 170, 50, ['CUDA C++', 'nvcc hoặc NVRTC'], 'giay', { size: 14 }), r = d.box(8, 96, 170, 50, ['Rust', 'rustc, target nvptx64'], 'son', { size: 14 }), q = d.box(8, 168, 170, 50, ['Rust-CUDA', 'backend NVVM'], 'son', { size: 14 });
    const p = d.box(284, 84, 170, 74, ['PTX', 'assembly ảo, ổn định', 'qua các thế hệ GPU'], 'vang', { size: 15 }); d.arrow(c, p, { from: 'r', to: 'l' }); d.arrow(r, p, { from: 'r', to: 'l', kind: 'son' }); d.arrow(q, p, { from: 'r', to: 'l', kind: 'son' });
    d.text(518, 22, 'SASS: mã máy thật', { size: 13, bold: true });
    [['sm_75', 'Turing'], ['sm_86', 'Ampere'], ['sm_90', 'Hopper']].forEach(([a, b], i) => { const s = d.box(560, 34 + i * 64, 180, 48, [a, b], 'luc', { mono: 'head', size: 13.5, sub: 12 }); d.arrow(p, s, { from: 'r', to: 'l', kind: 'luc' }); }); d.text(369, 182, 'driver dịch tại chỗ', mid({ muted: true })); d.text(369, 200, 'khi nạp module', mid({ muted: true }));
  },
};
F['ch30-cudarc'] = {
  cap: 'Ba tầng của `cudarc`. Phần lớn code của bạn chỉ nên chạm tầng trên cùng.',
  draw(d) {
    d.size(760, 278); const t = [['Dịch vụ của bạn', 'Rust an toàn, trừ lời gọi launch', 'giay'], ['cudarc::driver (safe)', 'CudaSlice sở hữu bộ nhớ GPU, tự giải phóng', 'luc'], ['result', 'vẫn unsafe, nhưng trả về Result', 'vang'], ['sys', 'khai báo FFI thô, sinh bằng bindgen', 'do'], ['Driver NVIDIA, NVRTC', 'thư viện C, nạp lúc chạy', 'giay']];
    let p; t.forEach(([a, b, k], i) => { const q = d.box(10, 6 + i * 55, 430, 42, [a, b], k, { size: 13.5 }); if (p) d.arrow(p, q); p = q; });
    [['sai kiểu, quên giải phóng: bị chặn ở đây', 82, 'luc'], ['quên kiểm tra mã lỗi: bị chặn ở đây', 137, 'vang'], ['mọi thứ như gọi C', 192, 'do']].forEach(([s, y, k]) => d.text(460, y + 4, s, { size: 12.5, kind: k }));
  },
};
F['ch30-chon'] = {
  cap: 'Chọn con đường nào, theo bảng ở trên.',
  draw(d) {
    d.size(760, 330); const q = [['Chỉ cần chạy mô hình có sẵn?', 'đúng', 'Burn hoặc Candle', 'đừng tự viết kernel', 'luc'], ['Phải chạy trên mọi GPU?', 'đúng', 'wgpu + WGSL', 'hoặc rust-gpu', 'luc'], ['Cần cuBLAS, cuDNN, Tensor Core?', 'cần', 'cudarc', 'kernel CUDA C++ hoặc thư viện', 'son'], ['Một nguồn cho NVIDIA, AMD, Apple?', 'đúng', 'CubeCL', 'macro sinh kernel', 'muc']]; let p;
    q.forEach(([t, l, a, b, k], i) => { const y = 8 + i * 66, n = d.box(10, y, 310, 44, t, 'giay', { shape: 'pill', size: 13 }), r = d.box(420, y, 320, 44, [a, b], k, { size: 13.5 }); d.arrow(n, r, { label: l, kind: k }); if (p) d.arrow(p, n, { from: 'b', to: 't', label: 'không' }); p = n; });
    const e = d.box(10, 278, 310, 42, ['Rust-CUDA', 'toàn bộ là Rust, dự án còn trẻ'], 'vang', { size: 13.5 }); d.arrow(p, e, { from: 'b', to: 't', label: 'không' });
  },
};
F['ch30-an-toan'] = {
  cap: 'Đường biên của sự an toàn. Rust canh bên trái; bên phải vẫn cần test, `compute-sanitizer` và con mắt của người review.',
  draw(d) {
    d.size(760, 252); d.group(6, 8, 322, 236, 'Phía host: trình biên dịch kiểm', 'luc'); ['giải phóng hai lần', 'dùng sau khi giải phóng', 'rò rỉ bộ nhớ GPU', 'sai kiểu phần tử khi chép'].forEach((t, i) => d.box(22, 42 + i * 49, 290, 38, t, 'luc', { size: 13, plain: true }));
    d.group(432, 8, 322, 236, 'Trong kernel: con người kiểm', 'do'); ['ghi ra ngoài biên', 'hai luồng ghi cùng một ô', 'quên rào đồng bộ', 'hiểu sai kiểu tham số'].forEach((t, i) => d.box(448, 42 + i * 49, 290, 38, t, 'do', { size: 13, plain: true }));
    const u = d.box(342, 92, 76, 62, ['unsafe', 'launch'], 'vang', { mono: true, size: 12.5, sub: 12 }); d.arrow([312, 123], u, { to: 'l' }); d.arrow(u, [448, 123], { from: 'r', kind: 'do' });
  },
};

// ---- chương 31 ----
F['ch31-khung-hinh'] = {
  cap: 'Từ phím gõ tới điểm ảnh, trong ngân sách 8,3 ms của một khung hình 120 Hz. Độ dài các ô chỉ minh họa thứ tự, không phải số đo.',
  draw(d) {
    d.size(760, 232); d.group(6, 8, 748, 94, 'CPU: quyết định chữ nào ở đâu', 'muc'); const a = [['Phím gõ', 'sự kiện', 'giay'], ['Cập nhật', 'văn bản, con trỏ', 'muc'], ['Bố cục', 'vị trí từng phần tử', 'muc'], ['Danh sách hình', 'ô, bóng, ký tự', 'son']].map(([t, s, k], i) => d.box(22 + i * 184, 42, 152, 48, [t, s], k, { size: 13.5 })); a.slice(1).forEach((b, i) => d.arrow(a[i], b));
    d.group(6, 128, 748, 94, 'GPU: tô hàng triệu điểm ảnh', 'luc'); const g = [['Màn hình', 'khung hình mới', 'giay'], ['Ghép lớp', 'đúng thứ tự', 'luc'], ['Vẽ theo lô', 'mỗi loại hình một shader', 'luc']].map(([t, s, k], i) => d.box(206 - 184 + i * 250, 162, 196, 48, [t, s], k, { size: 13.5 })); d.arrow(a[3], g[2], { from: 'b', to: 't', kind: 'son', tf: 0.5 }); d.arrow(g[2], g[1], { kind: 'luc' }); d.arrow(g[1], g[0], { kind: 'luc' });
  },
};
F['ch31-atlas'] = {
  cap: 'Vẽ chữ bằng atlas. Mỗi ký tự được tô bằng CPU đúng một lần; sau đó mọi khung hình chỉ gửi một danh sách gọn.',
  draw(d) {
    d.size(760, 226); const c = d.box(8, 60, 136, 56, ['Font hệ thống', 'chạy một lần mỗi ký tự'], 'giay', { size: 13, sub: 11 });
    d.group(200, 10, 168, 156, 'Atlas trên GPU', 'luc'); ['f', 'n', 'm', 'a', 'i', '(', ')', '{', '}'].forEach((t, i) => d.box(216 + (i % 3) * 46, 42 + Math.floor(i / 3) * 38, 42, 34, t, 'luc', { mono: true, size: 14, plain: true })); d.arrow(c, [200, 88], { from: 'r' });
    d.fields(424, 34, 150, 'mỗi khung hình', [['f', '0, 0'], ['n', '8, 0'], ['m', '24, 0'], ['a', '32, 0']], 'son', { lw: 50, rh: 25 }); d.arrow([368, 88], [424, 88], { kind: 'luc' });
    const m = d.box(632, 60, 120, 56, ['fn main()', 'một lần gọi vẽ'], 'muc', { mono: 'head', size: 13.5, sub: 11.5 }); d.arrow([574, 88], m, { to: 'l', kind: 'son' }); d.text(10, 206, 'Danh sách chỉ có vị trí, mã ký tự và màu: vài chục byte cho mỗi chữ, dù chữ to hay nhỏ.', nho());
  },
};
F['ch31-mlp'] = {
  cap: 'Mạng hai lớp trong `gpu_mlp`. Chỉ `x` đi lên và `y` đi về; `hidden` không bao giờ rời GPU.',
  draw(d) {
    d.size(760, 286); d.box(8, 34, 120, 52, ['x', '8192 × 64'], 'giay', { mono: 'head', size: 14, sub: 12 }); d.text(68, 22, 'CPU', mid({ bold: true })); d.box(8, 206, 120, 52, ['y', '8192 × 10'], 'giay', { mono: 'head', size: 14, sub: 12 });
    d.group(176, 8, 576, 270, 'GPU', 'luc'); const gx = d.box(196, 34, 110, 52, ['x', 'storage'], 'muc', { mono: 'head', size: 14, sub: 12 }), l1 = d.box(368, 34, 140, 52, ['dense', 'lớp 1, có ReLU'], 'son', { mono: 'head', size: 14, sub: 12 }), w1 = d.box(580, 34, 156, 52, ['w1, b1', 'nạp một lần'], 'vang', { mono: 'head', size: 14, sub: 12 });
    const h = d.box(368, 118, 140, 52, ['hidden', '8192 × 256'], 'muc', { mono: 'head', size: 14, sub: 12 }), l2 = d.box(368, 206, 140, 52, ['dense', 'lớp 2'], 'son', { mono: 'head', size: 14, sub: 12 }), w2 = d.box(580, 206, 156, 52, ['w2, b2', 'nạp một lần'], 'vang', { mono: 'head', size: 14, sub: 12 }), gy = d.box(196, 206, 110, 52, ['y', 'storage'], 'muc', { mono: 'head', size: 14, sub: 12 });
    d.arrow([128, 60], gx, { to: 'l' }); d.arrow(gx, l1); d.arrow(w1, l1, { kind: 'vang' }); d.arrow(l1, h, { kind: 'son' }); d.arrow(h, l2, { kind: 'son' }); d.arrow(w2, l2, { kind: 'vang' }); d.arrow(l2, gy, { kind: 'son' }); d.arrow(gy, [128, 232], { from: 'l' }); d.text(524, 140, 'wgpu tự chèn rào bộ nhớ', nho()); d.text(524, 157, 'trước khi lớp 2 đọc', nho());
  },
};
F['ch31-gom-lo'] = {
  cap: 'Dịch vụ chống gian lận của nhóm Minh. Giao dịch được gom theo hai điều kiện, tới trước thì gửi trước: đủ số lượng, hoặc hết thời gian chờ.',
  draw(d) {
    d.size(760, 258); const r = R3.map((i) => d.box(8, 20 + i * 52, 124, 38, `giao dịch ${i === 2 ? 'n' : i + 1}`, 'giay', { size: 12.5 })), q = d.box(180, 62, 110, 58, ['Hàng đợi', 'có giới hạn'], 'muc', { size: 13.5 }); r.forEach((b) => d.arrow(b, q, { from: 'r', to: 'l' }));
    const g = d.box(338, 52, 170, 78, ['Đủ lô?', 'hoặc hết giờ chờ?'], 'vang', { shape: 'diamond', size: 13 }); d.arrow(q, g); const p = d.box(592, 62, 160, 58, ['GPU', 'cả lô, một lần submit'], 'luc', { size: 14 }); d.arrow(g, p, { kind: 'luc', label: 'rồi' });
    const k = d.box(592, 188, 160, 54, ['Chia kết quả', 'trả về từng giao dịch'], 'son', { size: 13.5 }), b = d.box(338, 188, 170, 54, ['Bản CPU', 'dùng khi GPU hỏng'], 'giay', { size: 13.5 }); d.arrow(p, k, { kind: 'luc' }); d.arrow(g, b, { from: 'b', to: 't', dash: true, label: 'GPU lỗi' }); d.arrow(b, k, { dash: true }); d.text(8, 206, 'chờ lâu: lô to, thông lượng cao', nho()); d.text(8, 226, 'chờ ngắn: độ trễ thấp', nho());
  },
};
F['ch31-chep'] = {
  cap: 'Ba lớp cộng softmax, trên cùng một GPU, theo output của lời giải. Kết quả giống hệt nhau; chỉ khác chỗ dữ liệu trung gian đi qua.',
  draw(d) { d.size(760, 88); d.hbars(10, 6, 740, [['Giữ trên GPU', 11.73, '11,7 ms', 'luc'], ['Chép về CPU giữa các lớp', 26.07, '26,1 ms', 'do']], { lw: 190, tail: 80, rh: 37 }); },
};
F['ch31-kien-truc'] = {
  cap: 'Kiến trúc chung của phần mềm GPU viết bằng Rust.',
  draw(d) {
    d.size(760, 286); d.group(6, 8, 436, 180, 'Host: Rust an toàn', 'son');
    const a = d.box(22, 42, 190, 56, ['Lập lịch', 'gom lô, gộp dispatch'], 'son', { size: 13.5 }), b = d.box(236, 42, 190, 56, ['Tài nguyên', 'ownership của buffer'], 'son', { size: 13.5 }), c = d.box(22, 118, 190, 56, ['Bản CPU tham chiếu', 'đơn giản, dễ tin'], 'giay', { size: 13.5 }), e = d.box(236, 118, 190, 56, ['Kiểm chứng', 'so hai kết quả, có sai số'], 'vang', { size: 13.5 }); d.arrow(a, b); d.arrow(c, e);
    const q = d.box(490, 48, 112, 44, 'Hàng đợi lệnh', 'giay', { size: 13 }), g = d.box(650, 48, 102, 44, 'GPU', 'luc', { size: 15 }); d.arrow(b, q, { kind: 'son' }); d.arrow(q, g, { kind: 'luc' }); d.arrow(g, e, { from: 'b', to: 'r', kind: 'luc', label: 'kết quả', lx: 580, ly: 146 });
    d.group(6, 206, 746, 72, 'Kernel: chọn một', 'muc'); ['WGSL', 'CUDA C++', 'rust-gpu', 'Rust-CUDA', 'CubeCL'].forEach((t, i) => d.box(22 + i * 145, 236, 134, 32, t, 'muc', { size: 13, plain: true }));
  },
};

// ---- chương 32 ----
F['ch32-truoc-sau'] = {
  cap: 'Hệ thống của nhóm sau một năm. Màu son là phần đã viết bằng Rust. Phần còn lại ở yên, và đó là một quyết định.',
  draw(d) {
    d.size(760, 330);
    const p = d.box(8, 120, 130, 60, ['Máy POS', 'firmware Embassy'], 'son', { size: 13.5 }), g = d.box(8, 22, 130, 50, ['Cổng quản trị', 'TypeScript'], 'giay', { size: 13.5 });
    d.group(186, 8, 372, 314, 'Trung tâm dữ liệu', 'giay'); const t = d.box(204, 110, 160, 80, ['Dịch vụ thanh toán', 'Rust'], 'son', { size: 14 }), l = d.box(204, 234, 160, 60, ['Thư viện thẻ', 'Rust, giao diện C'], 'son', { size: 13.5 }), s = d.box(388, 110, 154, 80, ['Trạng thái', 'giao dịch', 'Rust, trước là Go'], 'son', { size: 13.5 }), f = d.box(388, 234, 154, 60, ['Chống gian lận', 'Rust, chạy trên GPU'], 'son', { size: 13.5 }), b = d.box(204, 38, 160, 44, ['Ba dịch vụ nhỏ', 'Go'], 'giay', { size: 13 }), r = d.box(388, 38, 154, 44, ['Báo cáo đêm', 'Python'], 'giay', { size: 13 });
    d.arrow(p, t, { kind: 'son' }); d.arrow(g, b, { from: 'r', to: 'l' }); d.arrow(t, l, { kind: 'son' }); d.arrow(t, s, { kind: 'son' }); d.arrow(t, f, { from: 'b', to: 'l', ff: 0.85, kind: 'son', via: [[352, 212], [376, 212], [376, 264]] }); d.arrow(s, r);
    const n = d.box(606, 120, 146, 60, ['Ngân hàng', 'hệ thống của đối tác'], 'giay', { size: 13.5 }); d.arrow(s, n); d.box(606, 234, 146, 60, ['CI: uv, Ruff', 'công cụ viết bằng Rust'], 'son', { size: 13, dash: true });
  },
};
F['ch32-ban-do'] = {
  cap: 'Cả cuốn sách trên một trang. Mũi tên nghĩa là "cần có trước".',
  draw(d) {
    d.size(760, 300); const b = (x, y, w, t, k) => d.box(x, y, w, 56, t, k, { size: 13.5 });
    const p1 = b(8, 122, 140, ['Nền tảng', 'chương 1–6'], 'son'), p2 = b(196, 122, 150, ['Viết cho đúng', 'chương 7–13'], 'vang'), a = b(398, 14, 160, ['Đồng thời, async', 'chương 14–17'], 'muc'), m = b(398, 122, 160, ['Macro, unsafe, FFI', 'chương 18–20'], 'muc'), h = b(398, 230, 160, ['Hiệu năng, nhúng', 'chương 21–22'], 'muc'), c = b(608, 68, 144, ['Dự án thực tế', 'chương 23–27'], 'luc'), g = b(608, 176, 144, ['GPU', 'chương 28–31'], 'luc');
    d.arrow(p1, p2, { kind: 'son' }); [a, m, h].forEach((x) => d.arrow(p2, x, { from: 'r', to: 'l' })); [[a, c], [m, c], [m, g], [h, g]].forEach(([x, y]) => d.arrow(x, y, { from: 'r', to: 'l', straight: true }));
  },
};
F['ch32-chon-con-tro'] = {
  cap: 'Chọn cách giữ một giá trị. Cứ đi từ trên xuống, và dừng ở câu "đúng" đầu tiên.',
  draw(d) {
    d.size(760, 348); const q = [['Chỉ cần nhìn hoặc sửa nhờ một lúc?', '&T hoặc &mut T', 'mượn, không tốn gì', 'luc'], ['Chỉ có một chủ, kích thước biết trước?', 'T', 'cứ để nguyên giá trị', 'luc'], ['Một chủ, nhưng phải nằm trên heap?', 'Box<T>', 'kiểu đệ quy, dyn Trait', 'muc'], ['Nhiều chủ, trong một luồng?', 'Rc<T>', 'cần sửa thì Rc<RefCell<T>>', 'vang'], ['Nhiều chủ, nhiều luồng?', 'Arc<T>', 'cần sửa thì Arc<Mutex<T>>', 'son']]; let p;
    q.forEach(([t, a, b, k], i) => { const y = 8 + i * 69, n = d.box(10, y, 330, 46, t, 'giay', { shape: 'pill', size: 13 }), r = d.box(440, y, 300, 46, [a, b], k, { mono: 'head', size: 13.5, sub: 12 }); d.arrow(n, r, { label: 'đúng', kind: k }); if (p) d.arrow(p, n, { from: 'b', to: 't', label: 'không' }); p = n; });
  },
};
F['ch32-ai'] = {
  cap: 'Vòng làm việc cùng AI mà nhóm của Minh rút ra. Người đứng ở đầu và ở cuối; máy lo phần ở giữa.',
  draw(d) {
    d.size(760, 230); const s = [['Người', 'viết đáp án: test', 'son'], ['AI', 'viết bản nháp', 'muc'], ['Trình biên dịch', 'clippy, 0 cảnh báo', 'giay'], ['Test', 'so với đáp án', 'giay'], ['Người', 'đọc unsafe, thiết kế', 'son']].map(([a, b, k], i) => d.box(8 + i * 152, 90, 134, 56, [a, b], k, { size: 13.5, sub: 11.5 })); s.slice(1).forEach((b, i) => d.arrow(s[i], b));
    d.arrow(s[2], s[1], { from: 't', to: 't', kind: 'do', via: [[379, 56], [227, 56]], label: 'lỗi biên dịch', lx: 303, ly: 56 }); d.arrow(s[3], s[1], { from: 'b', to: 'b', kind: 'do', via: [[531, 180], [227, 180]], label: 'sai kết quả', lx: 379, ly: 180 }); d.text(683, 176, 'hiểu vì sao', mid({ kind: 'son' })); d.text(683, 194, 'rồi mới gộp', mid({ kind: 'son' }));
  },
};

module.exports = F;

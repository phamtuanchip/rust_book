// Hình của Phần 3 (chương 14–22). Cách vẽ: xem publisher/engine/svg.js.
'use strict';
const F = {};
const mid = (o = {}) => ({ anchor: 'middle', size: 12.5, ...o });
const nho = (o = {}) => ({ size: 12.5, muted: true, ...o });
const M = { mono: true, size: 13 };
const H = { mono: 'head', size: 13.5, sub: 12 };

// ---- chương 14 ----
F['ch14-chon'] = {
  cap: 'Chọn smart pointer. Hầu hết code dừng ở ô đầu tiên: không cần smart pointer nào cả.',
  draw(d) {
    d.size(760, 336);
    const q = [['Một chủ, kích thước biết trước?', 'T', 'để thẳng trên stack hoặc trong struct', 'luc', 'đúng'], ['Một chủ, kiểu đệ quy hoặc dyn?', 'Box<T>', 'một lần cấp phát, không bộ đếm', 'luc', 'đúng'], ['Nhiều chủ, trong một luồng?', 'Rc<T>', 'chiều ngược dùng Weak<T>', 'muc', 'đúng'], ['Nhiều chủ, nhiều luồng, chỉ đọc?', 'Arc<T>', 'cấu hình dùng chung', 'muc', 'đúng'], ['Nhiều luồng và cần sửa', 'Arc<Mutex<T>>', 'hoặc RwLock, hoặc kiểu Atomic', 'vang']]; let p;
    q.forEach(([t, r, s, k, l], i) => { const y = 10 + i * 66, b = d.box(8, y, 268, 46, t, 'giay', { shape: 'pill', size: 13 }), c = d.box(362, y, 144, 46, r, k, M); d.arrow(b, c, { kind: k, label: l }); d.text(520, y + 28, s, nho({ size: 12 })); if (p) d.arrow(p, b, { from: 'b', to: 't' }); p = b; });
  },
};
F['ch14-cay'] = {
  cap: 'Cây thư mục trong ví dụ. Mũi tên liền (`Rc`) giữ nút sống; mũi tên đứt (`Weak`) chỉ biết đường về. Không có vòng mũi tên liền nào.',
  draw(d) {
    d.size(760, 236);
    const a = d.box(30, 20, 130, 40, 'biến goc', 'giay', { size: 13 }), b = d.box(30, 172, 130, 40, 'biến home', 'giay', { size: 13 }), g = d.box(290, 10, 190, 60, ['nút "/"', 'strong 1, weak 1'], 'son', { size: 14 }), h = d.box(290, 162, 190, 60, ['nút "home"', 'strong 2, weak 0'], 'muc', { size: 14 });
    d.arrow(a, g, { kind: 'son', label: 'Rc' }); d.arrow(b, h, { kind: 'son', label: 'Rc' }); d.arrow(g, h, { from: 'b', to: 't', ff: 0.28, tf: 0.28, kind: 'son', label: 'con: Rc', straight: true }); d.arrow(h, g, { from: 't', to: 'b', ff: 0.74, tf: 0.74, kind: 'muc', dash: true, label: 'cha: Weak', straight: true });
    d.text(510, 88, 'Nếu chiều "cha" cũng là Rc,', { size: 13, bold: true, kind: 'do' }); d.text(510, 108, 'hai nút giữ nhau sống mãi:', nho()); d.text(510, 126, 'bộ đếm không bao giờ về 0,', nho()); d.text(510, 144, 'bộ nhớ bị rò rỉ.', nho());
  },
};
F['ch14-rc'] = {
  cap: 'Bên trong `Rc<T>`. `Rc::clone` chỉ cộng 1 vào `strong`; không byte nào của `T` bị chép.',
  draw(d) {
    d.size(760, 208);
    const a = d.box(16, 26, 130, 38, ['a: Rc<T>'], 'son', M), b = d.box(16, 84, 130, 38, ['b: Rc<T>'], 'son', M), w = d.box(16, 142, 130, 38, ['w: Weak<T>'], 'muc', M);
    d.group(250, 22, 420, 128, 'một khối duy nhất trên heap', 'giay'); const c = d.cells(272, 66, [{ t: 'strong = 2', k: 'son', w: 118 }, { t: 'weak = 1', k: 'muc', w: 110 }, { t: 'giá trị T', k: 'luc', w: 148 }], { h: 46 });
    d.arrow(a, [272, 79], { from: 'r', to: 'l', kind: 'son', mid: 210 }); d.arrow(b, [272, 93], { from: 'r', to: 'l', kind: 'son', mid: 224 }); d.arrow(w, [445, 112], { from: 'r', to: 'b', kind: 'muc', dash: true, via: [[445, 161]] }); void c;
    d.text(272, 138, 'strong về 0: T bị drop', nho({ size: 12 })); d.text(470, 180, 'cả weak cũng về 0: khối nhớ được trả lại', nho({ size: 12 }));
  },
};
F['ch14-refcell'] = {
  cap: '`RefCell` là quy tắc mượn chạy bằng một bộ đếm. Đi sai đường thì chương trình panic thay vì không biên dịch.',
  draw(d) {
    d.size(760, 216);
    const a = d.box(30, 72, 170, 62, ['Đang đọc', 'n người mượn chung'], 'luc', { size: 14 }), b = d.box(300, 72, 160, 62, ['Rảnh', 'không ai mượn'], 'giay', { size: 14 }), c = d.box(560, 72, 170, 62, ['Đang ghi', 'một người, độc quyền'], 'son', { size: 14 });
    d.arrow(b, a, { from: 'l', to: 'r', ff: 0.28, tf: 0.28, kind: 'luc', straight: true }); d.text(250, 78, 'borrow()', mid({ mono: true, size: 12 })); d.arrow(a, b, { from: 'r', to: 'l', ff: 0.74, tf: 0.74, straight: true }); d.text(250, 134, 'drop hết', mid({ size: 12, muted: true }));
    d.arrow(b, c, { from: 'r', to: 'l', ff: 0.28, tf: 0.28, kind: 'son', straight: true }); d.text(510, 78, 'borrow_mut()', mid({ mono: true, size: 12 })); d.arrow(c, b, { from: 'l', to: 'r', ff: 0.74, tf: 0.74, straight: true }); d.text(510, 134, 'drop', mid({ size: 12, muted: true }));
    const p = d.box(300, 166, 160, 42, 'panic!', 'do', M); d.arrow(a, p, { from: 'b', to: 'l', kind: 'do', label: 'borrow_mut()', mono: true, lx: 190, ly: 187 }); d.arrow(c, p, { from: 'b', to: 'r', kind: 'do', label: 'borrow() hoặc borrow_mut()', mono: true, lx: 572, ly: 187, size: 11 });
    d.arrow([90, 72], [142, 72], { via: [[90, 36], [142, 36]], kind: 'luc' }); d.text(116, 28, 'borrow() thêm', mid({ mono: true, size: 12 }));
  },
};

// ---- chương 15 ----
F['ch15-race'] = {
  cap: 'Con ma tối thứ Sáu, theo từng khoảnh khắc. Goroutine B đọc trạng thái trước khi khóa, nên ghi đè lên kết quả của A.',
  draw(d) {
    d.size(760, 300);
    d.seq([['A: phản hồi ngân hàng', 'muc'], ['Trạng thái dùng chung', 'giay'], ['B: xử lý timeout', 'vang']], [
      [2, 1, 'đọc khi chưa khóa: ChoXuLy', { dash: true, kind: 'do' }], [0, 1, 'khóa, ghi DaThanhToan, mở khóa', { kind: 'muc' }], [2, 1, 'khóa, ghi HetGio theo giá trị cũ', { kind: 'do' }], { note: 'Khách đã trả tiền, hệ thống báo hết giờ', at: 1, w: 290, kind: 'do' }], { bw: 180, step: 44 });
  },
};
F['ch15-mutex'] = {
  cap: 'Khác biệt nằm ở chỗ đặt dữ liệu. Trong Rust không tồn tại đường đi nào tới `status` mà bỏ qua `lock()`.',
  draw(d) {
    d.size(760, 214);
    d.group(6, 8, 362, 198, 'Go, Java, C++: khóa và dữ liệu đứng cạnh nhau', 'do'); const a = d.box(196, 50, 150, 48, 'mu', 'giay', M), b = d.box(196, 130, 150, 48, 'status', 'do', M), c = d.box(24, 90, 92, 48, 'code', 'giay', { size: 13 });
    d.arrow(c, a, { from: 'r', to: 'l', kind: 'luc', mid: 136 }); d.arrow(c, b, { from: 'r', to: 'l', kind: 'do', mid: 136 });
    d.text(142, 66, 'có khóa', { size: 11.5, kind: 'luc' }); d.text(22, 160, 'quên khóa', { size: 11.5, kind: 'do' }); d.group(388, 8, 366, 198, 'Rust: dữ liệu nằm bên trong khóa', 'luc'); const e = d.box(404, 90, 74, 48, 'code', 'giay', { size: 13 }); d.box(566, 44, 172, 140, '', 'son'); d.text(652, 68, 'Mutex<T>', mid({ mono: true, bold: true })); const f = d.box(586, 118, 132, 46, 'status', 'luc', M); d.arrow(e, [566, 114], { from: 'r', to: 'l', kind: 'luc', label: 'lock()', mono: true, lx: 521, ly: 114 }); d.arrow([640, 92], f, { to: 't', kind: 'luc', tf: 0.41, straight: true }); d.text(652, 88, 'MutexGuard', mid({ mono: true, size: 11.5 }));
  },
};
F['ch15-channel'] = {
  cap: 'Gửi qua channel là trao sổ đỏ. Sau `send`, luồng gửi không còn biến nào trỏ tới giá trị ấy.',
  draw(d) {
    d.size(760, 190);
    const a = d.box(10, 14, 150, 46, ['luồng 1', 'tx.send(gd)'], 'muc', { size: 13, mono: 'sub' }), b = d.box(10, 72, 150, 46, ['luồng 2', 'tx.send(gd)'], 'muc', { size: 13, mono: 'sub' }), c = d.box(10, 130, 150, 46, ['luồng 3', 'tx.send(gd)'], 'muc', { size: 13, mono: 'sub' });
    const q = d.cells(268, 74, [{ t: 'gd', k: 'son' }, { t: 'gd', k: 'son' }, { t: 'gd', k: 'son' }, { t: '', k: 'mo' }], { w: 48, h: 42 }); const e = { x: 268, y: 74, w: q.w, h: 42 };
    [a, b, c].forEach((x) => d.arrow(x, e, { from: 'r', to: 'l', kind: 'son', mid: 214 })); const r = d.box(566, 72, 180, 46, ['luồng nhận', 'for gd in rx'], 'luc', { size: 13, mono: 'sub' }); d.arrow(e, r, { kind: 'son', label: 'chủ mới' }); d.text(364, 60, 'hàng đợi của kênh', mid({ muted: true })); d.text(268, 154, 'dùng lại gd sau send: E0382, giá trị đã bị chuyển đi', { size: 12.5, kind: 'do' });
  },
};
F['ch15-deadlock'] = {
  cap: 'Deadlock là một vòng tròn chờ nhau. Thứ tự khóa cố định làm cho vòng tròn không thể khép lại.',
  draw(d) {
    d.size(760, 222);
    d.group(6, 8, 366, 206, 'Mỗi luồng một thứ tự', 'do'); const a = d.box(28, 44, 110, 42, 'luồng 1', 'muc', { size: 13 }), b = d.box(240, 156, 110, 42, 'luồng 2', 'vang', { size: 13 }), x = d.box(240, 44, 110, 42, 'khóa A', 'giay', { size: 13 }), y = d.box(28, 156, 110, 42, 'khóa B', 'giay', { size: 13 });
    d.arrow(a, x, { kind: 'luc', label: 'đang giữ' }); d.arrow(b, y, { kind: 'luc', label: 'đang giữ' }); d.arrow(a, y, { kind: 'do', dash: true, label: 'chờ' }); d.arrow(b, x, { kind: 'do', dash: true, label: 'chờ' });
    d.group(388, 8, 366, 206, 'Luôn khóa A trước, B sau', 'luc'); const a2 = d.box(410, 44, 110, 42, 'luồng 1', 'muc', { size: 13 }), b2 = d.box(410, 156, 110, 42, 'luồng 2', 'vang', { size: 13 }), x2 = d.box(622, 44, 110, 42, 'khóa A', 'giay', { size: 13 }), y2 = d.box(622, 156, 110, 42, 'khóa B', 'giay', { size: 13 });
    d.arrow(a2, x2, { kind: 'luc', label: 'đang giữ' }); d.arrow(a2, y2, { from: 'r', to: 'l', kind: 'luc', label: 'rồi lấy B', tf: 0.5, ff: 0.8, mid: 560, lx: 560, ly: 144 }); d.arrow(b2, x2, { from: 't', to: 'b', kind: 'vang', dash: true, label: 'chờ A, chưa giữ gì', lx: 500, ly: 101, mid: 101 });
  },
};
F['ch15-release'] = {
  cap: '`Release` và `Acquire` như một con dấu. Ai đọc thấy dấu thì chắc chắn thấy mọi thứ được ghi trước khi đóng dấu.',
  draw(d) {
    d.size(760, 290);
    d.seq([['Luồng A', 'muc'], ['Bộ nhớ', 'giay'], ['Luồng B', 'luc']], [[0, 1, 'ghi bộ đệm (nhiều lệnh thường)', { kind: 'muc' }], [0, 1, 'san_sang.store(true, Release)', { kind: 'son', mono: true }], [1, 2, 'san_sang.load(Acquire) == true', { kind: 'son', mono: true }], [1, 2, 'đọc bộ đệm: chắc chắn thấy dữ liệu mới', { kind: 'luc' }]], { bw: 130, step: 46 });
  },
};

// ---- chương 16 ----
F['ch16-luong'] = {
  cap: 'Cùng mười nghìn kết nối. Bên trái mỗi kết nối nuôi một luồng đang ngủ; bên phải vài luồng thay nhau phục vụ những tác vụ có việc.',
  draw(d) {
    d.size(760, 246);
    d.group(6, 8, 366, 230, 'Một luồng cho mỗi kết nối', 'do'); for (let i = 0; i < 5; i++) { const y = 42 + i * 32; d.box(22, y, 92, 24, `kết nối ${i + 1}`, 'giay', { size: 11.5 }); d.arrow([114, y + 12], [146, y + 12], {}); d.box(146, y, 206, 24, 'stack riêng, phần lớn là ngủ', i === 2 ? 'luc' : 'mo', { size: 11.5, plain: true }); } d.text(22, 222, '10 000 kết nối, 10 000 luồng', { size: 12.5, bold: true, kind: 'do' });
    d.group(388, 8, 366, 230, 'Tác vụ async', 'luc'); for (let i = 0; i < 24; i++) d.box(404 + (i % 6) * 26, 46 + Math.floor(i / 6) * 34, 20, 24, '', [3, 10, 17].includes(i) ? 'luc' : 'mo'); d.text(404, 222, '10 000 tác vụ, 8 luồng', { size: 12.5, bold: true, kind: 'luc' });
    const s = d.box(588, 46, 150, 40, 'bộ lập lịch', 'son', { size: 13 }); d.arrow([562, 66], s, { to: 'l', kind: 'luc' }); ['luồng 1', 'luồng 2', '...'].forEach((t, i) => { const w = d.box(626, 104 + i * 32, 112, 25, t, 'muc', { size: 12 }); d.arrow(s, w, { from: 'b', to: 'l', ff: 0.12, kind: 'muc' }); }); d.text(404, 196, 'xanh: đang có việc', nho({ size: 12 }));
  },
};
F['ch16-ba-muc'] = {
  cap: 'Ba cách chạy hai tác vụ, mỗi tác vụ chờ 100 ms. Phần gạch là thời gian chờ, không tốn CPU.',
  draw(d) {
    d.size(760, 270);
    const X = 250, S = 2.2; [0, 100, 200].forEach((t) => { d.line(X + t * S, 34, X + t * S, 258, 'mo', true); d.text(X + t * S, 24, t + ' ms', mid({ size: 12, muted: true })); });
    const r = (y, t, s) => { d.text(10, y + 18, t, { ...M, size: 12.5, bold: true }); d.text(10, y + 38, s, nho({ size: 12 })); }, w = (x, y, n, k) => { d.box(X + x * S, y, 100 * S, 24, n, k, { size: 12, dash: true, plain: true }); d.bar(X + x * S, y, 7, 24, k); d.bar(X + (x + 100) * S - 7, y, 7, 24, k); };
    r(46, 'a().await; b().await;', 'tuần tự'); w(0, 46, 'a chờ', 'muc'); w(100, 74, 'b chờ', 'vang'); r(122, 'join!(a(), b())', 'đồng thời, một tác vụ'); w(0, 122, 'a chờ', 'muc'); w(0, 150, 'b chờ', 'vang'); r(198, 'spawn(a()); spawn(b());', 'song song, nhiều luồng'); w(0, 198, 'a chờ, trên luồng 1', 'muc'); w(0, 226, 'b chờ, trên luồng 2', 'vang');
    d.text(X + 108 * S, 144, 'xong sau 100 ms', { size: 12.5, kind: 'luc', bold: true }); d.text(X + 108 * S, 220, 'xong sau 100 ms', { size: 12.5, kind: 'luc', bold: true });
  },
};
F['ch16-trang-thai'] = {
  cap: 'Một `async fn` có hai `.await` trở thành enum có bốn trạng thái. Mỗi trạng thái chỉ giữ những biến còn cần về sau.',
  draw(d) {
    d.size(760, 256);
    ['async fn hoi(ma: u64) -> KetQua {', '    let kn = ket_noi().await;', '    let tra = kn.gui(ma).await;', '    phan_tich(tra)', '}'].forEach((t, i) => d.text(150, 24 + i * 21, t, { ...M }));
    const s = [['Bắt đầu', 'giữ: ma', 'giay'], ['Chờ kết nối', 'giữ: ma', 'muc'], ['Chờ trả lời', 'giữ: kn, ma', 'muc'], ['Xong', 'Ready(KetQua)', 'luc']].map(([a, b, k], i) => d.box(10 + i * 200, 150, 140, 54, [a, b], k, { size: 13.5 }));
    for (let i = 0; i < 3; i++) d.arrow(s[i], s[i + 1], { kind: 'son', label: i ? 'poll' : 'poll' }); [1, 2].forEach((i) => { const x = s[i].x; d.arrow([x + 100, 204], [x + 40, 204], { via: [[x + 100, 232], [x + 40, 232]], kind: 'vang' }); d.text(x + 70, 248, 'Pending: trả luồng lại', mid({ size: 12, kind: 'vang' })); });
  },
};
F['ch16-poll'] = {
  cap: 'Vòng đời một lần chờ. Không ai ngồi hỏi "xong chưa?": tác vụ chỉ được gọi lại khi `Waker` báo.',
  draw(d) {
    d.size(760, 350);
    d.seq([['Bộ lập lịch', 'son'], ['Future', 'muc'], ['Reactor (epoll, IOCP)', 'vang'], ['Hệ điều hành', 'giay']], [
      [0, 1, 'poll(cx)', { mono: true, kind: 'son' }], [1, 2, 'đăng ký socket, gửi Waker', { kind: 'muc' }], [1, 0, 'Poll::Pending', { mono: true, kind: 'vang' }], [3, 2, 'socket có dữ liệu', {}], [2, 0, 'waker.wake()', { mono: true, kind: 'vang' }], [0, 1, 'poll(cx) lần nữa, trả Ready', { kind: 'luc' }]], { bw: 150, step: 44 });
    d.box(10, 205, 150, 30, 'làm việc khác', 'luc', { size: 11.5, plain: true });
  },
};

// ---- chương 17 ----
F['ch17-vtable'] = {
  cap: 'Con trỏ vtable đặt ở đâu. C++ gắn vào từng đối tượng; Rust gắn vào tham chiếu, nên mảng `Nut` thường không trả phí gì.',
  draw(d) {
    d.size(760, 224);
    d.group(6, 8, 366, 208, 'C++', 'vang'); const p = d.box(22, 60, 86, 36, 'ThanhPhan*', 'giay', { mono: true, size: 11.5 }), o = d.fields(150, 40, 150, 'đối tượng Nut', [['vptr', '●', 'vang'], ['nhan', '...']], 'giay', { lw: 66 }), v = d.box(168, 152, 132, 40, 'vtable Nut', 'vang', { size: 13 }); d.arrow(p, o.at(0), { from: 'r', to: 'l', kind: 'muc' }); d.arrow([300, 80], v, { to: 'r', kind: 'vang', via: [[336, 80], [336, 172]] });
    d.group(388, 8, 366, 208, 'Rust', 'luc'); const q = d.fields(404, 40, 140, '&dyn ThanhPhan', [['data', '●', 'muc'], ['vtable', '●', 'vang']], 'giay', { lw: 76 }), o2 = d.fields(604, 40, 132, 'Nut', [['nhan', '...']], 'luc', { lw: 60 }), v2 = d.box(604, 152, 132, 40, 'vtable Nut', 'vang', { size: 13 }); d.arrow(q.at(0), o2.at(0), { from: 'r', to: 'l', kind: 'muc' }); d.arrow(q.at(1), v2, { from: 'r', to: 'l', kind: 'vang' });
  },
};
F['ch17-quy-tac'] = {
  cap: 'Kiến trúc chống gian lận. Ranh giới nạp từ cấu hình dùng `dyn`; bên trong mỗi quy tắc là code thường, được tối ưu đầy đủ.',
  draw(d) {
    d.size(760, 262);
    const c = d.box(10, 16, 150, 60, ['quy_tac.toml', 'đọc lúc khởi động'], 'giay', { ...H, shape: 'doc' }), n = d.box(216, 22, 130, 48, 'nap(dong)', 'muc', M); d.arrow(c, n); d.group(400, 8, 352, 246, 'Vec<Box<dyn QuyTac + Send + Sync>>', 'son');
    const r = [['GioiHanTien', 'so_tien > 5 000 000?'], ['GioiHanTanSuat', 'hơn 10 lần mỗi giờ?'], ['DanhSachDen', 'quốc gia bị chặn?']].map(([a, b], i) => d.box(462, 42 + i * 68, 224, 50, [a, b], 'vang', H)); d.arrow(n, [400, 46], { from: 'r', to: 'l', kind: 'muc' });
    const g = d.box(10, 178, 150, 50, 'Giao dịch', 'giay', { size: 14 }); d.arrow(g, r[0], { from: 'r', to: 'l', kind: 'luc', via: [[424, 203], [424, 67]] }); d.arrow(r[0], r[1], { kind: 'luc' }); d.arrow(r[1], r[2], { kind: 'luc' }); d.text(190, 194, 'kiem_tra() qua vtable', { size: 12, mono: true }); d.text(190, 226, 'dừng ở quy tắc đầu tiên chặn lại', nho({ size: 12 }));
  },
};
F['ch17-don-vi'] = {
  cap: 'Cùng một con số, hai số phận. Newtype đặt đơn vị vào kiểu, nên trình biên dịch đứng gác ở chỗ ghép nối.',
  draw(d) {
    d.size(760, 218);
    d.group(6, 8, 748, 92, 'Mọi thứ đều là double', 'do'); const a = d.box(24, 40, 190, 46, ['phần mềm mặt đất', 'pound-lực giây'], 'vang', { size: 13 }), b = d.box(330, 40, 190, 46, ['phần mềm điều hướng', 'đọc như newton giây'], 'giay', { size: 13 }); d.arrow(a, b, { kind: 'do', label: 'f64', mono: true }); d.arrow([520, 63], [566, 63], { kind: 'do' }); d.text(576, 60, 'sai 4,45 lần,', { size: 12.5, kind: 'do', bold: true }); d.text(576, 78, 'phát hiện khi đã mất tàu', { size: 12, kind: 'do' });
    d.group(6, 116, 748, 92, 'Mỗi đơn vị một kiểu', 'luc'); const c = d.box(24, 148, 190, 46, 'PoundLucGiay(f64)', 'vang', { mono: true, size: 13 }), e = d.box(330, 148, 120, 46, '.doi_sang_si()', 'muc', { mono: true, size: 12 }), g = d.box(540, 148, 190, 46, 'NewtonGiay(f64)', 'luc', { mono: true, size: 13 }); d.arrow(c, e, { kind: 'luc' }); d.arrow(e, g, { kind: 'luc' }); d.text(272, 138, 'truyền thẳng: E0308', { size: 12, kind: 'do' });
  },
};

// ---- chương 18 ----
F['ch18-giai-doan'] = {
  cap: 'Macro chạy rất sớm: lúc đó trình biên dịch mới có token, chưa biết tên nào trỏ tới đâu và kiểu nào là gì.',
  draw(d) {
    d.size(760, 150);
    const b = [['Token', 'đọc chữ', 'giay'], ['Mở rộng macro', 'code sinh code', 'son'], ['Phân giải tên', 'ai là ai', 'muc'], ['Kiểm tra kiểu', 'trait, generic', 'muc'], ['Borrow check', 'trên MIR', 'muc'], ['Sinh mã', 'LLVM', 'luc']].map(([a, s, k], i) => d.box(4 + i * 127, 34, 110, 60, [a, s], k, { size: 13, sub: 11.5 }));
    b.slice(1).forEach((q, i) => d.arrow(b[i], q)); d.arrow([210, 94], [162, 94], { via: [[210, 122], [162, 122]], kind: 'son' }); d.text(222, 126, 'lặp tới khi hết macro', { size: 12.5, kind: 'son' }); d.text(440, 126, 'kiểu chỉ có từ đây về sau', nho());
  },
};
F['ch18-bang'] = {
  cap: 'Một bảng, nhiều thứ được sinh ra. Sửa độ dài ở một dòng là mọi nơi cùng đổi.',
  draw(d) {
    d.size(760, 206);
    const a = d.box(10, 56, 264, 92, ['dinh_nghia_truong!', '2 => so_the: LLVAR(19),', '4 => so_tien: CODINH(12),', '...'], 'son', { mono: true, size: 13.5, sub: 12, align: 'start' }), m = d.box(340, 74, 110, 56, ['macro', 'lúc biên dịch'], 'giay', { size: 13 }); d.arrow(a, m, { kind: 'son' });
    [['struct ThongDiep', 'mỗi dòng một trường'], ['fn doc(...)', 'đúng thứ tự, đúng độ dài'], ['fn in_ra(...)', 'số hiệu, tên, giá trị'], ['SO_TRUONG', 'hằng số lúc biên dịch']].forEach(([t, s], i) => d.arrow(m, d.box(530, 6 + i * 50, 220, 43, [t, s], 'luc', { mono: 'head', size: 13, sub: 11.5 }), { from: 'r', to: 'l', kind: 'luc' }));
  },
};
F['ch18-derive'] = {
  cap: 'Bên trong một derive macro. `syn` đọc code thành cây, `quote` viết cây thành code, và chương trình của bạn nhận thêm một khối `impl`.',
  draw(d) {
    d.size(760, 198);
    const a = d.box(8, 30, 168, 62, ['#[derive(MoTa)]', 'struct DonHang { ... }'], 'giay', { mono: true, size: 13, sub: 11 }); d.group(204, 8, 548, 108, 'crate macro, chạy bên trong rustc', 'son'); const s = [['TokenStream', '', 'giay'], ['DeriveInput', 'tên, trường, thuộc tính', 'muc'], ['TokenStream', 'code mới', 'luc']].map(([t, u, k], i) => d.box(222 + i * 188, 40, 136, 54, u ? [t, u] : t, k, { mono: 'head', size: 13, sub: 11 }));
    d.arrow(a, s[0]); d.arrow(s[0], s[1], { kind: 'muc', label: 'syn', mono: true }); d.arrow(s[1], s[2], { kind: 'luc', label: 'quote', mono: true });
    const r = d.box(8, 138, 168, 50, 'impl DonHang { ... }', 'luc', { mono: true, size: 12 }); d.arrow(s[2], r, { from: 'b', to: 'r', kind: 'luc', label: 'ghép vào cạnh struct gốc', lx: 440, ly: 163 });
  },
};

// ---- chương 19 ----
F['ch19-khoanh-vung'] = {
  cap: 'Khoanh vùng trách nhiệm. Diện tích ô gần đúng tỉ lệ với số dòng: khi có lỗi bộ nhớ, bạn chỉ phải soi ô đỏ bên phải.',
  draw(d) {
    d.size(760, 224);
    d.text(160, 22, 'Thư viện C: 12 000 dòng', mid({ bold: true, size: 13.5 })); d.box(10, 34, 300, 180, ['Nghi ngờ tất cả', 'dòng nào cũng có thể làm hỏng bộ nhớ'], 'do', { size: 15 });
    d.text(544, 22, 'Bản Rust: 9 000 dòng', mid({ bold: true, size: 13.5 })); d.box(420, 34, 248, 163, ['Safe Rust', 'trình biên dịch chịu trách nhiệm'], 'luc', { size: 15 }); d.box(648, 184, 20, 13, '', 'do'); d.arrow([706, 160], [672, 186], { kind: 'do', straight: true }); d.text(678, 132, '43 dòng', { size: 13, bold: true, kind: 'do' }); d.text(678, 149, 'unsafe', { size: 12.5, mono: true, kind: 'do' }); d.text(420, 216, 'ba người review, Miri chạy mỗi ngày', nho());
  },
};
F['ch19-chia-doi'] = {
  cap: 'API an toàn ở ngoài, `unsafe` ở trong. Lớp `assert!` là cánh cửa: đầu vào sai không bao giờ chạm tới phần lõi.',
  draw(d) {
    d.size(760, 234);
    d.group(6, 8, 480, 216, 'pub fn chia_doi_mut(xs: &mut [T], mid: usize)', 'luc'); const a = d.box(30, 46, 180, 46, 'assert!(mid <= len)', 'vang', M); d.group(30, 112, 432, 100, '', 'do'); d.text(150, 132, 'unsafe, kèm lập luận SAFETY', { size: 12.5, bold: true, kind: 'do' }); const c = d.cells(46, 152, ['1', '2', '3', '4', '5', '6'].map((t, i) => ({ t, k: i < 2 ? 'muc' : 'son' })), { w: 52, h: 38 }); d.text(414, 168, 'không', nho({ size: 11.5, anchor: 'middle' })); d.text(414, 184, 'giao nhau', nho({ size: 11.5, anchor: 'middle' })); void c;
    d.arrow(a, [120, 152], { from: 'b', kind: 'luc', straight: true }); const p = d.box(300, 46, 162, 46, 'panic rõ ràng', 'do', { size: 13 }); d.arrow(a, p, { kind: 'do', label: 'sai' });
    const u = d.box(560, 40, 180, 50, ['Người gọi', 'không thấy unsafe nào'], 'giay', { size: 13.5 }); d.arrow(u, p, { from: 'l', to: 'r', kind: 'mo', dash: true, plain: true }); d.box(560, 120, 180, 36, '&mut xs[..2]', 'muc', M); d.box(560, 168, 180, 36, '&mut xs[2..]', 'son', M); d.arrow([98, 190], [560, 138], { kind: 'muc', via: [[98, 202], [520, 202], [520, 138]] }); d.arrow([462, 186], [560, 186], { kind: 'son' });
  },
};
const bump = (parts, d, dinh) => { d.box(20, 34, 720, 46, '', 'mo'); let x = 20; parts.forEach(([w, t, k]) => { d.box(x, 34, w, 46, t, k, { size: 12 }); x += w; }); d.arrow([20 + dinh, 106], [20 + dinh, 80], { kind: 'son' }); d.text(Math.min(20 + dinh, 700), 120, 'đỉnh', mid({ kind: 'son', bold: true })); };
F['ch19-bump'] = {
  cap: 'Bump allocator. Cấp phát là dịch mốc "đỉnh"; giải phóng là trả mốc về đầu.',
  steps: [
    { cap: 'Arena mới: một vùng nhớ liền nhau, đỉnh ở đầu.', draw(d) { d.size(760, 130); bump([], d, 0); } },
    { cap: 'Xin chỗ cho vector 4 số `u32`: làm tròn theo căn chỉnh, rồi dịch đỉnh 16 byte.', draw(d) { d.size(760, 130); bump([[150, 'vec, 4 ô', 'muc']], d, 150); } },
    { cap: 'Vector cần lớn hơn: xin vùng mới, chép sang. Vùng cũ nằm lại, chưa ai thu hồi.', draw(d) { d.size(760, 130); bump([[150, 'vùng cũ, bỏ', 'mo'], [300, 'vec, 8 ô', 'muc']], d, 450); } },
    { cap: 'Thêm một `Box<f64>`. Vẫn chỉ là một phép cộng.', draw(d) { d.size(760, 130); bump([[150, 'vùng cũ, bỏ', 'mo'], [300, 'vec, 8 ô', 'muc'], [75, 'box', 'vang']], d, 525); } },
    { cap: 'Xử lý xong gói tin: trả đỉnh về đầu. Mọi thứ được thu hồi trong một lệnh, và borrow checker đảm bảo không còn ai trỏ vào.', draw(d) { d.size(760, 130); bump([], d, 0); d.text(380, 62, 'sẵn sàng cho gói tin tiếp theo', mid({ muted: true })); } },
  ],
};

// ---- chương 20 ----
F['ch20-kien-truc'] = {
  cap: 'Thay động cơ khi đang bay. Bảy dịch vụ chỉ biết giao diện C, nên không biết phía sau đã đổi.',
  draw(d) {
    d.size(760, 318);
    const s = [['3 dịch vụ Go', 'cgo'], ['2 dịch vụ Java', 'JNI'], ['công cụ Python', 'ctypes'], ['dịch vụ C cũ', 'gọi thẳng']].map(([a, b], i) => d.box(16 + i * 187, 10, 168, 48, [a, b], 'giay', { size: 13 }));
    const abi = d.box(16, 100, 729, 38, 'C ABI: cùng tên hàm, cùng chữ ký, cùng mã lỗi', 'vang', { size: 14 }); s.forEach((q, i) => d.arrow(q, abi, { from: 'b', to: 't', tf: (100 + i * 187 - 16) / 729, straight: true }));
    const c = d.box(60, 190, 190, 52, ['libthe cũ (C)', 'vẫn trả kết quả'], 'giay', { size: 13.5 }), r = d.box(440, 190, 220, 52, ['libthe mới (Rust)', 'chạy bóng, rồi lên thay'], 'son', { size: 13.5 }); d.arrow(abi, c, { from: 'b', to: 't', tf: 0.5, ff: 0.19, straight: true, kind: 'muc' }); d.arrow(abi, r, { from: 'b', to: 't', ff: 0.733, straight: true, kind: 'son' });
    const k = d.box(256, 268, 180, 42, 'So từng kết quả', 'luc', { size: 13.5 }); d.arrow(c, k, { from: 'b', to: 'l', kind: 'luc' }); d.arrow(r, k, { from: 'b', to: 'r', kind: 'luc', label: 'một tháng song song', lx: 560, ly: 289 });
  },
};
F['ch20-chuoi'] = {
  cap: 'Cùng chữ "Rust", hai cách lưu. Đưa thẳng con trỏ của `&str` cho C thì C sẽ đọc tiếp tới khi tình cờ gặp một byte 0.',
  draw(d) {
    d.size(760, 214);
    const s = (t) => t.map(([c, k]) => ({ t: c, k })), R = [['R', 'luc'], ['u', 'luc'], ['s', 'luc'], ['t', 'luc']];
    d.text(10, 24, '&str', { ...M, bold: true }); const a = d.fields(10, 34, 130, '', [['ptr', '●'], ['len', '4']], 'muc', { lw: 56 }); const b = d.cells(220, 34, s([...R, ['?', 'mo'], ['?', 'mo'], ['?', 'mo']]), { w: 38 }); d.arrow(a.at(0), [220, 48], { from: 'r', kind: 'muc' }); void b; d.text(510, 48, 'biết dừng nhờ len', { size: 12.5, kind: 'luc' }); d.text(510, 66, 'C không thấy len, nên đọc tràn', { size: 12.5, kind: 'do' });
    d.text(10, 134, 'CString', { ...M, bold: true }); const c = d.fields(10, 144, 130, '', [['ptr', '●']], 'son', { lw: 56 }); d.cells(220, 141, s([...R, ['\\0', 'vang']]), { w: 38 }); d.arrow(c.at(0), [220, 158], { from: 'r', kind: 'son', straight: true }); d.text(510, 155, 'biết dừng nhờ \\0', { size: 12.5, kind: 'luc' }); d.text(510, 173, 'không chứa được \\0 ở giữa', nho());
  },
};
F['ch20-tra-nha'] = {
  cap: 'Vòng đời một đối tượng Rust được trao cho C. C chỉ giữ con trỏ "mờ"; bộ nhớ phải quay về đúng nơi đã cấp phát.',
  draw(d) {
    d.size(760, 330);
    d.seq([['Chương trình C', 'giay'], ['Vỏ extern "C"', 'vang'], ['Rust', 'son']], [[0, 1, 'bo_dem_tao()', { mono: true }], [1, 2, 'Box::into_raw(Box::new(..))', { mono: true, kind: 'son' }], [0, 1, 'bo_dem_them(p, data, len)', { mono: true }], [0, 1, 'bo_dem_huy(p)', { mono: true, kind: 'luc' }], [1, 2, 'drop(Box::from_raw(p))', { mono: true, kind: 'luc' }]], { bw: 150, step: 44 });
    d.text(16, 310, 'Gọi free(p) từ phía C là hành vi không xác định: hai bên có thể dùng hai bộ cấp phát khác nhau.', { size: 12.5, kind: 'do' }); d.h = 324;
  },
};

// ---- chương 21 ----
F['ch21-quy-trinh'] = {
  cap: 'Vòng lặp tối ưu. Bước "đo lại" quan trọng không kém bước đầu: nhiều tối ưu nghe hợp lý lại không làm gì cả.',
  draw(d) {
    d.size(760, 212);
    const b = [['Đặt mục tiêu', 'ví dụ p99 < 5 ms', 'giay'], ['Đo', 'criterion, tải thật', 'muc'], ['Tìm nút thắt', 'samply, flamegraph', 'muc'], ['Sửa một thứ', 'thuật toán trước', 'son'], ['Đo lại', 'cùng điều kiện', 'muc']].map(([a, s, k], i) => d.box(6 + i * 153, 40, 134, 56, [a, s], k, { size: 13.5, sub: 11.5 })); b.slice(1).forEach((q, i) => d.arrow(b[i], q, { kind: 'muc' }));
    d.arrow(b[4], b[2], { from: 'b', to: 'b', kind: 'vang', via: [[685, 136], [379, 136]], label: 'chưa đạt: giữ nếu nhanh hơn, bỏ nếu không', lx: 532, ly: 136 }); d.arrow([685, 40], [740, 16], { from: 't', kind: 'luc', via: [[685, 16]] }); d.text(676, 20, 'đạt thì dừng', { size: 12.5, kind: 'luc', anchor: 'end', bold: true });
    d.text(6, 180, 'Thứ tự đáng thử:', { size: 12.5, bold: true }); d.text(122, 180, 'thuật toán, bố cục dữ liệu, bớt cấp phát, vector hóa, rồi mới tới cờ biên dịch.', { size: 12.5 });
  },
};
F['ch21-simd'] = {
  cap: 'Cộng tuần tự và cộng theo tám làn. Mỗi lệnh AVX cộng tám số, nhưng thứ tự cộng đã khác, nên phải được bạn cho phép.',
  draw(d) {
    d.size(760, 246);
    d.text(10, 24, 'Tuần tự: mỗi phép cộng chờ phép trước', { size: 13, bold: true }); let x = 10; for (let i = 0; i < 8; i++) { const b = d.box(x, 36, 62, 34, i ? `+x${i}` : 'x0', 'giay', M); if (i < 7) d.arrow(b, [x + 94, 53], { from: 'r', to: 'l' }); x += 94; }
    d.text(10, 112, 'Tám làn: một lệnh, tám phép cộng', { size: 13, bold: true }); const L = (y, f, k) => d.cells(150, y, [...Array(8)].map((_, i) => ({ t: f(i), k })), { w: 62, h: 30, size: 12 }); d.text(10, 144, 'thanh ghi tổng', nho()); L(124, (i) => `t${i}`, 'son'); d.text(10, 174, 'cộng x8..x15', nho()); L(154, (i) => `x${i + 8}`, 'muc'); d.arrow([398, 184], [398, 208], { kind: 'luc' }); d.box(250, 208, 296, 32, 'cuối cùng gộp t0 + t1 + ... + t7', 'luc', { size: 13 }); d.text(664, 144, 'cộng', { size: 12.5, kind: 'son', bold: true }); d.text(664, 174, 'một lượt', { size: 12.5, kind: 'son', bold: true });
  },
};
F['ch21-do'] = {
  cap: 'Cộng một triệu số `f32`, theo output ở trên. Thanh ngắn hơn là nhanh hơn.',
  draw(d) { d.size(760, 128); d.hbars(10, 8, 740, [['Tuần tự (IEEE)', 3.915, '3,92 ms', 'giay'], ['algebraic_add', 0.837, '0,84 ms', 'muc'], ['AVX2 viết tay', 0.642, '0,64 ms', 'son']], { lw: 140, tail: 90, rh: 38 }); },
};
F['ch21-cache'] = {
  cap: 'Cùng một ma trận, hai lối đi. Mỗi khung đứt là một cache line, vẽ rút gọn còn bốn số (thật ra là 16): đi theo hàng dùng trọn cả khung, đi theo cột chỉ dùng một số rồi bỏ.',
  draw(d) {
    d.size(760, 262);
    const G = (x0, name, hot, k) => { d.text(x0, 22, name, { size: 13.5, bold: true, kind: k }); for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) { const h = hot(r, c); d.box(x0 + c * 40 + (c > 3 ? 8 : 0), 36 + r * 36, 36, 28, '', h ? k : 'mo'); } for (let r = 0; r < 5; r++) [0, 168].forEach((o) => d.group(x0 + o - 3, 33 + r * 36, 162, 34, '', 'giay')); };
    G(14, 'Theo hàng: 1,7 ms', (r) => r === 0, 'luc'); d.arrow([20, 50], [330, 50], { kind: 'luc' }); G(414, 'Theo cột: 26,8 ms', (r, c) => c === 0, 'do'); d.arrow([432, 42], [432, 206], { kind: 'do' });
    d.text(14, 236, '2 lần nạp cho 8 số trong hình', { size: 12.5, kind: 'luc' }); d.text(14, 254, 'CPU đoán được và nạp sẵn line kế tiếp', nho({ size: 12 })); d.text(414, 236, '5 lần nạp cho 5 số', { size: 12.5, kind: 'do' }); d.text(414, 254, 'mỗi bước nhảy xa 8 KB', nho({ size: 12 }));
  },
};
F['ch21-bo-cuc'] = {
  cap: 'Mảng của struct và struct của mảng. Vòng lặp chỉ cần `tien` sẽ kéo theo cả những trường không dùng trong cách thứ nhất.',
  draw(d) {
    d.size(760, 196);
    d.text(10, 22, 'Vec<GiaoDich>', { ...M, bold: true }); d.cells(10, 34, [...Array(4)].flatMap(() => [{ t: 'mã', w: 40 }, { t: 'tiền', k: 'son', w: 50 }, { t: 'ngày', w: 46 }, { t: 'ghi', w: 46 }]), { h: 36, size: 11.5 }); d.text(10, 92, 'mỗi cache line chỉ một phần nhỏ là số tiền', nho());
    d.text(10, 124, 'struct { ma: Vec<_>, tien: Vec<i64>, ... }', { ...M, bold: true }); d.cells(10, 136, [...Array(14)].map(() => ({ t: 'tiền', k: 'son', w: 52 })), { h: 36, size: 11.5 }); d.text(10, 190, 'mỗi cache line chứa tám số tiền, sẵn sàng cho SIMD', nho());
  },
};

// ---- chương 22 ----
F['ch22-ba-tang'] = {
  cap: 'Ba tầng của thư viện chuẩn. Đi xuống một tầng là bớt một đòi hỏi với môi trường, và chạy được ở nhiều nơi hơn.',
  draw(d) {
    d.size(760, 226);
    [['std', 'file, mạng, luồng, HashMap', 'muc', 'Máy chủ, máy tính', 'cần hệ điều hành'], ['alloc', 'Vec, String, Box, Arc, BTreeMap', 'vang', 'Nhân hệ điều hành, wasm', 'cần một bộ cấp phát'], ['core', 'Option, Result, iterator, slice, fmt', 'son', 'Vi điều khiển, bootloader', 'chỉ cần CPU']].forEach(([a, b, k, n, c], i) => { const y = 10 + i * 72, w = 300 + i * 40, x = 190 - w / 2 + 20; d.box(x, y, w, 60, [a, b], k, { ...H, size: 15 }); d.arrow([x + w, y + 30], [470, y + 30], { kind: k, dash: true }); d.text(482, y + 26, n, { size: 13, bold: true }); d.text(482, y + 45, c, nho()); });
  },
};
const ring = (d, items, dau, so, note, k) => { d.size(760, 158); const c = d.cells(40, 40, items.map((t) => (t ? { t, k: 'luc' } : { t: '', k: 'mo' })), { w: 84, h: 46, index: true }); void c; d.arrow([82 + dau * 84, 20], [82 + dau * 84, 40], { kind: 'muc' }); d.text(92 + dau * 84, 30, 'đầu', { size: 12.5, bold: true, kind: 'muc' }); d.text(40, 132, `dau = ${dau}, so = ${so}`, M); d.text(400, 58, note[0], { size: 13.5, bold: true, kind: k }); d.text(400, 78, note[1], nho()); };
F['ch22-vong'] = {
  cap: '`VongDem<u16, 4>` trong máy POS: một mảng bốn ô và hai con số.',
  steps: [
    { cap: 'Mất mạng. Bốn giao dịch lần lượt vào hàng chờ.', draw(d) { ring(d, ['D1', 'D2', 'D3', 'D4'], 0, 4, ['day(D4) trả Ok(())', 'bộ đệm vừa đầy'], 'luc'); } },
    { cap: 'Giao dịch thứ năm tới khi bộ đệm đã đầy.', draw(d) { ring(d, ['D1', 'D2', 'D3', 'D4'], 0, 4, ['day(D5) trả Err(D5)', 'người gọi phải quyết định, khóa mã hóa vẫn nguyên'], 'do'); } },
    { cap: 'Có mạng trở lại: gửi hai giao dịch cũ nhất.', draw(d) { ring(d, ['', '', 'D3', 'D4'], 2, 2, ['lay() trả Some(D1), Some(D2)', 'chỉ dịch mốc đầu, không chép gì'], 'muc'); } },
    { cap: 'D5 vào ô số 0: vị trí `(dau + so) % N` tự quay vòng.', draw(d) { ring(d, ['D5', '', 'D3', 'D4'], 2, 3, ['(2 + 2) % 4 = 0', 'đọc theo thứ tự: D3, D4, D5'], 'luc'); } },
  ],
};
F['ch22-mot-thu-vien'] = {
  cap: 'Một thư viện, một bộ test, ba môi trường.',
  draw(d) {
    d.size(760, 250);
    const k = d.box(270, 12, 220, 62, ['chapter-22', '#![no_std]: vòng đệm, CRC'], 'son', { mono: 'head', size: 14.5, sub: 12 }), t = d.box(560, 20, 190, 46, 'một bộ test, chạy trên PC', 'luc', { size: 13 }); d.arrow(t, k, { kind: 'luc', dash: true });
    [['Firmware máy POS', 'thumbv7em-none-eabihf', '64 KB RAM, không hệ điều hành', 'vang'], ['Dịch vụ máy chủ', 'x86_64-unknown-linux-gnu', 'dùng chung với std', 'muc'], ['Trang quản trị', 'wasm32-unknown-unknown', 'chạy trong trình duyệt', 'giay']].forEach(([a, b, c, q], i) => { const x = 10 + i * 252; const e = d.box(x, 140, 236, 64, [a, b], q, { size: 14, sub: 12, mono: 'sub' }); d.arrow(k, e, { from: 'b', to: 't', kind: 'son' }); d.text(x + 118, 226, c, mid({ muted: true })); });
  },
};

module.exports = F;

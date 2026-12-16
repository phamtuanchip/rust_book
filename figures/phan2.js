// Hình của Phần 2 (chương 7–13). Cách vẽ: xem publisher/engine/svg.js.
'use strict';
const F = {};
const mid = (o = {}) => ({ anchor: 'middle', size: 12.5, ...o });
const M = { mono: true, size: 13 };

// ---- chương 7 ----
F['ch07-dau-hoi'] = {
  cap: 'Toán tử `?` là một ngã rẽ. `Ok` đi tiếp xuống dòng sau; `Err` rời hàm ngay và được đổi sang kiểu lỗi của hàm gọi.',
  draw(d) {
    d.size(760, 236);
    const a = d.box(10, 84, 168, 62, ['doc_so(...)?', 'Result<u32, LoiCauHinh>'], 'muc', { mono: true, size: 13, sub: 11 }), q = d.box(228, 76, 132, 78, 'Kết quả?', 'giay', { shape: 'diamond', size: 13 });
    const ok = d.box(438, 24, 150, 54, ['let luong = v', 'chạy dòng kế tiếp'], 'luc', { mono: 'head', size: 13 }), fr = d.box(438, 160, 150, 54, ['From::from(e)', 'đổi kiểu lỗi'], 'vang', { mono: 'head', size: 13 }), out = d.box(636, 160, 114, 54, ['return Err', 'về hàm gọi'], 'do', { mono: 'head', size: 13 }), het = d.box(636, 24, 114, 54, ['Ok(cau_hinh)', 'về hàm gọi'], 'luc', { mono: 'head', size: 12.5 });
    d.arrow(a, q, { kind: 'muc' }); d.arrow(q, ok, { from: 't', to: 'l', kind: 'luc', label: 'Ok(v)', lx: 350, ly: 51 }); d.arrow(q, fr, { from: 'b', to: 'l', kind: 'do', label: 'Err(e)', lx: 350, ly: 187 }); d.arrow(fr, out, { kind: 'do' }); d.arrow(ok, het, { kind: 'luc' });
  },
};
F['ch07-chon'] = {
  cap: 'Câu hỏi quyết định là "ai phải sửa?". Phần lớn tình huống trong ứng dụng rơi vào nhánh giữa.',
  draw(d) {
    d.size(760, 236);
    const q1 = d.box(8, 10, 236, 92, 'Vắng mặt có phải chuyện bình thường?', 'giay', { shape: 'diamond', size: 12.5 }), q2 = d.box(8, 134, 236, 92, 'Người dùng hay hệ thống sửa được?', 'giay', { shape: 'diamond', size: 12.5 });
    const a = d.box(340, 30, 150, 52, ['Option<T>', 'không có thì thôi'], 'muc', { mono: 'head', size: 14 }), b = d.box(340, 124, 150, 52, ['Result<T, E>', 'báo lỗi, thử lại'], 'luc', { mono: 'head', size: 14 }), c = d.box(340, 184, 150, 48, ['panic!', 'lập trình viên sửa code'], 'do', { mono: 'head', size: 14, sub: 11.5 });
    d.arrow(q1, a, { label: 'đúng', kind: 'muc' }); d.arrow(q1, q2, { label: 'không, là sự cố' }); d.arrow(q2, b, { from: 'r', to: 'l', label: 'được', kind: 'luc', mid: 292, lx: 276, ly: 180 }); d.arrow(q2, c, { from: 'b', to: 'l', kind: 'do', via: [[126, 230], [320, 230], [320, 208]] });
    [['Tìm khách hàng theo mã chưa từng thấy', 60], ['File thiếu, JSON sai, mạng đứt', 154], ['Chỉ số vượt biên, bất biến bị vi phạm', 212]].forEach(([t, y]) => d.text(508, y, t, { size: 12.5, muted: true }));
  },
};
F['ch07-ngu-canh'] = {
  cap: 'Mỗi tầng thêm đúng một mẩu ngữ cảnh mà chỉ nó biết. Người trực đêm đọc từ trên xuống và biết phải mở file nào.',
  draw(d) {
    d.size(760, 224);
    const b = [['main', 'không khởi động được dịch vụ', 'son'], ['doc_cau_hinh', 'đọc file /etc/app.toml', 'muc'], ['std::fs::read', 'No such file or directory', 'giay']].map(([a, s, k], i) => d.box(16, 14 + i * 72, 190, 52, [a, s], k, { mono: 'head', size: 13, sub: 11.5 }));
    d.arrow(b[2], b[1], { from: 't', to: 'b', kind: 'do', label: 'Err' }); d.arrow(b[1], b[0], { from: 't', to: 'b', kind: 'do', label: 'Err' });
    d.group(252, 10, 498, 92, 'Mất ngữ cảnh', 'do'); d.text(270, 58, 'Error: No such file or directory (os error 2)', M); d.text(270, 82, 'File nào? Ở bước nào? Phải mở mã nguồn mới biết.', { size: 12.5, muted: true });
    d.group(252, 116, 498, 98, 'Giữ ngữ cảnh', 'luc'); ['Error: khong khoi dong duoc dich vu', 'Caused by: doc file /etc/app.toml', 'Caused by: No such file or directory'].forEach((t, i) => d.text(270, 156 + i * 21, t, M));
  },
};

// ---- chương 8 ----
F['ch08-chon'] = {
  cap: 'Chọn collection bằng vài câu hỏi. Bắt đầu từ trên, dừng ở câu trả lời "đúng" đầu tiên.',
  draw(d) {
    d.size(760, 330);
    const q = [['Tra theo khóa?', 'HashMap', 'cần thứ tự khóa: BTreeMap', 'muc'], ['Chỉ cần biết có hay không?', 'HashSet', 'cần thứ tự: BTreeSet', 'muc'], ['Luôn lấy phần tử lớn nhất trước?', 'BinaryHeap', 'nhỏ nhất trước: bọc Reverse', 'vang'], ['Thêm, bớt ở cả hai đầu?', 'VecDeque', 'hàng đợi, bộ đệm vòng', 'luc'], ['Còn lại', 'Vec', 'khoảng 90% trường hợp', 'son']];
    let prev;
    q.forEach(([t, r, s, k], i) => {
      const y = 10 + i * 64, b = d.box(10, y, 274, 46, t, 'giay', { shape: 'pill', size: 13 }), c = d.box(386, y, 132, 46, r, k, { mono: true, size: 14 });
      d.arrow(b, c, { kind: k, label: i < 4 ? 'đúng' : undefined }); d.text(536, y + 28, s, { size: 12.5, muted: true });
      if (prev) d.arrow(prev, b, { from: 'b', to: 't' }); prev = b;
    });
  },
};
const o = (n, cap, k) => [...Array(cap)].map((_, i) => (i < n ? { t: i + 1, k } : { t: '', k: 'mo' }));
F['ch08-tang-truong'] = {
  cap: 'Một `Vec<i32>` lớn dần. Sức chứa tăng gấp đôi, nên số lần dọn nhà rất ít so với số lần `push`.',
  steps: [
    { cap: '`Vec::new()` chưa cấp phát gì. Lần `push` đầu tiên xin chỗ cho 4 phần tử.', draw(d) { d.size(760, 120); d.text(10, 60, 'len 1, cap 4', M); d.cells(150, 34, o(1, 4, 'son'), { w: 36, h: 40 }); d.text(320, 60, '3 lần push tiếp theo không tốn cấp phát nào', { size: 12.5, muted: true }); } },
    { cap: 'Phần tử thứ 5 không còn chỗ: xin vùng 8 ô, chép 4 phần tử sang, trả vùng cũ.', draw(d) { d.size(760, 120); d.text(10, 34, 'cũ', M); d.cells(60, 10, o(4, 4, 'mo'), { w: 36, h: 36 }); d.text(10, 92, 'mới', M); const b = d.cells(60, 68, o(5, 8, 'son'), { w: 36, h: 36 }); d.arrow([132, 46], [132, 68], { kind: 'vang' }); void b; d.text(370, 34, 'mọi tham chiếu vào đây sẽ treo', { size: 12.5, kind: 'do', bold: true }); d.arrow([362, 30], [212, 30], { kind: 'do', dash: true }); d.text(370, 92, 'len 5, cap 8: chép 4 phần tử', { size: 12.5 }); } },
    { cap: 'Để có 1 000 phần tử cần 9 lần cấp phát. Với `with_capacity(1000)` chỉ cần 1.', draw(d) { d.size(760, 120); [4, 8, 16, 32, 64, 128, 256, 512, 1024].reduce((x, c, i) => { const w = 14 + Math.log2(c) * 8.2; d.box(x, 30, w, 40, String(c), i === 8 ? 'son' : 'vang', { mono: true, size: 12 }); return x + w + 10; }, 10); d.text(10, 100, 'sức chứa sau mỗi lần dọn nhà', { size: 12.5, muted: true }); } },
  ],
};
F['ch08-vong'] = {
  cap: '`VecDeque` là một vòng tròn trên một mảng thẳng. Lấy ở đầu chỉ dịch mốc `đầu`, không dời phần tử nào.',
  draw(d) {
    d.size(760, 218);
    const it = (a) => a.map((t) => (t ? { t, k: 'luc' } : { t: '', k: 'mo' }));
    d.text(10, 30, 'VecDeque, sau khi lấy A và B ra rồi thêm G, H', { size: 13, bold: true }); d.cells(60, 64, it(['G', 'H', '', 'C', 'D', 'E', 'F']), { w: 56, h: 40, index: true }); d.arrow([256, 46], [256, 64], { kind: 'muc' }); d.text(266, 56, 'đầu', { size: 12.5, kind: 'muc', bold: true }); d.arrow([144, 46], [144, 64], { kind: 'son' }); d.text(154, 56, 'cuối', { size: 12.5, kind: 'son', bold: true }); d.text(476, 90, 'đọc: C D E F, rồi vòng lại G H', { size: 12.5, muted: true });
    d.text(10, 152, 'Vec::remove(0)', { size: 13, bold: true, mono: true }); d.cells(60, 166, [{ t: '', k: 'mo' }, ...['B', 'C', 'D', 'E', 'F'].map((t) => ({ t, k: 'do' }))], { w: 56, h: 40 }); d.arrow([400, 186], [440, 186], { kind: 'do', plain: true }); d.text(450, 191, 'cả năm phần tử phải dịch sang trái', { size: 12.5, kind: 'do' });
  },
};
F['ch08-swiss'] = {
  cap: 'Một lần tra cứu trong `HashMap`. CPU so 16 byte điều khiển cùng lúc, nên thường chỉ phải so khóa thật đúng một lần.',
  draw(d) {
    d.size(760, 232);
    const k = d.box(10, 20, 112, 48, '"GD-7781"', 'giay', M), h = d.box(168, 20, 124, 48, ['SipHash', 'băm 64 bit'], 'muc', { size: 13 }); d.arrow(k, h);
    const a = d.box(346, 8, 170, 34, 'chọn nhóm 16 ô', 'vang', { size: 12.5 }), b = d.box(346, 50, 170, 34, '7 bit dấu vân tay: 5A', 'son', { size: 12.5 }); d.arrow(h, a, { from: 'r', to: 'l', mid: 318 }); d.arrow(h, b, { from: 'r', to: 'l', mid: 318 });
    d.text(10, 122, 'điều khiển', { size: 12.5, muted: true });
    const c = ['1F', '--', '5A', '07', '--', '33', '--', '61', '5A', '--', '12', '--', '--', '48', '--', '0C'];
    d.cells(96, 100, c.map((t) => ({ t, k: t === '5A' ? 'son' : t === '--' ? 'mo' : 'giay' })), { w: 40, h: 34, size: 12 }); d.arrow([600, 84], [600, 100], { kind: 'vang', plain: true }); d.line(516, 25, 600, 25, 'vang'); d.line(600, 25, 600, 100, 'vang');
    d.text(10, 190, 'ô dữ liệu', { size: 12.5, muted: true }); const x = d.box(126, 168, 100, 38, '"GD-0042"', 'do', { mono: true, size: 12 }), y = d.box(366, 168, 100, 38, '"GD-7781"', 'luc', { mono: true, size: 12 }); d.arrow([196, 134], x, { to: 't', kind: 'son', straight: true, tf: 0.7 }); d.arrow([436, 134], y, { to: 't', kind: 'son', straight: true, tf: 0.7 }); d.text(176, 224, 'trùng dấu, khác khóa', mid({ kind: 'do' })); d.text(416, 224, 'đúng khóa', mid({ kind: 'luc', bold: true }));
    d.text(500, 192, '14 ô còn lại bị loại bằng', { size: 12.5, muted: true }); d.text(500, 210, 'một lệnh SIMD duy nhất', { size: 12.5, muted: true });
  },
};

// ---- chương 9 ----
F['ch09-ke-thua'] = {
  cap: 'Cùng một bài toán, hai cách tổ chức. Bên trái, sửa một lớp cha có thể làm hỏng con cháu ở nhánh khác. Bên phải, mỗi ngân hàng chỉ phụ thuộc vào hợp đồng.',
  draw(d) {
    d.size(760, 330);
    d.group(6, 8, 366, 314, 'Kế thừa (Java cũ)', 'do'); const s = { size: 12 }, B = (x, y, w, t, k = 'giay') => d.box(x, y, w, 34, t, k, s);
    const a = B(100, 38, 180, 'AbstractBankAdapter'), b = B(90, 92, 200, 'AbstractIso8583Adapter', 'do'), c = B(20, 146, 168, 'AbstractBcdAmount'), e = B(200, 146, 160, 'AbstractAsciiAmount'), g = B(20, 204, 78, 'BankA'), h = B(110, 204, 78, 'BankB'), f = B(240, 204, 80, 'BankF', 'do'), v = B(104, 262, 90, 'BankBV2');
    [[a, b], [b, c], [b, e], [c, g], [c, h], [h, v]].forEach(([p, q]) => d.arrow(p, q, { from: 'b', to: 't', straight: true })); d.arrow(e, f, { from: 'b', to: 't', straight: true, kind: 'do' });
    d.text(210, 278, 'sửa ở đây cho A,', { size: 12, kind: 'do' }); d.text(210, 294, 'hỏng ở F', { size: 12, kind: 'do', bold: true });
    d.group(388, 8, 366, 314, 'Trait (Rust)', 'luc'); const t = d.box(428, 44, 286, 92, ['trait DinhDangNganHang', 'ma_bin(), doc_so_tien()', 'kiem_tra_do_dai() có sẵn mặc định'], 'son', { mono: 'head', size: 13, sub: 12 });
    ['BankA', 'BankB', 'BankBV2', 'BankF'].forEach((n, i) => { const q = d.box(402 + i * 86, 204, 78, 44, n, 'muc', s); d.arrow(q, t, { from: 't', to: 'b', kind: 'luc', straight: true, tf: 0.14 + i * 0.24, dash: true }); }); d.text(571, 172, 'impl', mid({ mono: true, kind: 'luc' })); d.text(571, 286, 'không ai biết tới ai,', mid({ muted: true })); d.text(571, 304, 'không có tầng nào bị giấu', mid({ muted: true }));
  },
};
F['ch09-don-hinh'] = {
  cap: 'Monomorphization: bạn viết một hàm, trình biên dịch sinh ra đúng những bản được dùng tới.',
  draw(d) {
    d.size(760, 204);
    const g = d.box(10, 70, 190, 66, ['lon_nhat<T>', 'T: PartialOrd + Copy'], 'son', { mono: true, size: 14, sub: 11.5 }), r = d.box(262, 76, 120, 54, ['rustc', 'xem các chỗ gọi'], 'giay', { mono: 'head' }); d.arrow(g, r, { kind: 'son' });
    [['lon_nhat::<i32>', 'so sánh số nguyên', 12], ['lon_nhat::<f64>', 'so sánh số thực', 76], ['lon_nhat::<char>', 'so sánh ký tự', 140]].forEach(([a, s, y]) => d.arrow(r, d.box(452, y, 160, 52, [a, s], 'muc', { mono: 'head', size: 13 }), { from: 'r', to: 'l', kind: 'muc' }));
    d.text(630, 98, 'mỗi bản tối ưu', { size: 12.5, muted: true }); d.text(630, 116, 'riêng, gọi thẳng', { size: 12.5, muted: true });
  },
};
F['ch09-goi-ham'] = {
  cap: 'Gọi trực tiếp và gọi qua vtable. `&dyn` mang theo hai con trỏ: một tới dữ liệu, một tới bảng phương thức của kiểu thật.',
  draw(d) {
    d.size(760, 270);
    d.group(6, 8, 748, 72, 'fn f<T: HinhHoc>(x: &T)', 'luc'); d.arrow(d.box(30, 34, 130, 36, 'x.dien_tich()', 'giay', M), d.box(300, 34, 180, 36, 'Vuong::dien_tich', 'luc', M), { kind: 'luc', label: 'nhảy thẳng' }); d.text(500, 57, 'thường được chèn luôn vào chỗ gọi', { size: 12.5, muted: true });
    d.group(6, 94, 748, 168, 'fn f(x: &dyn HinhHoc)', 'muc'); const x = d.fields(26, 124, 150, 'x: 16 byte', [['data', '●'], ['vtable', '●']], 'muc', { lw: 66 }), o1 = d.box(248, 120, 130, 40, 'Vuong(2.0)', 'giay', { mono: true, size: 11 }), vt = d.fields(248, 180, 190, 'vtable của Vuong', [['dien_tich', '●'], ['ten, drop...', '●']], 'vang', { lw: 110 }), f = d.box(530, 196, 180, 38, 'Vuong::dien_tich', 'luc', M);
    d.arrow(x.at(0), o1, { from: 'r', to: 'l', kind: 'muc' }); d.arrow(x.at(1), vt.at(0), { from: 'r', to: 'l', kind: 'muc', mid: 206 }); d.arrow(vt.at(0), f, { from: 'r', to: 'l', kind: 'luc' }); d.text(530, 140, 'thêm hai lần đọc bộ nhớ,', { size: 12.5, muted: true }); d.text(530, 158, 'và không chèn thẳng được', { size: 12.5, muted: true });
  },
};
F['ch09-orphan'] = {
  cap: 'Orphan rule: ít nhất một trong hai, trait hoặc kiểu, phải là của bạn.',
  draw(d) {
    d.size(760, 214);
    d.text(340, 24, 'kiểu của bạn', mid({ bold: true })); d.text(588, 24, 'kiểu của người khác', mid({ bold: true })); d.text(14, 78, 'trait của bạn', { size: 12.5, bold: true }); d.text(14, 164, 'trait của người khác', { size: 12.5, bold: true });
    d.box(224, 38, 232, 76, ['impl HinhHoc for Vuong', 'được'], 'luc', { mono: 'head', size: 12.5, sub: 13 }); d.box(472, 38, 232, 76, ['impl HinhHoc for f64', 'được'], 'luc', { mono: 'head', size: 12.5, sub: 13 }); d.box(224, 126, 232, 76, ['impl Display for Vuong', 'được'], 'luc', { mono: 'head', size: 12.5, sub: 13 }); d.box(472, 126, 232, 76, ['impl Display for Vec<i32>', 'E0117: không được'], 'do', { mono: 'head', size: 12.5, sub: 13 });
  },
};

// ---- chương 10 ----
F['ch10-vung-song'] = {
  cap: "Mỗi thanh là khoảng một giá trị còn hợp lệ. `'a` không thể dài hơn phần chung của `a` và `b`, nên `kq` chỉ dùng được tới hết khối trong.",
  draw(d) {
    d.size(760, 246);
    ['let a = String::from("lifetime");', 'let kq;', '{', '    let b = String::from("borrow");', '    kq = dai_hon(&a, &b);', '    println!("{kq}");', '}', 'println!("{kq}");'].forEach((t, i) => { d.text(10, 48 + i * 26, String(i + 1), { mono: true, size: 12, muted: true }); d.text(34, 48 + i * 26, t, { mono: true, size: 13, kind: i === 7 ? 'do' : undefined }); });
    [['a', 376, 32, 204, 'muc'], ['b', 452, 110, 98, 'luc'], ["'a", 528, 136, 72, 'son']].forEach(([t, x, y, h, k]) => { d.text(x + 10, 20, t, mid({ mono: true, bold: true, kind: k, size: 14 })); d.bar(x, y, 20, h, k); });
    d.line(340, 208, 740, 208, 'mo', true); d.text(568, 160, 'phần chung của a và b,', { size: 12.5, muted: true }); d.text(568, 178, 'kể từ lúc mượn', { size: 12.5, muted: true }); d.text(568, 228, 'E0597: b đã mất', { size: 13, kind: 'do', bold: true });
  },
};
F['ch10-zero-copy'] = {
  cap: 'Parser zero-copy. Mỗi trường là một cửa sổ nhìn vào bộ đệm file, nên một triệu giao dịch không sinh ra một triệu chuỗi nhỏ.',
  draw(d) {
    d.size(760, 286);
    d.text(10, 26, 'bộ đệm: cả file, cấp phát đúng một lần', { size: 13, bold: true });
    d.cells(10, 40, [{ t: 'GD7781', k: 'muc', w: 120 }, { t: '|', w: 22 }, { t: '00110042', k: 'luc', w: 140 }, { t: '|', w: 22 }, { t: '250000', k: 'mo', w: 110 }, { t: '|', w: 22 }, { t: 'thanh toan hoa don', k: 'vang', w: 230 }, { t: '\\n', w: 40 }], { h: 42 });
    d.fields(150, 130, 330, 'DongSaoKe<\'a>', [['ma', '&str', 'muc'], ['tai_khoan', '&str', 'luc'], ['so_tien', '250000 (u64, đã đổi ra số)'], ['noi_dung', '&str', 'vang']], 'son', { lw: 110, rh: 30 });
    d.arrow([150, 168], [70, 82], { kind: 'muc', via: [[70, 168]] }); d.arrow([260, 130], [222, 82], { kind: 'luc', straight: true }); d.arrow([480, 258], [560, 82], { kind: 'vang', via: [[560, 258]] });
    d.text(580, 150, 'con trỏ và độ dài,', { size: 12.5, muted: true }); d.text(580, 168, '16 byte mỗi trường,', { size: 12.5, muted: true }); d.text(580, 186, 'không chép nội dung', { size: 12.5, muted: true });
  },
};
F['ch10-luoc-bo'] = {
  cap: "Ba quy tắc lược bỏ dưới dạng lưu đồ. Chỉ nhánh cuối cùng mới buộc bạn viết `'a`.",
  draw(d) {
    d.size(760, 252);
    const q = [['Kết quả có chứa tham chiếu?', 'không cần nghĩ tới lifetime', 'không'], ['Chỉ có đúng một lifetime đầu vào?', 'kết quả lấy từ đầu vào đó', 'đúng'], ['Là phương thức có &self?', 'kết quả lấy từ self', 'đúng']]; let p;
    q.forEach(([t, r, l], i) => { const b = d.box(10, 8 + i * 62, 280, 44, t, 'giay', { shape: 'pill', size: 13 }), c = d.box(392, 8 + i * 62, 250, 44, r, 'luc', { size: 13 }); d.arrow(b, c, { kind: 'luc', label: l }); if (p) d.arrow(p, b, { from: 'b', to: 't' }); p = b; });
    const e = d.box(10, 198, 280, 46, "Bạn phải viết 'a", 'son', { size: 13.5 }); d.arrow(p, e, { from: 'b', to: 't', kind: 'son' }); d.text(310, 226, 'ví dụ: dai_hon(x: &str, y: &str) -> &str', { size: 12.5, mono: true });
  },
};

// ---- chương 11 ----
F['ch11-bac-fn'] = {
  cap: 'Ba trait của closure lồng vào nhau. Hàm đòi `FnOnce` nhận được mọi closure; hàm đòi `Fn` chỉ nhận vòng trong cùng.',
  draw(d) {
    d.size(760, 250);
    d.box(8, 8, 430, 234, '', 'vang'); d.text(28, 34, 'FnOnce: gọi được ít nhất một lần', { size: 13, bold: true }); d.box(40, 50, 366, 178, '', 'muc'); d.text(58, 76, 'FnMut: gọi nhiều lần, có sửa', { size: 13, bold: true }); d.box(74, 92, 298, 122, '', 'luc'); d.text(92, 118, 'Fn: gọi nhiều lần, chỉ đọc', { size: 13, bold: true }); d.text(92, 150, '|x| x * he_so', M); d.text(92, 176, 'i32::abs', M);
    [['move || ten + " da tieu thu"', 'tiêu thụ ten, chỉ một lần', 34, 'vang'], ['|| dem += 1', 'sửa dem', 108, 'muc'], ['|x| x * he_so', 'chỉ đọc he_so', 182, 'luc']].forEach(([a, b, y, k]) => { d.box(470, y, 282, 54, [a, b], k, { mono: 'head', size: 12.5, sub: 12 }); });
    d.arrow([470, 61], [438, 61], { kind: 'vang' }); d.arrow([470, 135], [406, 135], { kind: 'muc' }); d.arrow([470, 206], [372, 206], { kind: 'luc' });
  },
};
F['ch11-closure'] = {
  cap: 'Bên dưới, closure là một struct do trình biên dịch sinh ra. `move` quyết định trường bên trong là tham chiếu hay giá trị.',
  draw(d) {
    d.size(760, 196);
    const h = d.box(14, 70, 120, 44, 'he_so = 3', 'son', M);
    d.text(250, 30, '|x| x * he_so', { ...M, bold: true }); d.fields(250, 42, 180, '', [['he_so', '&i32 ●']], 'muc', { rh: 34 }); d.arrow([250, 59], h, { to: 'r', kind: 'muc', tf: 0.3, straight: true }); d.text(450, 56, 'mượn: không được sống lâu', { size: 12.5, muted: true }); d.text(450, 74, 'hơn biến he_so', { size: 12.5, muted: true });
    d.text(250, 124, 'move |x| x * he_so', { ...M, bold: true }); d.fields(250, 136, 180, '', [['he_so', 'i32 = 3']], 'luc', { rh: 34 }); d.arrow(h, [250, 153], { from: 'b', to: 'l', kind: 'luc', label: 'chép hoặc chuyển', lx: 160, ly: 153 }); d.text(450, 150, 'sở hữu: đi đâu cũng được,', { size: 12.5, muted: true }); d.text(450, 168, 'trả ra khỏi hàm, sang luồng khác', { size: 12.5, muted: true });
  },
};
F['ch11-duong-ong'] = {
  cap: 'Iterator lười xử lý từng phần tử một: mỗi đơn hàng đi hết đường ống rồi mới tới đơn kế tiếp. Không có mảng trung gian giữa các bước.',
  draw(d) {
    d.size(760, 262);
    const xs = [['An', 120, true], ['Binh', 80, false], ['An', 50, true]];
    ['iter()', 'filter(da_tra)', 'map(so_tien)', 'sum()'].forEach((t, i) => { d.text(130 + i * 180, 24, t, mid({ mono: true, bold: true, size: 13 })); d.line(130 + i * 180, 34, 130 + i * 180, 206, 'mo', true); });
    xs.forEach(([n, v, ok], i) => { const y = 42 + i * 58, a = d.box(66, y, 128, 42, `${n}, ${v}`, 'giay', M), b = d.box(246, y, 128, 42, ok ? 'giữ lại' : 'bỏ', ok ? 'luc' : 'mo', { size: 13 }); d.arrow(a, b, { kind: ok ? 'luc' : 'mo' }); d.text(20, y + 27, `lượt ${i + 1}`, { size: 12, muted: true }); if (ok) { const c = d.box(426, y, 128, 42, String(v), 'luc', M), e = d.box(606, y, 128, 42, i ? '120 + 50' : '0 + 120', 'son', M); d.arrow(b, c, { kind: 'luc' }); d.arrow(c, e, { kind: 'luc' }); } });
    d.arrow([734, 236], [20, 236], { kind: 'muc', dash: true, label: 'sum gọi next(), lời gọi truyền ngược về iter()', lx: 380, ly: 236 });
  },
};

// ---- chương 12 ----
F['ch12-ba-khai-niem'] = {
  cap: 'Một package có thể sinh ra nhiều crate, mỗi crate là một cây module. Binary dùng thư viện cùng package như người ngoài.',
  draw(d) {
    d.size(760, 290);
    d.group(6, 8, 748, 274, 'Package chapter-12 (một file Cargo.toml)', 'giay');
    d.group(24, 42, 470, 226, 'Crate thư viện: src/lib.rs', 'son'); d.group(514, 42, 224, 226, 'Crate binary: src/bin/modules.rs', 'muc');
    const o2 = { mono: 'head', size: 13, sub: 11.5 }, r = d.box(194, 72, 130, 42, 'crate', 'son', M), k = d.box(60, 146, 130, 42, ['kho', 'pub'], 'luc', o2), n = d.box(322, 146, 150, 42, ['noi_bo', 'riêng tư'], 'mo', o2), s = d.box(40, 214, 130, 42, ['san_pham', 'pub'], 'luc', o2), t = d.box(184, 214, 130, 42, ['ton_kho', 'pub'], 'luc', o2);
    [[r, k], [r, n], [k, s], [k, t]].forEach(([a, b]) => d.arrow(a, b, { from: 'b', to: 't' }));
    const m = d.box(550, 146, 152, 42, 'fn main()', 'muc', M); d.arrow(m, r, { from: 't', to: 'r', kind: 'luc', label: 'qua API pub', lx: 560, ly: 93 }); d.arrow(m, n, { from: 'l', to: 'r', kind: 'do', dash: true, straight: true }); d.text(626, 212, 'noi_bo: E0603,', mid({ kind: 'do' })); d.text(626, 230, 'không nhìn thấy được', mid({ kind: 'do' }));
  },
};
F['ch12-the'] = {
  cap: 'Kiến trúc workspace của thư viện thẻ. Mũi tên là "phụ thuộc vào". Sửa định dạng một ngân hàng không động tới `the-core`.',
  draw(d) {
    d.size(760, 300);
    d.text(380, 18, 'Bên dùng', mid({ muted: true })); const a = d.box(60, 28, 180, 46, ['Dịch vụ Java, Go cũ', 'gọi qua C ABI'], 'giay', { size: 13 }), c = d.box(520, 28, 180, 46, ['Đội vận hành', 'kiểm tra file sao kê'], 'giay', { size: 13 });
    d.group(20, 92, 720, 200, 'Workspace', 'son'); const o2 = { mono: 'head', size: 14, sub: 12 }, f = d.box(60, 120, 180, 48, ['the-ffi', 'extern "C", chương 20'], 'vang', o2), l = d.box(520, 120, 180, 48, ['the-cli', 'công cụ dòng lệnh'], 'vang', o2), n = d.box(262, 170, 236, 48, ['the-ngan-hang', 'mỗi ngân hàng một module'], 'muc', o2), k = d.box(262, 236, 236, 48, ['the-core', 'kiểu dữ liệu, parser, không dep'], 'son', o2);
    d.arrow(a, f); d.arrow(c, l); d.arrow(f, n, { from: 'b', to: 'l', kind: 'muc', ff: 0.65 }); d.arrow(l, n, { from: 'b', to: 'r', kind: 'muc', ff: 0.35 }); d.arrow(n, k, { kind: 'son' }); d.arrow(f, k, { from: 'b', to: 'l', kind: 'son', ff: 0.3 }); d.arrow(l, k, { from: 'b', to: 'r', kind: 'son', ff: 0.7 });
  },
};
F['ch12-feature'] = {
  cap: 'Cargo hợp nhất feature: cả cây phụ thuộc dùng chung một bản `serde`, với hợp của mọi feature được yêu cầu.',
  draw(d) {
    d.size(760, 190);
    const u = d.box(10, 70, 130, 48, 'ứng dụng', 'giay'), a = d.box(212, 18, 150, 54, ['crate A', 'serde + derive'], 'muc', { size: 13 }), b = d.box(212, 116, 150, 54, ['crate B', 'serde'], 'muc', { size: 13 }), s = d.box(470, 62, 150, 64, ['serde', 'derive: bật'], 'son', { mono: 'head', size: 14 });
    [[u, a], [u, b], [a, s], [b, s]].forEach(([p, q]) => d.arrow(p, q, { from: 'r', to: 'l', kind: 'muc' })); d.text(634, 84, 'biên dịch', { size: 12.5, muted: true }); d.text(634, 102, 'đúng một lần', { size: 12.5, muted: true }); d.text(450, 152, 'B cũng nhận derive: vì vậy feature', { size: 12.5, muted: true }); d.text(450, 170, 'chỉ được thêm, không được bớt', { size: 12.5, muted: true });
  },
};

// ---- chương 13 ----
F['ch13-ba-cua'] = {
  cap: 'Ba cửa kiểm duyệt mà mọi thay đổi phải đi qua, dù do người hay AI viết. Cửa rẻ đặt trước, cửa đắt đặt sau.',
  draw(d) {
    d.size(760, 226);
    const a = d.box(8, 72, 108, 60, ['Thay đổi', 'người, AI'], 'giay', { size: 13 }), b = d.box(168, 62, 142, 80, ['Cửa 1: máy đọc', 'cargo check, clippy', 'vài giây'], 'son', { size: 13 }), c = d.box(364, 62, 152, 80, ['Cửa 2: test', 'triệu gói tin vàng, property test', 'vài phút'], 'vang', { size: 13, sub: 11.5 }), e = d.box(570, 62, 120, 80, ['Cửa 3: người', 'nghiệp vụ', 'vài giờ'], 'muc', { size: 13 });
    d.arrow(a, b); d.arrow(b, c, { kind: 'luc' }); d.arrow(c, e, { kind: 'luc' }); d.arrow([690, 102], [748, 102], { kind: 'luc' }); d.text(719, 90, 'gộp', mid({ kind: 'luc', bold: true }));
    [[b, 239, 176], [c, 440, 192], [e, 630, 208]].forEach(([q, x, y], i) => d.arrow(q, a, { from: 'b', to: 'b', kind: 'do', dash: i > 0, via: [[x, y], [40 + i * 22, y]], tf: 0.3 + i * 0.2 })); d.text(330, 44, 'lỗi bị chặn càng sớm thì sửa càng rẻ', mid({ muted: true, anchor: 'start' }));
  },
};
F['ch13-ba-loai'] = {
  cap: 'Ba loại test nhìn thư viện từ ba vị trí khác nhau.',
  draw(d) {
    d.size(760, 236);
    d.group(252, 8, 256, 220, 'Crate thư viện', 'son'); d.box(276, 42, 208, 40, 'hàm pub', 'luc', { size: 13 }); d.box(276, 94, 208, 40, 'hàm riêng tư', 'giay', { size: 13 }); d.box(276, 160, 208, 52, ['mod tests', 'unit test, cùng file'], 'vang', { mono: 'head', size: 13 }); d.arrow([340, 160], [340, 134], { kind: 'vang' }); d.arrow([484, 186], [484, 62], { kind: 'vang', via: [[498, 186], [498, 62]] });
    d.arrow(d.box(10, 36, 176, 56, ['tests/tich_hop.rs', 'integration test'], 'muc', { mono: 'head', size: 13 }), [276, 62], { from: 'r', to: 'l', kind: 'muc' }); d.text(10, 118, 'một crate riêng, thấy thư viện', { size: 12, muted: true }); d.text(10, 135, 'đúng như người dùng thấy', { size: 12, muted: true });
    d.arrow(d.box(576, 36, 176, 56, ['/// ví dụ', 'doc test'], 'muc', { mono: 'head', size: 13 }), [484, 56], { from: 'l', to: 'r', kind: 'muc' }); d.text(576, 118, 'tài liệu tự kiểm tra:', { size: 12, muted: true }); d.text(576, 135, 'ví dụ sai thì test đỏ', { size: 12, muted: true });
  },
};
F['ch13-thu-nho'] = {
  cap: 'Property test: sinh ngẫu nhiên, gặp lỗi thì thu nhỏ về phản ví dụ đơn giản nhất. Số liệu lấy từ lần chạy thật trong phần lời giải.',
  draw(d) {
    d.size(760, 214);
    const g = d.box(10, 28, 140, 56, ['Bộ sinh', 'đầu vào ngẫu nhiên'], 'muc', { size: 13 }), h = d.box(212, 28, 140, 56, ['chia_phan', 'hàm cần kiểm'], 'giay', { size: 13, mono: 'head' }), q = d.box(408, 14, 160, 84, 'Tổng có bảo toàn?', 'giay', { shape: 'diamond', size: 12.5 }), s = d.box(408, 142, 160, 56, ['Thu nhỏ', 'giảm dần, thử lại'], 'vang', { size: 13 }), r = d.box(212, 142, 140, 56, ['Phản ví dụ', 'tong = 1, n = 2'], 'do', { size: 13, mono: 'sub' });
    d.arrow(g, h, { kind: 'muc' }); d.arrow(h, q, { kind: 'muc' }); d.arrow(q, s, { kind: 'do', label: 'không' }); d.arrow(s, r, { kind: 'do' }); d.arrow(q, g, { from: 't', to: 't', kind: 'luc', via: [[488, 8], [80, 8]] }); d.text(590, 52, 'có: thử đầu vào khác,', { size: 12.5, kind: 'luc' }); d.text(590, 70, 'hàng nghìn lần', { size: 12.5, kind: 'luc' });
  },
};

module.exports = F;

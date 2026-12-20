// Hình của trang chủ và Phần 1 (chương 1–6). Cách vẽ: xem publisher/engine/svg.js.
'use strict';
const F = {};
const mid = (o = {}) => ({ anchor: 'middle', size: 12.5, ...o });

F['ban-do-sach'] = {
  cap: 'Đường đi của cuốn sách. Phần 1 là nền bắt buộc; đã quen Rust thì vào thẳng Phần 3, người ra quyết định có thể đọc chương 1 rồi sang Phần 4.',
  draw(d) {
    d.size(760, 250);
    const p = [['Nền tảng', 'chương 1–6'], ['Trung cấp', 'chương 7–13'], ['Nâng cao', 'chương 14–22'], ['Dự án thực tế', 'chương 23–27'], ['Rust và GPU', 'chương 28–31']];
    const b = p.map(([t, s], i) => d.box(10 + i * 152, 84, 132, 82, [`Phần ${i + 1}`, t, s], i === 0 ? 'son' : i < 3 ? 'muc' : 'luc', { sub: 12.5 }));
    for (let i = 0; i < 4; i++) d.arrow(b[i], b[i + 1], { kind: 'muc' });
    d.arrow(b[0], b[3], { from: 't', to: 't', kind: 'luc', dash: true, via: [[76, 40], [532, 40]], label: 'người ra quyết định: có nên chuyển không?', lx: 304, ly: 40 });
    d.arrow([60, 218], b[2], { to: 'b', kind: 'muc', dash: true, via: [[380, 218]], label: 'đã biết Rust cơ bản', lx: 210, ly: 218 });
    const end = d.box(586, 200, 164, 38, 'Phần 6: tra cứu', 'giay', { size: 12.5 });
    d.arrow(b[4], end, { from: 'b', to: 't', straight: true, ff: 0.5 });
  },
};

F['ch01-can-bang'] = {
  cap: 'Mỗi ngôn ngữ chọn một điểm cân bằng giữa kiểm soát máy và được bảo vệ. Vị trí chỉ mang tính định tính, theo bảng so sánh ở mục 6.',
  draw(d) {
    d.size(760, 372);
    d.arrow([64, 330], [736, 330]); d.arrow([64, 330], [64, 18]);
    d.text(400, 358, 'Ngôn ngữ đảm bảo an toàn bộ nhớ nhiều hơn →', mid({ size: 13, muted: true }));
    d.raw('<text class="t muted" transform="translate(40 176) rotate(-90)" font-size="13" text-anchor="middle">Kiểm soát máy và tốc độ →</text>');
    d.group(84, 34, 230, 120, 'Nhanh nhưng nguy hiểm', 'do');
    d.box(102, 72, 92, 60, ['C', '1972']); d.box(206, 72, 92, 60, ['C++', '1985']);
    d.group(400, 180, 326, 136, 'An toàn nhờ bộ thu gom rác', 'muc');
    d.box(418, 216, 92, 60, ['Go', '2009']); d.box(522, 226, 92, 60, ['Java', '1995']); d.box(626, 240, 86, 60, ['Python', '1991']);
    d.group(516, 34, 210, 122, 'Từng được xem là bất khả', 'luc');
    d.box(556, 68, 130, 68, ['Rust', '1.0 năm 2015'], 'son', { size: 18 });
    d.arrow([314, 100], [512, 100], { kind: 'son', dash: true, label: 'kiểm tra lúc biên dịch\nthay cho GC' });
  },
};

F['ch01-lich-su'] = {
  cap: 'Từ chiếc thang máy hỏng đến phiên bản thứ một trăm: những cột mốc được nhắc trong chương.',
  draw(d) {
    d.size(760, 290);
    d.timeline([['2006', 'Dự án cá nhân', 'Graydon Hoare bắt đầu viết Rust'], ['2010', 'Mozilla công bố', 'nhắm tới engine trình duyệt'], ['2015', 'Rust 1.0', 'cam kết ổn định', 'son'], ['2021', 'Rust Foundation', 'tổ chức phi lợi nhuận'], ['2022', 'Vào nhân Linux', 'bản 6.1, sau 31 năm chỉ có C', 'muc'], ['2024', 'Android còn 24%', 'tỉ lệ lỗ hổng bộ nhớ, từ 76%', 'luc'], ['2026', 'Rust 1.100', 'phiên bản của sách', 'son']], { y: 148 });
  },
};

F['ch01-android'] = {
  cap: 'Tỉ trọng lỗi an toàn bộ nhớ trong số lỗ hổng của Android, theo Google công bố. Phần lớn code cũ vẫn còn đó: thứ thay đổi là code mới.',
  draw(d) {
    d.size(760, 104);
    d.hbars(10, 8, 740, [['Năm 2019', 76, '76%', 'do'], ['Năm 2024', 24, '24%', 'luc']], { lw: 110, max: 100, tail: 60, rh: 46 });
  },
};

F['ch01-vong-ai'] = {
  cap: 'Vì sao AI và Rust hợp nhau: phần lớn lỗi bộ nhớ bị chặn trong vòng lặp tự động, trước khi tới người review.',
  draw(d) {
    d.size(760, 262);
    const a = d.box(16, 88, 128, 62, ['AI agent', 'viết hoặc sửa code'], 'muc'), c = d.box(218, 80, 158, 78, ['Trình biên dịch', 'kiểu, ownership, data race'], 'son'), t = d.box(452, 88, 124, 62, ['Bộ test', 'dữ liệu vàng'], 'vang'), h = d.box(638, 88, 112, 62, ['Con người', 'nghiệp vụ'], 'luc');
    d.arrow(a, c, { kind: 'muc' }); d.arrow(c, t, { kind: 'luc', label: 'sạch', ly: 106 }); d.arrow(t, h, { kind: 'luc', label: 'đạt', ly: 106 });
    d.arrow(c, a, { from: 'b', to: 'b', kind: 'do', via: [[297, 204], [80, 204]], label: 'mã lỗi, vị trí, gợi ý sửa', lx: 188, ly: 204 });
    d.arrow(t, a, { from: 't', to: 't', kind: 'do', dash: true, via: [[514, 32], [80, 32]], label: 'kết quả khác hệ thống cũ', lx: 297, ly: 32 });
    d.text(380, 246, 'Với C, đường đỏ phía dưới gần như không tồn tại: code sai vẫn biên dịch được.', mid({ muted: true }));
  },
};

F['ch01-con-tro-treo'] = {
  cap: 'Cùng một đoạn code, hai kết cục. C++ để con trỏ treo lọt tới lúc chạy; Rust từ chối ngay khi biên dịch.',
  steps: [
    { cap: '`dau_tien` mượn phần tử đầu của vector. Mọi thứ hợp lệ ở cả hai ngôn ngữ.', draw(d) {
      d.size(760, 178);
      const s = d.fields(20, 24, 190, 'ban_ghi', [['ptr', '●'], ['len', '2'], ['cap', '2']], 'son'), c = d.cells(360, 44, [{ t: '"GD-001"', w: 104 }, { t: '"GD-002"', w: 104 }], { h: 40 });
      d.arrow(s.at(0), c.at(0), { from: 'r', to: 'l', kind: 'son', straight: true });
      const r = d.box(352, 130, 120, 38, '&dau_tien', 'muc', { mono: true, size: 13 });
      d.arrow(r, c.at(0), { from: 't', to: 'b', kind: 'muc' }); d.text(424, 112, 'mượn', { size: 12, kind: 'muc' }); d.text(588, 69, 'heap', { muted: true });
    } },
    { cap: '`drop(ban_ghi)` giải phóng vùng heap. Tham chiếu vẫn giữ địa chỉ cũ.', draw(d) {
      d.size(760, 178);
      d.fields(20, 24, 190, 'ban_ghi', [['ptr', '—'], ['len', '—'], ['cap', '—']], 'mo');
      const c = d.cells(360, 44, [{ t: 'đã trả', k: 'mo', w: 104 }, { t: 'đã trả', k: 'mo', w: 104 }], { h: 40 }), r = d.box(352, 130, 120, 38, '&dau_tien', 'do', { mono: true, size: 13 });
      d.arrow(r, c.at(0), { from: 't', to: 'b', kind: 'do', dash: true }); d.text(424, 112, 'treo!', { size: 12.5, kind: 'do', bold: true }); d.text(588, 69, 'heap', { muted: true });
    } },
    { cap: 'C++ chạy tiếp và có thể in đúng, in rác hoặc sập. Rust dừng ở bước biên dịch với lỗi `E0505`.', draw(d) {
      d.size(760, 178);
      d.group(10, 10, 356, 158, 'C++', 'do'); d.box(28, 68, 124, 44, 'Biên dịch qua', 'giay', { size: 13 });
      [['in đúng, tệ nhất', 'vang'], ['in ra rác', 'do'], ['sập chương trình', 'do']].forEach(([t, k], i) => { const b = d.box(206, 32 + i * 43, 146, 34, t, k, { size: 12.5 }); d.arrow([152, 90], [206, b.y + 17], { kind: 'do', straight: true }); });
      d.group(394, 10, 356, 158, 'Rust', 'luc'); d.box(412, 62, 138, 56, ['Biên dịch: chặn', 'E0505'], 'son', { size: 13 }); d.box(594, 62, 140, 56, 'không có file nào để chạy', 'luc', { size: 12.5 }); d.arrow([550, 90], [594, 90], { kind: 'luc' });
    } },
  ],
};

F['ch01-ranh-gioi'] = {
  cap: 'Phạm vi của lời hứa "an toàn". Cột phải là những việc bạn vẫn phải tự lo bằng test, review và thiết kế.',
  draw(d) {
    d.size(760, 226);
    d.group(12, 10, 360, 206, 'Rust an toàn loại bỏ', 'luc'); d.group(388, 10, 360, 206, 'Vẫn có thể xảy ra', 'vang');
    ['Đọc, ghi ngoài vùng nhớ', 'Dùng sau khi giải phóng', 'Giải phóng hai lần', 'Data race giữa các luồng'].forEach((t, i) => d.box(30, 42 + i * 41, 324, 34, t, 'luc', { size: 13, plain: true }));
    ['Panic: dừng có kiểm soát', 'Rò rỉ bộ nhớ', 'Deadlock', 'Lỗi logic nghiệp vụ'].forEach((t, i) => d.box(406, 42 + i * 41, 324, 34, t, 'giay', { size: 13, plain: true }));
  },
};

F['ch01-pham-vi'] = {
  cap: 'Ai thấy ai trong `bien_va_pham_vi.rs`. Mục cấp module ai cũng đọc được; biến cục bộ của `main` chỉ closure bắt được, hàm lồng thì không (lỗi E0434).',
  draw(d) {
    d.size(760, 330);
    d.group(10, 10, 740, 310, 'Module (file nguồn)', 'muc');
    d.box(36, 44, 220, 40, 'static TEN_DICH_VU', 'muc', { mono: true, size: 13 });
    const c = d.box(470, 44, 220, 40, 'const PHI_TOI_THIEU', 'muc', { mono: true, size: 13 });
    d.group(30, 102, 700, 204, 'fn main — biến cục bộ', 'son');
    d.box(48, 136, 120, 38, 'x = 10', 'son', { mono: true, size: 13 });
    const h = d.box(48, 256, 120, 38, 'he_so = 3', 'son', { mono: true, size: 13 });
    d.group(196, 130, 210, 98, 'khối { } lồng', 'vang');
    d.box(212, 158, 84, 36, 'y = 5', 'vang', { mono: true, size: 12.5 }); d.box(306, 158, 90, 36, 'x = 15', 'vang', { mono: true, size: 12.5 });
    d.text(301, 216, 'che x ngoài, hết ở }', { size: 11.5, muted: true, anchor: 'middle' });
    const f = d.box(470, 136, 220, 44, ['fn tinh_phi (hàm lồng)', 'thấy tham số + mục module'], 'giay', { size: 12.5, sub: 11 });
    const k = d.box(470, 256, 220, 38, ['closure nhan_he_so', 'bắt biến cục bộ he_so'], 'luc', { size: 12.5, sub: 11 });
    d.arrow(f, c, { from: 't', to: 'b', kind: 'luc', straight: true });
    d.arrow(f, h, { from: 'l', to: 't', kind: 'do', dash: true, via: [[440, 158], [440, 242], [108, 242]], label: 'E0434: không bắt được', lx: 300, ly: 242 });
    d.arrow(k, h, { from: 'l', to: 'r', kind: 'luc', straight: true, label: 'bắt', lx: 320, ly: 275 });
  },
};

F['ch02-ba-cong-cu'] = {
  cap: '`rustup` chọn bộ công cụ, `cargo` điều phối, `rustc` biên dịch. Hằng ngày bạn chỉ gõ `cargo`.',
  draw(d) {
    d.size(760, 250);
    const u = d.box(10, 96, 122, 58, ['Bạn gõ', 'cargo build'], 'giay', { mono: 'sub' }), r = d.box(176, 88, 152, 74, ['rustup', 'đọc file rust-toolchain.toml'], 'muc', { mono: 'head' });
    const tc = [['1.100.1', 'son'], ['stable', 'giay'], ['nightly', 'giay']].map(([t, k], i) => d.box(384, 34 + i * 68, 112, 46, t, k, { mono: true, size: 13 }));
    d.arrow(u, r, { kind: 'muc' }); d.arrow(r, tc[0], { kind: 'son' }); d.arrow(r, tc[1], { dash: true, kind: 'mo', from: 'r', to: 'l', straight: true }); d.arrow(r, tc[2], { dash: true, kind: 'mo' });
    d.group(552, 10, 198, 230, 'Trong một toolchain', 'son');
    [['cargo', 'build, gói, test'], ['rustc', 'biên dịch'], ['rustfmt, clippy', 'định dạng, gợi ý'], ['std', 'thư viện chuẩn']].forEach(([a, b], i) => d.box(566, 40 + i * 48, 170, 42, [a, b], 'giay', { size: 12.5, sub: 11, mono: 'head' }));
    d.arrow(tc[0], [552, 57], { from: 'r', kind: 'son', straight: true });
  },
};

F['ch02-doan-tau'] = {
  cap: 'Cơ chế đoàn tàu. Mỗi bước sang phải là sáu tuần. Tính năng nào chưa xong thì chờ chuyến sau, không giữ cả tàu lại.',
  draw(d) {
    d.size(760, 196);
    ['nightly', 'beta', 'stable'].forEach((t, i) => { d.text(10, 39 + i * 64, t, { mono: true, size: 13, bold: true }); d.line(84, 34 + i * 64, 750, 34 + i * 64, 'mo', true); });
    const c = ['muc', 'luc', 'vang', 'son'], v = ['1.98', '1.99', '1.100', '1.101'];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
      const x = 94 + (i + k) * 166;
      if (i + k > 3) continue;
      d.box(x, 16 + k * 64, 128, 36, v[i], c[i], { mono: true, size: 13 });
      if (k < 2 && i + k < 3) d.arrow([x + 128, 34 + k * 64], [x + 166 + 40, 16 + (k + 1) * 64], { kind: c[i], via: [[x + 148, 34 + k * 64], [x + 148, 68 + k * 64 - 2], [x + 206, 66 + k * 64]] });
    }
  },
};

F['ch02-workspace'] = {
  cap: 'Code của sách là một workspace: nhiều package, một `Cargo.lock`, một thư mục `target`.',
  draw(d) {
    d.size(760, 250);
    const r = d.box(270, 10, 220, 54, ['code/Cargo.toml', 'danh sách package, edition'], 'son', { mono: 'head', size: 13 });
    const n = [['chapter-01', 'xin_chao, an_toan_bo_nho'], ['chapter-05', 'borrowing, slices'], ['chapter-18-derive', 'macro thủ tục'], ['chapter-29', 'gpu_matmul, ...']].map(([a, b], i) => d.box(10 + i * 189, 104, 173, 52, [a, b], 'muc', { mono: 'head', size: 13, sub: 11 }));
    n.forEach((q) => d.arrow(r, q, { from: 'b', to: 't', mid: 84 }));
    d.line(96, 174, 664, 174, 'mo', true); n.forEach((q) => d.line(q.x + q.w / 2, 156, q.x + q.w / 2, 174, 'mo', true));
    const l = d.box(140, 196, 220, 44, ['Cargo.lock', 'một bộ phiên bản chung'], 'giay', { mono: 'head', size: 12.5, sub: 11 }), t = d.box(400, 196, 220, 44, ['target/', 'kết quả biên dịch dùng lại'], 'giay', { mono: 'head', size: 12.5, sub: 11 });
    d.arrow([250, 174], l, { to: 't', straight: true }); d.arrow([510, 174], t, { to: 't', straight: true });
  },
};

F['ch02-cargo-build'] = {
  cap: 'Những gì diễn ra sau một lệnh `cargo build`. Lần sau, Cargo chỉ làm lại các bước có đầu vào thay đổi.',
  draw(d) {
    d.size(760, 232);
    const o = { size: 13 };
    const a = d.box(10, 16, 146, 60, ['Cargo.toml', 'bạn muốn gì'], 'giay', { mono: 'head', shape: 'doc', ...o }), b = d.box(204, 16, 146, 60, ['Chọn phiên bản', 'resolver 3'], 'muc', o), c = d.box(398, 16, 146, 60, ['Cargo.lock', 'chốt chính xác'], 'giay', { mono: 'head', shape: 'doc', ...o }), e = d.box(592, 16, 158, 60, ['Tải mã nguồn', '~/.cargo/registry'], 'muc', { ...o, mono: 'sub', sub: 11 });
    d.arrow(a, b); d.arrow(b, c); d.arrow(c, e);
    const s = d.box(592, 152, 158, 60, ['build.rs', 'nếu có'], 'giay', { mono: 'head', dash: true, ...o }), r = d.box(374, 142, 170, 80, ['rustc × N', 'mỗi crate một đơn vị, chạy song song'], 'son', { mono: 'head', ...o }), l = d.box(204, 152, 122, 60, ['Linker', 'ghép thành file'], 'muc', o), x = d.box(10, 152, 146, 60, ['target/debug', 'file chạy được'], 'luc', { mono: 'head', ...o });
    d.arrow(e, s); d.arrow(s, r); d.arrow(r, l); d.arrow(l, x);
  },
};

F['ch02-rustc'] = {
  cap: 'Bên trong `rustc`. `cargo check` dừng ở vạch đỏ nên nhanh hơn hẳn: nó bỏ qua phần sinh và tối ưu mã máy.',
  draw(d) {
    d.size(760, 148);
    const n = [['Mã nguồn', 'file .rs', 'giay'], ['AST', 'đọc cú pháp, mở macro', 'giay'], ['HIR', 'kiểm tra kiểu, trait', 'muc'], ['MIR', 'borrow checker', 'son'], ['LLVM IR', 'tối ưu', 'vang'], ['Mã máy', 'file chạy', 'luc']];
    const b = n.map(([t, s, k], i) => d.box(6 + i * 128, 48, 106, 80, [t, s], k, { size: 13, sub: 11.5 }));
    for (let i = 0; i < 5; i++) d.arrow(b[i], b[i + 1]);
    d.line(507, 8, 507, 140, 'do', true); d.text(498, 22, 'cargo check dừng ở đây', { anchor: 'end', size: 12.5, kind: 'do', bold: true }); d.text(516, 22, 'chỉ khi build', { size: 12.5, muted: true });
  },
};

F['ch03-tran-so'] = {
  cap: 'Bốn câu trả lời cho cùng một câu hỏi: `250u8 + 10` là bao nhiêu? `u8` chỉ chứa được từ 0 đến 255.',
  draw(d) {
    d.size(760, 252);
    const x = (v) => 60 + v * 2.2;
    d.line(x(0), 44, x(300), 44); d.line(x(255), 28, x(255), 60, 'do');
    [0, 250].forEach((v) => d.dot(x(v), 44, 'muc', 4.5)); d.dot(x(262), 44, 'do', 4.5);
    d.text(x(0), 70, '0', mid({ mono: true })); d.text(x(250), 70, '250', { anchor: 'end', mono: true, size: 12.5 }); d.text(x(255), 20, 'giới hạn 255', mid({ kind: 'do', bold: true })); d.text(x(262), 70, '260 không vừa', { size: 12.5, kind: 'do' });
    [['checked_add', 'None', 'báo tràn, phải xử lý', 'Số tiền, số lượng', 'luc'], ['wrapping_add', '4', 'quay vòng như đồng hồ', 'Số thứ tự gói tin', 'muc'], ['saturating_add', '255', 'dừng ở biên', 'Âm lượng, độ sáng', 'vang'], ['overflowing_add', '(4, true)', 'kết quả kèm cờ tràn', 'Tự viết số lớn', 'giay']].forEach(([f, v, s, u, k], i) => { const bx = 8 + i * 188; d.box(bx, 92, 180, 104, [f, v, s], k, { mono: 'head', size: 13.5, sub: 13 }); d.text(bx + 90, 220, 'hợp với', mid({ size: 11.5, muted: true })); d.text(bx + 90, 239, u, mid({ bold: true, size: 13 })); });
  },
};

F['ch03-as-u8'] = {
  cap: '`300 as u8` giữ lại đúng 8 bit thấp và lặng lẽ bỏ phần còn lại. `try_from` hỏi trước khi bỏ.',
  draw(d) {
    d.size(760, 190);
    const bits = (s, k) => [...s].map((t) => ({ t, k }));
    d.text(14, 41, '300', { mono: true, bold: true, size: 15 });
    d.cells(64, 18, [...bits('0000000'), { t: '1', k: 'do' }, ...bits('00101100', 'luc')], { w: 28, h: 34 });
    d.text(176, 72, '8 bit cao', mid({ muted: true })); d.text(400, 72, '8 bit thấp', mid({ muted: true }));
    d.arrow([400, 82], [400, 120], { kind: 'luc' }); d.text(410, 106, 'as u8', { mono: true, size: 12.5 });
    d.cells(288, 124, bits('00101100', 'luc'), { w: 28, h: 34 }); d.text(522, 147, '= 44', { mono: true, bold: true, size: 15 });
    d.text(24, 138, 'bit này biến mất,', { size: 12.5, kind: 'do', bold: true }); d.text(24, 156, 'không một lời cảnh báo', { size: 12.5, kind: 'do' }); d.arrow([160, 122], [268, 56], { kind: 'do', dash: true, straight: true });
    d.box(592, 60, 158, 74, ['u8::try_from(300)', 'Err(...)', 'bạn phải xử lý'], 'son', { mono: 'head', size: 12.5, sub: 12.5 });
  },
};

F['ch03-bieu-thuc'] = {
  cap: 'Thân hàm là một khối, và giá trị của khối là biểu thức cuối cùng. Một dấu chấm phẩy đủ để vứt giá trị đó đi.',
  draw(d) {
    d.size(760, 170);
    const half = (x, t, k, code, ty, a, b, c) => {
      d.group(x, 8, 362, 154, t, k); d.box(x + 16, 42, 130, 42, code, k, { mono: true }); d.box(x + 16, 106, 130, 42, ty, 'giay', { mono: true }); d.arrow([x + 81, 84], [x + 81, 106], { kind: k });
      d.text(x + 162, 68, a, { size: 13 }); d.text(x + 162, c ? 124 : 132, b, { size: 12.5, mono: !!c, kind: c && 'do' }); if (c) d.text(x + 162, 142, c, { size: 12.5, mono: true, kind: 'do' });
    };
    half(8, 'Không có dấu chấm phẩy', 'luc', 'a + b', '-> i32', 'là giá trị của khối', 'khớp, hàm trả về tổng');
    half(390, 'Có dấu chấm phẩy', 'do', 'a + b;', '-> ()', 'tính xong rồi bỏ đi', 'expected `i32`,', 'found `()`');
  },
};

// ---- chương 4 ----
const str = (d, x, y, name, kind = 'son') => d.fields(x, y, 168, name, kind === 'mo' ? [['ptr', '—'], ['len', '—'], ['cap', '—']] : [['ptr', '●'], ['len', '8'], ['cap', '8']], kind);
const chu = (d, x, y, k, o = {}) => d.cells(x, y, [...'xin chao'].map((t) => ({ t: k === 'mo' ? '' : t === ' ' ? '␣' : t, k })), { w: 36, ...o });

F['ch04-stack-heap'] = {
  cap: 'Một `String` gồm hai nửa: 24 byte cố định trên stack và nội dung trên heap. Câu hỏi của cả chương: khi nửa trái biến mất, ai trả nửa phải?',
  draw(d) {
    d.size(760, 220);
    d.group(10, 10, 226, 200, 'Stack'); d.group(290, 10, 460, 200, 'Heap');
    const s = str(d, 38, 40, 's1'), c = chu(d, 400, 64, 'son', { h: 38, index: true });
    d.arrow(s.at(0), c, { kind: 'son', from: 'r', to: 'l' });
    d.text(122, 180, '3 trường × 8 = 24 byte', mid({ muted: true }));
    d.text(520, 160, 'bộ cấp phát tìm chỗ trống, đánh dấu đã dùng,', mid({ muted: true })); d.text(520, 178, 'rồi chờ ai đó trả lại', mid({ muted: true }));
  },
};

F['ch04-move'] = {
  cap: 'Phép gán `let s2 = s1;` nhìn từ bộ nhớ. Dữ liệu trên heap không hề di chuyển, chỉ quyền sở hữu sang tên.',
  steps: [
    { cap: '`s1` là chủ duy nhất của vùng heap.', draw(d) {
      d.size(760, 232); const s = str(d, 20, 4, 's1'), c = chu(d, 400, 92, 'son'); d.arrow(s.at(0), c, { kind: 'son', from: 'r', to: 'l', mid: 290 }); d.text(544, 154, 'một chủ, một lần giải phóng', mid({ muted: true }));
    } },
    { cap: 'Nếu chỉ chép 24 byte rồi dừng, sẽ có hai chủ cùng trỏ một nơi: đúng lỗi double free của thư viện thẻ.', draw(d) {
      d.size(760, 232); const s = str(d, 20, 4, 's1'), t = str(d, 20, 120, 's2'), c = chu(d, 400, 92, 'do'); d.arrow(s.at(0), c, { kind: 'do', from: 'r', to: 'l', mid: 290 }); d.arrow(t.at(0), c, { kind: 'do', from: 'r', to: 'l', mid: 290 }); d.text(544, 154, 'cả hai đều sẽ gọi free()', mid({ kind: 'do', bold: true }));
    } },
    { cap: 'Rust chép 24 byte rồi vô hiệu hóa `s1`. Dùng lại `s1` là lỗi `E0382`.', draw(d) {
      d.size(760, 232); str(d, 20, 4, 's1', 'mo'); const t = str(d, 20, 120, 's2'), c = chu(d, 400, 92, 'son'); d.cross(210, 68, 11); d.arrow(t.at(0), c, { kind: 'son', from: 'r', to: 'l', mid: 290 }); d.text(544, 154, 's2 là chủ mới', mid({ bold: true, kind: 'son' }));
    } },
    { cap: '`s2` ra khỏi phạm vi: vùng heap được trả lại, đúng một lần.', draw(d) {
      d.size(760, 232); str(d, 20, 4, 's1', 'mo'); str(d, 20, 120, 's2', 'mo'); chu(d, 400, 92, 'mo'); d.text(544, 154, 'drop chạy ở dấu } của phạm vi', mid({ kind: 'luc', bold: true }));
    } },
  ],
};

F['ch04-move-copy-clone'] = {
  cap: 'Ba cách một giá trị "đi" từ biến này sang biến khác.',
  draw(d) {
    d.size(760, 274);
    const col = (x, t, k, code, a, b) => { d.group(x, 8, 240, 258, t, k); d.text(x + 120, 52, code, mid({ mono: true })); d.text(x + 120, 232, a, mid()); d.text(x + 120, 250, b, mid()); };
    const v = { mono: true, size: 13 };
    col(6, 'Move: sang tên', 'son', 'let s2 = s1;', 'Chép 24 byte,', 's1 hết hiệu lực');
    d.arrow(d.box(22, 70, 88, 40, 's1', 'mo', v), d.box(142, 70, 88, 40, 's2', 'son', v), { kind: 'son' }); d.arrow([186, 110], [186, 156], { kind: 'son' }); d.box(142, 156, 88, 40, 'heap', 'son', { size: 13 });
    col(260, 'Copy: hai bản nhỏ', 'muc', 'let b = a;', 'Chép vài byte,', 'cả hai cùng dùng được');
    d.arrow(d.box(276, 70, 88, 40, 'a = 42', 'muc', v), d.box(396, 70, 88, 40, 'b = 42', 'muc', v), { kind: 'muc' }); d.text(380, 180, 'không có gì trên heap', mid({ muted: true }));
    col(514, 'Clone: hai bản đầy đủ', 'vang', 'let s2 = s1.clone();', 'Cấp phát và chép toàn bộ,', 'phải viết rõ ra');
    d.box(530, 70, 88, 40, 's1', 'son', v); d.box(650, 70, 88, 40, 's2', 'son', v); d.arrow([574, 110], [574, 156], { kind: 'son' }); d.arrow([694, 110], [694, 156], { kind: 'son' });
    d.arrow(d.box(530, 156, 88, 40, 'heap', 'son', { size: 13 }), d.box(650, 156, 88, 40, 'heap mới', 'vang', { size: 13 }), { kind: 'vang' });
  },
};

F['ch04-quyet-dinh'] = {
  cap: 'Chọn kiểu tham số cho một hàm. Phần lớn hàm chỉ cần nhánh trên cùng.',
  draw(d) {
    d.size(760, 300);
    const q1 = d.box(10, 12, 220, 90, 'Hàm chỉ cần đọc?', 'giay', { shape: 'diamond', size: 13 }), q2 = d.box(10, 128, 220, 90, 'Cần sửa tại chỗ?', 'giay', { shape: 'diamond', size: 13 });
    const k = { mono: 'head', size: 16 }, a = d.box(326, 31, 136, 52, ['&T', 'mượn để đọc'], 'luc', k), b = d.box(326, 147, 136, 52, ['&mut T', 'mượn để sửa'], 'muc', k), c = d.box(326, 240, 136, 52, ['T', 'nhận hẳn'], 'son', k);
    d.arrow(q1, a, { label: 'đúng', kind: 'luc' }); d.arrow(q1, q2, { label: 'không' }); d.arrow(q2, b, { label: 'đúng', kind: 'muc' }); d.arrow(q2, c, { from: 'b', to: 'l', label: 'không, cần giữ lại', kind: 'son', lx: 222, ly: 266 });
    [['Tính toán, in ra, tìm kiếm', 61], ['Thêm phần tử, sắp xếp', 177], ['Cất vào struct, gửi sang luồng khác', 270]].forEach(([t, y]) => d.text(480, y, t, { size: 13, muted: true }));
  },
};

F['ch04-raii'] = {
  cap: 'Vòng đời tài nguyên gắn với phạm vi. Ba lối ra khác nhau, cùng một chỗ dọn dẹp.',
  draw(d) {
    d.size(760, 216);
    const a = d.box(10, 78, 138, 60, ['Mở', 'file, khóa, kết nối'], 'muc'), b = d.box(196, 78, 126, 60, ['Dùng', 'trong phạm vi'], 'giay'); d.arrow(a, b, { kind: 'muc' });
    const e = [['Chạy hết hàm', 14], ['return sớm hoặc ?', 87], ['panic', 160]].map(([t, y]) => d.box(384, y, 156, 42, t, y === 160 ? 'do' : 'giay', { size: 13 })), z = d.box(606, 72, 144, 72, ['Drop', 'đóng, mở khóa, trả lại'], 'luc', { mono: 'head' });
    e.forEach((q) => { d.arrow(b, q, { from: 'r', to: 'l', mid: 353 }); d.arrow(q, z, { from: 'r', to: 'l', kind: 'luc', mid: 573 }); });
  },
};

// ---- chương 5 ----
F['ch05-quy-tac'] = {
  cap: 'Quy tắc mượn. Hai trạng thái đầu hợp lệ; trạng thái thứ ba là nguồn gốc của data race và iterator hỏng.',
  draw(d) {
    d.size(760, 246);
    const v = { mono: true, size: 13 };
    d.group(6, 8, 240, 230, 'Nhiều người đọc', 'luc'); const a = d.box(82, 158, 88, 42, 'cau', 'son', v); [20, 94, 168].forEach((x, i) => d.arrow(d.box(x, 48, 64, 38, '&r' + (i + 1), 'luc', v), a, { from: 'b', to: 't', kind: 'luc', straight: true, tf: 0.2 + i * 0.3 })); d.text(126, 222, 'không ai sửa', mid({ muted: true }));
    d.group(260, 8, 240, 230, 'Một người ghi', 'muc'); d.arrow(d.box(336, 48, 88, 38, '&mut w', 'muc', v), d.box(336, 158, 88, 42, 'cau', 'son', v), { kind: 'muc' }); d.text(380, 222, 'không ai khác nhìn vào', mid({ muted: true }));
    d.group(514, 8, 240, 230, 'Vừa đọc vừa ghi', 'do'); const c = d.box(590, 158, 88, 42, 'cau', 'mo', v); d.arrow(d.box(534, 48, 70, 38, '&r', 'giay', v), c, { from: 'b', to: 't', kind: 'do', dash: true, straight: true, tf: 0.3 }); d.arrow(d.box(652, 48, 84, 38, '&mut w', 'giay', v), c, { from: 'b', to: 't', kind: 'do', dash: true, straight: true, tf: 0.7 }); d.cross(634, 112, 11); d.text(634, 222, 'E0502: không biên dịch', mid({ kind: 'do', bold: true }));
  },
};

const it = (d, k) => { d.box(335, 124, 80, 34, 'it', k, { mono: true, size: 13 }); d.arrow([375, 124], [375, 84], { kind: k, dash: k === 'do' }); };
const moi = (d) => d.cells(490, 44, [...[1, 2, 3, 10].map((t) => ({ t, k: 'luc' })), { t: '' }, { t: '' }], { w: 42, h: 40 });
F['ch05-iterator-hong'] = {
  cap: 'Vì sao thêm phần tử trong lúc duyệt lại nguy hiểm: vector đầy phải dọn sang nhà mới.',
  steps: [
    { cap: 'Vector có sức chứa 3 và đã đầy. Iterator đang trỏ vào phần tử thứ hai.', draw(d) {
      d.size(760, 170); const v = d.fields(16, 24, 160, 'v', [['ptr', '●'], ['len', '3'], ['cap', '3']], 'son'), c = d.cells(300, 44, [1, 2, 3], { w: 50, h: 40 }); d.arrow(v.at(0), c, { from: 'r', to: 'l', kind: 'son', straight: true }); it(d, 'muc');
    } },
    { cap: '`push_back` không còn chỗ: cấp phát vùng lớn hơn, chép dữ liệu sang, trả vùng cũ.', draw(d) {
      d.size(760, 170); const v = d.fields(16, 24, 160, 'v', [['ptr', '●'], ['len', '4'], ['cap', '6']], 'son'); d.cells(300, 44, ['', '', ''].map(() => ({ k: 'mo' })), { w: 50, h: 40 }); d.text(375, 34, 'vùng cũ, đã trả', mid({ muted: true })); const n = moi(d); d.text(616, 34, 'vùng mới', mid({ muted: true })); d.arrow(v.at(0), n, { from: 'r', to: 'l', kind: 'son', via: [[232, 64], [232, 104], [470, 104], [470, 64]] }); it(d, 'muc');
    } },
    { cap: 'Iterator vẫn trỏ vào vùng cũ. Lần đọc tiếp theo là dùng bộ nhớ đã giải phóng.', draw(d) {
      d.size(760, 170); d.cells(300, 44, ['?', '?', '?'].map((t) => ({ t, k: 'do' })), { w: 50, h: 40 }); moi(d); it(d, 'do'); d.text(16, 60, 'C++: biên dịch qua,', { size: 13.5, kind: 'do', bold: true }); d.text(16, 80, 'sập hoặc đọc rác lúc chạy', { size: 13 }); d.text(16, 120, 'Rust: lỗi E0502', { size: 13.5, kind: 'luc', bold: true }); d.text(16, 140, 'ngay khi biên dịch', { size: 13 });
    } },
  ],
};

F['ch05-nll'] = {
  cap: 'Phạm vi mượn kéo tới lần dùng cuối, không phải tới dấu `}`. Hai thanh không chồng nhau nên đoạn code hợp lệ.',
  draw(d) {
    d.size(760, 208);
    ['let mut cau = String::from("Rust");', 'let r = &cau;', 'println!("{r}");', 'let w = &mut cau;', "w.push('!');", 'println!("{cau}");'].forEach((t, i) => { d.text(14, 46 + i * 29, String(i + 1), { mono: true, size: 12, muted: true }); d.text(42, 46 + i * 29, t, { mono: true, size: 13 }); });
    d.text(450, 20, 'r mượn để đọc', mid({ kind: 'luc', bold: true })); d.bar(440, 58, 20, 50, 'luc'); d.text(620, 20, 'w mượn để ghi', mid({ kind: 'muc', bold: true })); d.bar(610, 116, 20, 50, 'muc');
    d.line(376, 112, 600, 112, 'mo', true); d.text(472, 88, 'dùng lần cuối ở dòng 3', { size: 12, muted: true }); d.text(642, 146, 'ở dòng 5', { size: 12, muted: true });
  },
};

F['ch05-slice'] = {
  cap: 'Slice là con trỏ kèm độ dài, nhìn vào dữ liệu của người khác. Tạo slice không chép phần tử nào.',
  draw(d) {
    d.size(760, 216);
    const v = d.fields(10, 8, 180, 'v: Vec<i32>', [['ptr', '●'], ['len', '5'], ['cap', '8']], 'son'), c = d.cells(300, 26, [10, 20, 30, 40, 50].map((t, i) => ({ t, k: i >= 1 && i < 4 ? 'luc' : 'giay' })), { w: 66, h: 44, index: true });
    d.arrow(v.at(0), c, { from: 'r', to: 'l', kind: 'son', straight: true }); d.fields(304, 124, 190, '&v[1..4]', [['ptr', '●'], ['len', '3']], 'luc'); d.arrow([399, 126], [399, 90], { kind: 'luc' });
    d.text(516, 168, '16 byte: rẻ để truyền đi,', { size: 13, muted: true }); d.text(516, 187, 'và luôn biết độ dài của mình', { size: 13, muted: true });
  },
};

F['ch05-utf8'] = {
  cap: '"Việt" có 4 ký tự nhưng chiếm 6 byte. Cắt tại byte 3 rơi vào giữa chữ "ệ", nên Rust panic thay vì trả về chuỗi hỏng.',
  draw(d) {
    d.size(760, 190);
    d.cells(180, 74, ['56', '69', 'E1', 'BB', '87', '74'].map((t, i) => ({ t, k: i > 1 && i < 5 ? 'vang' : 'giay' })), { w: 62, h: 42, index: true });
    [['V', 180, 62], ['i', 242, 62], ['ệ', 304, 186], ['t', 490, 62]].forEach(([t, x, w]) => { d.line(x + 6, 62, x + w - 6, 62); d.text(x + w / 2, 48, t, mid({ size: 21, bold: true })); });
    d.text(14, 48, 'ký tự (char)', { size: 12.5, muted: true }); d.text(14, 100, 'byte (UTF-8)', { size: 12.5, muted: true }); d.text(14, 134, 'chỉ số', { size: 12.5, muted: true });
    d.arrow([304, 178], [304, 142], { kind: 'luc' }); d.text(294, 174, '&s[0..2] hợp lệ', { anchor: 'end', size: 12.5, kind: 'luc', bold: true, mono: true }); d.arrow([366, 178], [366, 142], { kind: 'do' }); d.text(376, 174, '&s[0..3] panic', { size: 12.5, kind: 'do', bold: true, mono: true });
  },
};

// ---- chương 6 ----
F['ch06-trang-thai'] = {
  cap: 'Chỉ riêng việc có hay không của bốn trường đã cho 16 tổ hợp với mỗi trạng thái, phần lớn vô nghĩa. Enum của Rust chỉ có đúng năm hình dạng.',
  draw(d) {
    d.size(760, 288);
    d.group(8, 8, 300, 272, 'Một class, bốn trường có thể null', 'do'); d.fields(26, 42, 264, '', [['trangThai', 'chuỗi bất kỳ'], ['maUyQuyen', 'có / null'], ['thoiGian', 'có / null'], ['soTienHoan', 'có / null'], ['lyDo', 'có / null']], 'giay', { rh: 31 });
    d.box(26, 210, 264, 58, ['HOAN_TIEN, soTienHoan = null', 'biên dịch được, sập cuối tháng'], 'do', { size: 12.5, sub: 12.5 });
    d.group(324, 8, 428, 272, 'Một enum, mỗi trạng thái mang đúng dữ liệu của nó', 'luc');
    [['KhoiTao', 'so_tien'], ['DaUyQuyen', 'so_tien, ma_uy_quyen'], ['DaQuyetToan', 'so_tien, ma_uy_quyen, thoi_gian'], ['HoanTien', 'so_tien_goc, so_tien_hoan'], ['ThatBai', 'ly_do']].forEach(([a, b], i) => { d.box(340, 42 + i * 46, 126, 38, a, 'son', { mono: true, size: 12.5 }); d.box(472, 42 + i * 46, 266, 38, b, 'luc', { mono: true, size: 12, plain: true }); });
  },
};

F['ch06-may-trang-thai'] = {
  cap: 'Vòng đời một giao dịch. Mũi tên nào không có trong hình thì không có hàm nào để gọi.',
  draw(d) {
    d.size(760, 222);
    const v = { mono: true, size: 13 }, a = d.box(8, 40, 118, 50, 'KhoiTao', 'giay', v), b = d.box(212, 40, 128, 50, 'DaUyQuyen', 'muc', v), c = d.box(426, 40, 132, 50, 'DaQuyetToan', 'luc', v), h = d.box(644, 40, 108, 50, 'HoanTien', 'vang', v), f = d.box(212, 162, 128, 50, 'ThatBai', 'do', v);
    const L = { ly: 26, size: 12 };
    d.arrow(a, b); d.text(169, 30, 'ngân hàng đồng ý', mid({ size: 12 })); d.arrow(b, c); d.text(383, 30, 'quyết toán', mid({ size: 12 })); d.arrow(c, h); d.text(601, 30, 'hoàn tiền', mid({ size: 12 })); void L;
    d.arrow(a, f, { from: 'b', to: 'l', kind: 'do', label: 'từ chối', lx: 67, ly: 134 }); d.arrow(b, f, { kind: 'do', label: 'hết hạn' });
    d.text(384, 180, 'fn hoan_tien(self, ...) nhận quyền sở hữu:', { size: 13 }); d.text(384, 200, 'trạng thái cũ không còn để dùng nhầm.', { size: 13 });
  },
};

F['ch06-niche'] = {
  cap: 'Enum trong bộ nhớ. Bình thường cần một nhãn; với `Option<&T>`, địa chỉ 0 vốn không bao giờ hợp lệ nên được dùng luôn làm `None`.',
  draw(d) {
    d.size(760, 232);
    const m = { mono: true, size: 12.5 };
    d.text(12, 22, 'Option<u32>: 8 byte', { mono: true, size: 13, bold: true }); d.text(12, 58, 'Some(7)', m); d.cells(100, 36, [{ t: 'nhãn 1', k: 'vang', w: 76 }, { t: 'đệm', k: 'mo', w: 60 }, { t: '7', k: 'muc', w: 150 }], { h: 32 }); d.text(12, 100, 'None', m); d.cells(100, 78, [{ t: 'nhãn 0', k: 'vang', w: 76 }, { t: 'đệm', k: 'mo', w: 60 }, { t: 'bỏ trống', k: 'mo', w: 150 }], { h: 32 });
    d.text(12, 144, 'Option<&T>: 8 byte, bằng đúng &T', { mono: true, size: 13, bold: true }); d.text(12, 180, 'Some(&x)', m); d.cells(100, 158, [{ t: 'địa chỉ của x', k: 'luc', w: 286 }], { h: 30 }); d.text(12, 218, 'None', m); d.cells(100, 196, [{ t: '0', k: 'son', w: 286 }], { h: 30 });
    d.text(412, 70, 'nhãn cộng 3 byte đệm, để số u32', { size: 13, muted: true }); d.text(412, 89, 'nằm ở địa chỉ chia hết cho 4', { size: 13, muted: true }); d.text(412, 188, 'không cần nhãn: rẻ như con trỏ C,', { size: 13, muted: true }); d.text(412, 207, 'nhưng bắt buộc kiểm tra trước khi dùng', { size: 13, muted: true });
  },
};

module.exports = F;

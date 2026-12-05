---
chapter: 19
title: "Unsafe Rust và trait Allocator"
part: 3
code: code/chapter-19
---

# Chương 19. Unsafe Rust và trait Allocator

## Mục tiêu
- Biết chính xác `unsafe` cho phép làm gì (và không cho phép gì).
- Viết abstraction an toàn bọc quanh `unsafe`, kèm lập luận `SAFETY`.
- Dùng raw pointer, `MaybeUninit`, `union`.
- Viết bộ cấp phát tùy biến với trait `Allocator` — **ổn định từ Rust 1.100** — và dùng `DropGuard`.

## Câu chuyện
Một câu hỏi hay gặp: "Nếu thư viện chuẩn Rust có `unsafe` bên trong, thì Rust có thật an toàn không?". Câu trả lời nằm ở *phạm vi*. Trong C++, mọi dòng đều có thể gây UB, nên khi có lỗi bộ nhớ bạn phải nghi ngờ cả triệu dòng. Trong Rust, UB chỉ có thể bắt nguồn từ các khối `unsafe` — thường vài phần trăm codebase, được đánh dấu, được review kỹ, được kiểm tra bằng Miri. Google báo cáo rằng Android chưa ghi nhận lỗ hổng bộ nhớ nào trong code Rust vào thời điểm báo cáo năm 2022 ([Google Security Blog, 12/2022](https://security.googleblog.com/2022/12/memory-safe-languages-in-android-13.html)).

## Kiến thức

### 1. Năm "siêu năng lực"
Trong khối `unsafe { }` hoặc `unsafe fn`, bạn được thêm đúng 5 việc:
1. Dereference raw pointer (`*const T`, `*mut T`).
2. Gọi hàm `unsafe` (bao gồm hàm FFI).
3. Truy cập/sửa `static mut`.
4. Cài `unsafe trait` (như `Send`, `Sync`, `Allocator`).
5. Đọc trường của `union`.

Borrow checker, kiểm tra kiểu, kiểm tra biên của slice... **vẫn hoạt động** trong `unsafe`. `unsafe` không tắt gì — nó chỉ chuyển trách nhiệm chứng minh một số điều kiện từ trình biên dịch sang bạn.

Edition 2024 thêm hai thay đổi: thân `unsafe fn` không còn tự động là khối unsafe (lint `unsafe_op_in_unsafe_fn` mặc định bật), và khối `extern` phải viết `unsafe extern`. Ý đồ: mỗi thao tác nguy hiểm phải được đánh dấu riêng.

### 2. Ví dụ cơ bản

{{bin:chapter-19/unsafe_basics}}

{{out:chapter-19/unsafe_basics}}

- `chia_doi_mut` là cách `split_at_mut` của thư viện chuẩn được cài. Borrow checker không thể chứng minh `[0, mid)` và `[mid, len)` không chồng lấn, nên ta dùng raw pointer — và **viết lập luận** trong comment `// SAFETY:`. API bên ngoài vẫn an toàn: nhận `&mut [T]`, trả hai `&mut [T]`, `assert!` chặn `mid` sai.
- `&raw const x` (từ 1.82) tạo raw pointer mà không đi qua tham chiếu trung gian — quan trọng với dữ liệu chưa căn chỉnh hoặc chưa khởi tạo.
- `MaybeUninit<T>`: bộ nhớ *có thể* chưa khởi tạo. Đọc bộ nhớ chưa khởi tạo là UB, nên ta ghi đủ 4 phần tử trước khi `assume_init`.
- `get_unchecked` bỏ kiểm tra biên — chỉ dùng khi đã đo và thấy kiểm tra biên là nút thắt (hiếm).
- `union BitF32` đọc mẫu bit của số thực (thực tế dùng `f32::to_bits()` an toàn hơn).

### 3. Trait `Allocator` (1.100)

{{bin:chapter-19/allocator_api}}

{{out:chapter-19/allocator_api}}

Từ 1.100, `Vec`, `Box` và các collection nhận tham số bộ cấp phát: `Vec<T, A: Allocator = Global>`. Hàm `*_in` tạo collection với bộ cấp phát chỉ định: `Vec::with_capacity_in(4, &arena)`, `Box::new_in(x, &arena)`.

Arena **bump allocator** trong ví dụ:
- Cấp phát = làm tròn "đỉnh" lên bội số căn chỉnh rồi cộng thêm kích thước. Không tìm kiếm, không khóa — vài lệnh máy.
- Giải phóng từng khối = không làm gì; cả vùng biến mất khi `Bump` bị hủy.
- Hết chỗ → trả `AllocError`; `try_reserve` biến lỗi đó thành `Err` thay vì làm sập chương trình.
- Lifetime bảo vệ ta: `Vec<u32, &Bump<4096>>` mượn `arena`, nên không thể sống lâu hơn arena — một lỗi use-after-free kinh điển của arena trong C++ bị chặn lúc biên dịch.

Ứng dụng thực tế: trình biên dịch (cấp phát node AST cho một hàm rồi bỏ cả cụm), game (bộ nhớ mỗi frame), máy chủ (bộ nhớ mỗi request), cơ sở dữ liệu (bộ nhớ mỗi truy vấn). Trước 1.100, crate như `bumpalo` phải tự định nghĩa collection riêng hoặc dùng nightly.

**`DropGuard`** (1.100): `DropGuard::new(gia_tri, closure)` chạy closure khi guard bị drop — giống `defer` của Go/Zig, hay *scope guard*. `DropGuard::dismiss(g)` hủy việc dọn dẹp (ví dụ: rollback khi lỗi, nhưng không rollback khi commit thành công). Lưu ý `dismiss` là hàm liên kết, không phải method, để không che phương thức của giá trị bên trong.

## Góc chuyên sâu: hợp đồng an toàn và Miri
Mỗi hàm `unsafe` có **điều kiện tiên quyết** (precondition) — ví dụ `slice::from_raw_parts(p, n)` yêu cầu `p` khác null, căn chỉnh đúng, trỏ tới `n` phần tử hợp lệ đã khởi tạo, không ai đang giữ `&mut` tới vùng đó, và tổng kích thước không vượt `isize::MAX`. Thư viện chuẩn ghi rõ trong mục `# Safety` của tài liệu. Quy ước cộng đồng:
- Mỗi `unsafe fn` có mục `# Safety` trong doc comment.
- Mỗi khối `unsafe { }` có comment `// SAFETY:` giải thích vì sao điều kiện được thỏa. Clippy có lint `undocumented_unsafe_blocks`.

**Miri** là trình thông dịch MIR phát hiện UB lúc chạy: đọc ngoài biên, dùng sau giải phóng, vi phạm quy tắc aliasing (mô hình Stacked/Tree Borrows), đọc bộ nhớ chưa khởi tạo, data race. `cargo +nightly miri test` nên nằm trong CI của mọi crate có `unsafe`.

## Lỗi thường gặp
- Tạo `&mut T` từ raw pointer khi có `&T` khác cùng trỏ vào → UB dù không "đọc ghi gì sai". Quy tắc aliasing vẫn áp dụng.
- `std::mem::transmute` giữa các kiểu khác kích thước hoặc có giá trị không hợp lệ (`transmute::<u8, bool>(2)`) → UB.
- Quên rằng panic có thể xảy ra giữa chừng khối `unsafe`, để lại cấu trúc dữ liệu ở trạng thái dở dang (ví dụ `len` đã tăng mà phần tử chưa ghi). Đây là lý do *DropGuard / scope guard* hữu ích.
- `unsafe impl Send` cho kiểu chứa raw pointer mà không thật sự an toàn.

## Bài tập
1. Viết `fn hoan_doi<T>(a: &mut T, b: &mut T)` bằng `std::ptr::swap` và giải thích vì sao an toàn.
2. Chạy ví dụ `unsafe_basics` dưới Miri (`cargo +nightly miri run --bin unsafe_basics`). Sau đó cố tình đọc `buf` trước khi ghi đủ, xem Miri báo gì.
3. Thêm `fn reset(&mut self)` cho `Bump` và giải thích vì sao phải đòi `&mut self` (gợi ý: không còn collection nào đang mượn).
4. Viết một `Allocator` đếm số byte đang dùng bọc quanh `Global`, in thống kê khi chương trình kết thúc.

## Tóm tắt
- `unsafe` mở 5 khả năng; mọi kiểm tra khác vẫn còn. Mục tiêu là bọc `unsafe` trong API an toàn, có lập luận `SAFETY`.
- `MaybeUninit`, raw pointer, `union` cho phép làm việc cấp thấp có kiểm soát; Miri phát hiện UB.
- Trait `Allocator` (1.100) cho phép collection chuẩn dùng arena, pool, bộ cấp phát riêng; `DropGuard` cho dọn dẹp kiểu `defer`.

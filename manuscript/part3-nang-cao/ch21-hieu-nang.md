---
chapter: 21
title: "Hiệu năng: đo, hiểu phần cứng, SIMD"
part: 3
code: code/chapter-21
---

# Chương 21. Hiệu năng: đo, hiểu phần cứng, SIMD

## Mục tiêu
- Đo đúng: `black_box`, làm nóng, benchmark thống kê, profiler.
- Hiểu ba nguồn chậm phổ biến: cache, nhánh, cấp phát.
- Vector hóa số thực bằng `algebraic_add` (**Rust 1.98**) và SIMD tường minh qua `std::arch` với phát hiện CPU lúc chạy.
- Biết các nút vặn: profile release, LTO, `codegen-units`, PGO, `target-cpu`.

## Câu chuyện
"Rust nhanh" không có nghĩa là mọi chương trình Rust đều nhanh. Rust cho bạn *khả năng* viết code nhanh ngang C mà không đánh đổi an toàn, và không ẩn chi phí sau GC hay runtime. Nhưng bạn vẫn phải đo, hiểu phần cứng, và chọn cấu trúc dữ liệu đúng. Chương này là cầu nối từ CPU sang GPU ở Phần 5: cùng một tư duy — **dữ liệu liên tục, xử lý song song theo làn (lane)** — sẽ xuất hiện lại ở quy mô hàng nghìn luồng.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-21/hieu_nang}}

{{out:chapter-21/hieu_nang}}

### 2. Đo cho đúng
- **Luôn `--release`**.
- **`std::hint::black_box`**: ngăn trình biên dịch tính trước kết quả hay loại bỏ code "không dùng". Phiên bản đầu của ví dụ này quên `black_box` ở đầu vào: LLVM nhận ra `tong_avx2(&xs)` cho cùng kết quả mỗi lần, đưa ra ngoài vòng đo và báo **0.000 ms**. Bài học: kết quả nhanh bất thường thường là đo sai.
- Chạy làm nóng (cache, bộ dự đoán nhánh, tần số CPU), lặp nhiều lần, lấy trung vị. Thực tế hãy dùng `criterion` hoặc `divan`.
- Profiler: `perf` + `cargo flamegraph` (Linux), Instruments (macOS), Windows Performance Analyzer / VTune / Superluminal (Windows), `samply` (đa nền tảng).

### 3. Vector hóa số thực và `algebraic_add` (1.98)
Phép cộng số thực IEEE **không có tính kết hợp**: `(a + b) + c` có thể khác `a + (b + c)` do làm tròn. Vì vậy trình biên dịch *không được phép* chia vòng cộng thành 8 tổng con song song (SIMD) — sẽ đổi kết quả. Hệ quả: `tong_thuong` cộng tuần tự từng số, khoảng 4 ms trên máy tác giả.

`f32::algebraic_add` (cùng `algebraic_sub/mul/div/rem`, **1.98**) nói với trình biên dịch: "tôi cho phép sắp xếp lại phép tính theo luật đại số". LLVM lập tức vector hóa → nhanh khoảng 4–5 lần trên máy tác giả. Kết quả lệch ở chữ số thứ 7 (`1980000.0` vs `1979962.2`) — chính vì thứ tự cộng khác. Đây là đánh đổi có chủ đích, phạm vi hẹp (chỉ phép tính được đánh dấu), an toàn hơn cờ toàn cục `-ffast-math` của C.

### 4. SIMD tường minh với `std::arch`
- `std::arch::x86_64::*` chứa intrinsic của Intel/AMD (`_mm256_add_ps` = cộng 8 `f32` một lệnh AVX). Tương tự có `aarch64` (NEON), `wasm32` (simd128).
- `#[target_feature(enable = "avx2")]` cho phép hàm dùng lệnh AVX2. Gọi hàm như vậy là `unsafe` nếu CPU có thể không hỗ trợ → kiểm tra trước bằng `is_x86_feature_detected!("avx2")` rồi mới gọi. Đây là **runtime dispatch**: một binary chạy trên mọi CPU, dùng lệnh tốt nhất có sẵn.
- `as_chunks::<8>()` chia slice thành các mảng `[f32; 8]` + phần dư — vừa khít một thanh ghi AVX.
- `std::simd` (SIMD di động, viết một lần chạy mọi kiến trúc) vẫn chỉ có trên nightly; trên stable dùng crate `wide` hoặc `pulp`.

### 5. Cache
Duyệt ma trận 2048×2048 `u32` (16 MB) theo hàng: đọc liên tục, mỗi lần nạp một cache line 64 byte dùng được cả 16 phần tử. Theo cột: mỗi phần tử cách nhau 8 KB, mỗi lần đọc là một cache miss → **chậm khoảng 15 lần** với cùng số phép tính. Quy tắc: dữ liệu dùng cùng nhau nên nằm cạnh nhau (*data-oriented design*: `struct` của các `Vec` thay vì `Vec` của `struct` khi chỉ xử lý một trường).

### 6. Các nút vặn khi build
```toml
[profile.release]
lto = "fat"            # tối ưu xuyên crate lúc link
codegen-units = 1      # ít đơn vị biên dịch hơn -> tối ưu tốt hơn, build chậm hơn
panic = "abort"        # bỏ unwinding
```
- `RUSTFLAGS="-C target-cpu=native"`: dùng mọi lệnh CPU máy hiện tại (binary có thể không chạy trên máy cũ hơn).
- **PGO** (profile-guided optimization) qua `cargo-pgo`: chạy chương trình với tải thật, thu hồ sơ, biên dịch lại — thường thêm 10–20% cho chương trình nhiều nhánh như trình biên dịch, máy chủ.
- `core::hint::cold_path()` (**1.95**): đánh dấu nhánh hiếm (xử lý lỗi) để trình biên dịch đặt nó xa đường nóng.

## Góc chuyên sâu: kiểm tra biên có chậm không?
`xs[i]` kiểm tra `i < len` mỗi lần. Trong thực tế:
- Iterator không có kiểm tra biên.
- LLVM thường loại bỏ kiểm tra khi chứng minh được `i < len` (ví dụ `for i in 0..xs.len()`).
- Mẹo: `let xs = &xs[..n];` một lần trước vòng lặp để LLVM biết độ dài, hoặc `assert!(n <= xs.len())` ở đầu hàm.
Chỉ dùng `get_unchecked` (unsafe) khi profiler chỉ rõ đó là nút thắt và các cách trên không đủ.

## Lỗi thường gặp
- Đo bản debug; đo một lần; quên `black_box`.
- Tối ưu trước khi đo; tối ưu phần chiếm 2% thời gian.
- Dùng `-C target-cpu=native` cho binary phát hành rộng rãi → crash `illegal instruction` trên CPU cũ.
- Cấp phát trong vòng lặp nóng (`format!`, `to_string`, `collect` tạm) — tái sử dụng buffer.

## Bài tập
1. Thêm phiên bản `tong_algebraic` dùng `f64` và so sánh tốc độ, sai số.
2. Viết bản NEON của `tong_avx2` cho `aarch64` dùng `#[cfg(target_arch = "aarch64")]`.
3. Viết lại phép duyệt theo cột bằng cách chia khối (tiling) 64×64 và đo lại.
4. Dùng `cargo flamegraph` (hoặc `samply`) cho `mini_linter` ở chương 26, tìm hàm tốn thời gian nhất.

## Tóm tắt
- Đo đúng trước, tối ưu sau; `black_box` và benchmark thống kê là bắt buộc.
- Cache và vector hóa quyết định phần lớn hiệu năng tính toán; `algebraic_add` (1.98) mở khóa vector hóa số thực có kiểm soát.
- `std::arch` + phát hiện CPU lúc chạy cho SIMD tường minh — bước đệm trước khi lên GPU.

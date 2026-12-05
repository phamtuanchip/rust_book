---
chapter: 13
title: "Kiểm thử, tài liệu và chất lượng code"
part: 2
code: code/chapter-13
---

# Chương 13. Kiểm thử, tài liệu và chất lượng code

## Mục tiêu
- Viết unit test, integration test, doc test; test panic bằng `#[should_panic]`.
- Dùng `assert_matches!` (**Rust 1.96**).
- Biết bộ công cụ chất lượng: clippy, miri, fuzzing, property test, benchmark, đo độ phủ.

## Câu chuyện
Hệ kiểu của Rust loại bỏ cả một lớp lỗi, nhưng không bắt được lỗi logic: tính sai thuế, chia sai phần, so sánh nhầm `<` với `<=`. Test vẫn cần — và Rust làm cho việc viết test rẻ đến mức không có lý do để bỏ qua: không cần framework, không cần cấu hình, `cargo test` là chạy.

## Kiến thức

### 1. Ba loại test

{{code:chapter-13/src/lib.rs}}

- **Unit test** nằm ngay trong file, trong `mod tests` có `#[cfg(test)]` — chỉ biên dịch khi chạy test, không vào binary release. Vì là module con, test được truy cập cả hàm riêng tư (`use super::*`).
- **Doc test**: khối code trong comment `///` được `cargo test` biên dịch và chạy. Tài liệu không thể lỗi thời mà không ai biết.
- **Integration test**: file trong thư mục `tests/`, mỗi file là một crate riêng chỉ thấy API `pub` — kiểm thử từ góc nhìn người dùng.

{{code:chapter-13/tests/tich_hop.rs}}

Chạy:
```bash
cargo test -p chapter-13              # tất cả
cargo test -p chapter-13 chia_phan    # lọc theo tên
cargo test -- --nocapture             # hiện println! trong test
cargo test --doc                      # chỉ doc test
```
Kết quả thật trên CI của sách: `5 passed` (unit), `1 passed` (integration), `1 passed` (doc test).

### 2. Các macro kiểm tra
- `assert!(dk, "thông báo {}", x)`, `assert_eq!(a, b)`, `assert_ne!(a, b)` — in giá trị hai vế khi sai.
- `#[should_panic(expected = "n phai > 0")]` — test đạt khi hàm panic với thông báo chứa chuỗi đó.
- `assert_matches!(expr, PATTERN if guard)` (**1.96**) — kiểm tra theo pattern, in giá trị thật khi không khớp. Không nằm trong prelude: `use std::assert_matches;`.
- Test có thể trả `Result<(), E>` để dùng `?` bên trong.

### 3. Thuộc tính hữu ích
- `#[ignore]` — test chậm, chỉ chạy với `cargo test -- --ignored`.
- Test chạy **song song** theo mặc định (mỗi test một thread). Test dùng chung tài nguyên (file, cổng mạng) phải tự tránh xung đột hoặc chạy `-- --test-threads=1`.

### 4. Bin dùng thư viện đã test

{{bin:chapter-13/test_demo}}

{{out:chapter-13/test_demo}}

### 5. Bộ công cụ chất lượng
| Công cụ | Việc | Ghi chú |
|---|---|---|
| `cargo clippy -- -D warnings` | Lint | CI của sách bật cho mọi ví dụ |
| `cargo fmt --check` | Định dạng | |
| `cargo +nightly miri test` | Thông dịch, phát hiện UB trong `unsafe` | Bắt buộc với crate có `unsafe` |
| `cargo fuzz` (libFuzzer) | Fuzzing theo độ phủ | Chương 25 có fuzz "thủ công" |
| `proptest`, `quickcheck` | Property-based test | "với mọi đầu vào, tổng các phần bằng tổng" — như test `chia_phan_bao_toan_tong` |
| `criterion`, `divan` | Benchmark thống kê | Thay cho đo thời gian thủ công |
| `cargo llvm-cov` | Độ phủ code | |
| `cargo audit`, `cargo deny` | Lỗ hổng/giấy phép trong dependency | |
| `cargo-mutants` | Mutation testing | Kiểm tra test có thật sự bắt lỗi |

## Góc chuyên sâu: property test thay cho ví dụ
Test `chia_phan_bao_toan_tong` không kiểm tra một ví dụ cụ thể mà kiểm tra **tính chất**: với mọi `tong` trong 0..50 và `n` trong 1..7, tổng các phần bằng `tong` và chênh lệch không quá 1. Property test (với `proptest`) làm việc này với đầu vào ngẫu nhiên và tự *thu nhỏ* phản ví dụ khi tìm thấy lỗi. Với hàm thuần (pure) — phổ biến trong Rust — đây là cách tìm lỗi biên hiệu quả nhất.

## Lỗi thường gặp
- Test phụ thuộc thứ tự `HashMap` → lúc pass lúc fail.
- Test chạy song song cùng ghi một file tạm → dùng `tempfile` hoặc tên file riêng mỗi test.
- Doc test thiếu `use ten_crate::...` → doc test là crate ngoài, phải import.
- So sánh `f64` bằng `assert_eq!` sau nhiều phép tính → so sánh với sai số: `assert!((a - b).abs() < 1e-9)`.

## Bài tập
1. Thêm doc test cho `mat_khau_manh` có cả trường hợp thất bại.
2. Viết property test bằng `proptest` cho `trung_vi`: kết quả luôn nằm giữa min và max.
3. Viết benchmark bằng `criterion` so sánh `trung_vi` dùng `sort_by` và `select_nth_unstable_by`.
4. Cố ý làm sai `chia_phan` (bỏ phần dư) và xem test nào bắt được.

## Tóm tắt
- `cargo test` chạy unit test, integration test, doc test — không cần framework.
- Doc test giữ tài liệu luôn đúng; integration test giữ API công khai đúng.
- Kết hợp clippy, miri, fuzzing, property test và benchmark để đi xa hơn những gì hệ kiểu bảo đảm.

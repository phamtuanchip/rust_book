---
chapter: 20
title: "FFI: Rust nói chuyện với C (và mọi ngôn ngữ khác)"
part: 3
code: code/chapter-20
---

# Chương 20. FFI: Rust nói chuyện với C (và mọi ngôn ngữ khác)

## Mục tiêu
- Gọi hàm C từ Rust; truyền callback Rust cho C.
- Xuất hàm Rust theo C ABI để C/C++/Python/Node/Go gọi được.
- Làm việc với chuỗi C (`CString`, `CStr`, literal `c"..."`), hàm `safe` trong khối extern, hàm C-variadic viết bằng Rust (**Rust 1.99**).
- Biết các công cụ: `bindgen`, `cbindgen`, `cxx`, PyO3, napi-rs.

## Câu chuyện
Gần như không tổ chức nào viết lại toàn bộ hệ thống sang Rust trong một lần. Firefox đưa từng thành phần Rust vào codebase C++ khổng lồ (bộ máy CSS Stylo, mã hóa ký tự `encoding_rs`); Android thêm Rust cho code mới bên cạnh hàng triệu dòng C/C++; Python có Ruff, Polars, pydantic-core viết bằng Rust nhưng người dùng chỉ `pip install`. Tất cả nhờ một điều: **Rust nói được C ABI** — "ngôn ngữ chung" ở cấp nhị phân mà mọi ngôn ngữ đều hiểu.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-20/ffi_c}}

{{out:chapter-20/ffi_c}}

### 2. Gọi C từ Rust
- Khai báo trong `unsafe extern "C" { ... }` (edition 2024 bắt buộc từ khóa `unsafe` trước `extern`: bạn đang *hứa* chữ ký khai báo khớp với hàm thật).
- Mặc định mọi hàm trong khối là `unsafe` để gọi. Hàm không có điều kiện an toàn nào (như `abs`) có thể đánh dấu `safe fn` (từ 1.82) → gọi như hàm thường.
- Kiểu C: dùng `std::ffi::{c_int, c_char, c_void, ...}` thay vì đoán `i32`; struct dùng `#[repr(C)]` để có bố cục giống C.
- Linker: hàm C chuẩn (`strlen`, `qsort`, `atoi`) đã có trong thư viện C của hệ thống. Thư viện khác thì dùng `#[link(name = "...")]` hoặc `build.rs` + crate `cc` để biên dịch file `.c` cùng dự án.

### 3. Callback và panic
`so_sanh_giam` là `unsafe extern "C" fn` — địa chỉ của nó được truyền cho `qsort` (code C) và C gọi ngược vào Rust. Quy tắc: **panic không được vượt qua biên FFI** với ABI `"C"` (Rust sẽ abort). Nếu callback có thể panic, bọc bằng `std::panic::catch_unwind` và trả mã lỗi; hoặc dùng ABI `"C-unwind"` khi cả hai phía hỗ trợ unwinding.

### 4. Chuỗi
| Rust | C | Chuyển đổi |
|---|---|---|
| `String` / `&str` (UTF-8, có độ dài, không có `\0`) | `char*` kết thúc `\0` | `CString::new(s)?` (lỗi nếu `s` chứa `\0`) → `.as_ptr()` |
| `&CStr` | `const char*` mượn | `CStr::from_ptr(p)` (unsafe) → `.to_str()?` |
| `c"..."` (literal, 1.77) | hằng chuỗi | kiểu `&'static CStr` |

Bẫy kinh điển: `CString::new(s).unwrap().as_ptr()` trong cùng một biểu thức — `CString` tạm bị drop ngay cuối câu lệnh, con trỏ treo. Giữ `CString` trong biến.

### 5. Xuất hàm Rust cho C
```rust
#[unsafe(no_mangle)]                 // giữ nguyên tên ký hiệu (edition 2024: attribute "unsafe")
pub extern "C" fn tinh_tong(a: i32, b: i32) -> i32 { a + b }
```
Trong `Cargo.toml`: `[lib] crate-type = ["cdylib"]` (thư viện động .so/.dll/.dylib) hoặc `"staticlib"` (.a/.lib). `cbindgen` sinh header `.h` tự động. Chương 25 có ví dụ đầy đủ về API C cho một đối tượng Rust (con trỏ "mờ", hàm tạo/hủy, mã lỗi).

**Hàm C-variadic viết bằng Rust** (**1.99**): `tong_bien_doi(n: usize, mut args: ...)` — C gọi được như `printf`. `args` có kiểu `VaList`; mỗi lần `args.next_arg::<i64>()` lấy một đối số. Trước 1.99, chỉ *khai báo* được hàm variadic của C, không *định nghĩa* được trong Rust — đây là mảnh ghép cuối cho việc thay thế hoàn toàn một thư viện C có API kiểu `log_printf(fmt, ...)`.

### 6. Công cụ theo ngôn ngữ
| Ngôn ngữ | Công cụ | Ví dụ dùng thật |
|---|---|---|
| C → Rust | `bindgen` (sinh khai báo từ header) | Bindings cho OpenSSL, SQLite |
| Rust → C | `cbindgen` (sinh header) | Thư viện Rust dùng trong app C |
| C++ ↔ Rust | `cxx`, `autocxx` | Chromium dùng `cxx` |
| Python | PyO3 + maturin | Ruff, Polars, pydantic-core, tokenizers (Hugging Face) |
| Node.js | napi-rs | SWC, Rspack, Biome... |
| Swift/Kotlin | UniFFI | Firefox mobile (Mozilla) |
| WebAssembly | wasm-bindgen | (chương 22) |

## Góc chuyên sâu: ABI là gì
ABI (Application Binary Interface) quy định ở cấp máy: tham số truyền qua thanh ghi nào, ai dọn stack, struct bố cục ra sao, tên ký hiệu thế nào. Rust **không có ABI ổn định** cho kiểu Rust (bố cục struct `repr(Rust)` có thể đổi giữa các phiên bản trình biên dịch để tối ưu) — vì vậy hai thư viện Rust động biên dịch bằng hai phiên bản rustc khác nhau không nói chuyện trực tiếp được. Ranh giới giữa các thành phần biên dịch riêng luôn dùng `extern "C"` + `#[repr(C)]`. Đây cũng là lý do hệ sinh thái Rust ưa liên kết tĩnh.

## Lỗi thường gặp
- Khai báo chữ ký sai (`i32` thay cho `c_long` trên nền tảng mà `long` là 64-bit) → UB âm thầm. Dùng `bindgen`.
- Truyền `&str` cho C → không có `\0` cuối. Dùng `CString`.
- Giải phóng bộ nhớ Rust bằng `free()` của C (hoặc ngược lại) → phải trả về cho đúng bộ cấp phát đã cấp. Cung cấp hàm `..._free` từ phía Rust.
- Để panic vượt biên FFI.

## Bài tập
1. Dùng crate `cc` trong `build.rs` để biên dịch một file C chứa `int nhan_doi(int)` và gọi từ Rust.
2. Biến `chapter-25` thành `cdylib`, viết chương trình C nhỏ gọi `bo_dem_tao/them/huy`.
3. Viết module Python bằng PyO3 xuất hàm `dem_tu(s: str) -> dict`; so sánh tốc độ với bản Python thuần.
4. Gọi `getenv` từ libc qua FFI và chuyển kết quả thành `Option<String>`.

## Tóm tắt
- `unsafe extern "C"` để gọi C; `extern "C" fn` + `#[unsafe(no_mangle)]` để C gọi Rust.
- Chuỗi qua `CString`/`CStr`; không để panic vượt biên; ai cấp phát người đó giải phóng.
- Rust 1.99 cho phép định nghĩa hàm C-variadic; hệ sinh thái có công cụ cho C++, Python, Node, Swift, Kotlin — nền tảng cho chiến lược chuyển dần sang Rust ở Phần 4.

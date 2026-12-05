---
chapter: 18
title: "Macro: sinh code lúc biên dịch"
part: 3
code: code/chapter-18
---

# Chương 18. Macro: sinh code lúc biên dịch

## Mục tiêu
- Viết `macro_rules!` với các loại fragment và lặp `$(...)*`.
- Hiểu macro thủ tục (procedural macro): derive, attribute, function-like.
- Dùng `cfg_select!` (**Rust 1.95**) cho code phụ thuộc nền tảng.
- Biết khi nào *không* nên dùng macro.

## Câu chuyện
`#[derive(Serialize, Deserialize)]` của `serde` biến một struct thành thứ đọc/ghi được JSON, YAML, MessagePack... mà không có reflection lúc chạy. `#[tokio::main]` dựng runtime. `sqlx::query!` kiểm tra câu SQL **với cơ sở dữ liệu thật lúc biên dịch**. Cả ba là macro — chương trình Rust chạy bên trong trình biên dịch để sinh code Rust khác.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-18/macros}}

{{out:chapter-18/macros}}

### 2. `macro_rules!` — macro khai báo
Macro khai báo so khớp **cây token** đầu vào với các pattern và thay thế:
```rust
macro_rules! ten {
    (pattern1) => { code1 };
    (pattern2) => { code2 };
}
```
Fragment thường dùng: `$e:expr` (biểu thức), `$i:ident` (tên), `$t:ty` (kiểu), `$l:literal`, `$p:pat`, `$b:block`, `$tt:tt` (một cây token bất kỳ).

- `ban_do!`: `$($k:expr => $v:expr),* $(,)?` nghĩa là "không hoặc nhiều cặp `k => v` ngăn bởi dấu phẩy, dấu phẩy cuối tùy chọn". Phần thân `$( m.insert($k, $v); )*` lặp lại cho mỗi cặp.
- `kiem_tra_khoang!` **sinh hàm**: mỗi `ten: lo..=hi` thành một `fn ten(x: i32) -> bool`. Hữu ích khi có nhiều hàm cùng khuôn (bảng lệnh, getter, test case).
- `dem!` đệ quy trên token — đếm số đối số lúc biên dịch.
- Macro Rust **hygienic**: biến `m` bên trong `ban_do!` không va chạm với biến `m` của người gọi.

### 3. Macro thủ tục (procedural macro)
Ba loại:
- `#[derive(Ten)]` — thêm code cho struct/enum (ví dụ `serde`, `thiserror`, `clap::Parser`).
- `#[ten(...)]` attribute — biến đổi item được gắn (`#[tokio::main]`, `#[test]`).
- `ten!(...)` function-like — như `macro_rules!` nhưng logic tùy ý (`sqlx::query!`).

Macro thủ tục phải nằm trong crate riêng có `proc-macro = true`. Sách có crate `chapter-18-derive`:

{{code:chapter-18-derive/src/lib.rs}}

- `syn` phân tích `TokenStream` thành cây cú pháp (`DeriveInput`).
- `quote!` sinh lại `TokenStream`; `#ten` chèn biến, `#(...)*` lặp.
- Lỗi trả về bằng `syn::Error::to_compile_error()` — người dùng nhận thông báo lỗi trỏ đúng vào code của họ, như lỗi biên dịch thường.

### 4. `cfg_select!` (1.95)
```rust
let nen_tang = cfg_select! {
    windows => "Windows",
    target_os = "linux" => "Linux",
    _ => "khac",
};
```
Như một `match` trên cấu hình biên dịch: chọn nhánh đầu tiên có điều kiện đúng. Trước đây phải dùng crate `cfg-if` hoặc lặp lại nhiều khối `#[cfg(...)]` với điều kiện phủ định cẩn thận.

## Góc chuyên sâu: macro mở rộng khi nào
Thứ tự trong trình biên dịch: phân tích token → **mở rộng macro** → phân giải tên → kiểm tra kiểu → borrow check → sinh mã. Vì macro chạy trước kiểm tra kiểu, nó không biết kiểu của biểu thức — chỉ thấy token. Đó là lý do derive macro chỉ nhìn thấy *cú pháp* của struct (tên trường, kiểu viết trong code), không biết `T` "thực sự" là gì.

Xem code sau khi mở rộng: `cargo install cargo-expand` rồi `cargo expand --bin macros`. Rất nên làm khi gỡ lỗi macro.

Macro thủ tục làm chậm biên dịch (phải biên dịch `syn` + chạy macro). Dự án lớn thường đo thời gian bằng `cargo build --timings`.

## Khi nào không nên dùng macro
- Khi hàm hoặc generic làm được — chúng dễ đọc, có kiểu, có tài liệu, rust-analyzer hiểu tốt hơn.
- Khi DSL macro khiến người mới không đọc nổi code.
Macro tốt nhất là macro *loại bỏ code lặp lại* mà generic không diễn đạt được: số lượng đối số thay đổi, sinh item (hàm, impl), kiểm tra lúc biên dịch.

## Lỗi thường gặp
- Quên `{{ ... }}` (hai ngoặc) khi macro biểu thức cần nhiều câu lệnh → biến tạm lọt ra ngoài hoặc lỗi cú pháp.
- `$x:expr` dùng hai lần trong thân → biểu thức chạy hai lần (có thể có tác dụng phụ). Gán vào biến trước.
- Macro định nghĩa sau chỗ dùng trong cùng file → `macro_rules!` tuân thứ tự văn bản; đặt lên đầu hoặc `#[macro_export]`.
- Derive macro báo lỗi khó hiểu → dùng `syn::Error::new_spanned` để chỉ đúng vị trí.

## Bài tập
1. Viết `macro_rules! hashset` tương tự `vec!`.
2. Viết macro `enum_str!` sinh enum kèm `fn ten(&self) -> &'static str` cho mỗi biến thể.
3. Mở rộng derive `MoTa` để sinh thêm `fn ten_truong() -> &'static [&'static str]`.
4. Dùng `cfg_select!` chọn đường dẫn thư mục cấu hình mặc định theo hệ điều hành.

## Tóm tắt
- `macro_rules!` so khớp token và sinh code; hygienic; mạnh cho số đối số thay đổi và sinh item.
- Macro thủ tục là chương trình Rust chạy lúc biên dịch (`syn` + `quote`), nền tảng của serde, tokio, clap.
- `cfg_select!` (1.95) gọn gàng cho code đa nền tảng. Ưu tiên hàm/generic trước macro.

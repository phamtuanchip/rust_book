---
chapter: 18
title: "Macro: sinh code lúc biên dịch"
part: 3
code: code/chapter-18
summary: "400 hàm sao chép qua lại được thay bằng một bảng 128 dòng. Macro là chương trình chạy trong trình biên dịch, và nên được dùng dè dặt."
---

# Chương 18. Macro: sinh code lúc biên dịch

## Mục tiêu

Bạn đã dùng macro từ dòng code đầu tiên: `println!`, `vec!`, `#[derive(Debug)]`. Chương này mở nắp chúng ra. Macro trong Rust là những chương trình chạy *bên trong trình biên dịch* để sinh ra code Rust khác — và chúng là nền tảng của một số thư viện quan trọng nhất trong hệ sinh thái. Đọc xong, bạn sẽ:

- viết macro khai báo `macro_rules!` với các loại fragment và cú pháp lặp `$(...)*`;
- hiểu ba loại macro thủ tục — derive, attribute và function-like — và viết một derive macro của riêng mình;
- dùng `cfg_select!`, ổn định ở **Rust 1.95**, cho code phụ thuộc nền tảng;
- biết khi nào *không* nên dùng macro — điều quan trọng không kém.

## Câu chuyện: 128 trường

Chuẩn ISO 8583 — định dạng thông điệp mà gần như mọi hệ thống thẻ thanh toán trên thế giới dùng để nói chuyện với nhau — định nghĩa 128 trường dữ liệu. Mỗi trường có một số thứ tự, một kiểu (số, chữ, nhị phân), một độ dài cố định hoặc thay đổi, và một ý nghĩa. Trường 2 là số thẻ, trường 4 là số tiền giao dịch, trường 39 là mã phản hồi...

Trong bản C cũ, mỗi trường có một hàm đọc, một hàm ghi, một hàm kiểm tra — gần 400 hàm gần như giống hệt nhau, được viết tay và sao chép qua lại. Chị Lan đã tìm thấy ba chỗ mà ai đó sao chép một hàm, sửa số thứ tự trường, nhưng quên sửa độ dài tối đa.

Khi viết lại bằng Rust, Vy đề xuất một cách khác: mô tả 128 trường trong một bảng duy nhất, và để một macro sinh ra mọi hàm từ bảng đó.

```rust
dinh_nghia_truong! {
    2  => so_the:     LLVAR(19),  so,
    3  => ma_xu_ly:   CODINH(6),  so,
    4  => so_tien:    CODINH(12), so,
    39 => ma_phan_hoi: CODINH(2), chu,
    // ...
}
```

Một dòng cho mỗi trường. Sửa một chỗ, mọi hàm liên quan cập nhật theo. Không thể quên sửa độ dài.

{{fig:ch18-bang}}

Và khi cần trả kết quả giao dịch dưới dạng JSON cho ứng dụng di động, nhóm chỉ thêm một dòng `#[derive(Serialize)]` vào struct — thư viện `serde` sinh ra toàn bộ code chuyển đổi, nhanh như viết tay, mà không cần reflection lúc chạy như Java hay Go. Đó cũng là một macro.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-18/macros}}

{{out:chapter-18/macros}}

### 2. `macro_rules!` — macro khai báo

Macro khai báo hoạt động bằng cách **so khớp cây token** đầu vào với các pattern, và thay thế bằng code tương ứng — giống một `match`, nhưng trên cú pháp thay vì trên giá trị:

```rust
macro_rules! ten {
    (pattern1) => { code1 };
    (pattern2) => { code2 };
}
```

Trong pattern, bạn bắt các phần của đầu vào bằng *fragment*: `$e:expr` bắt một biểu thức, `$i:ident` bắt một tên (định danh), `$t:ty` bắt một kiểu, `$l:literal` bắt một giá trị literal, `$p:pat` bắt một pattern, `$b:block` bắt một khối `{}`, và `$tt:tt` bắt một cây token bất kỳ — linh hoạt nhất.

Hãy đi qua ba macro trong ví dụ.

**`ban_do!` — số lượng đối số thay đổi.** Pattern `$($k:expr => $v:expr),* $(,)?` đọc là: "không hoặc nhiều cặp `khóa => giá trị`, ngăn cách bởi dấu phẩy, với một dấu phẩy cuối tùy chọn". Phần thân `$( m.insert($k, $v); )*` lặp lại câu lệnh `insert` cho mỗi cặp bắt được. Đây là điều mà hàm thông thường không làm được: một hàm Rust có số tham số cố định. `vec![1, 2, 3]` hoạt động theo đúng cách này.

**`kiem_tra_khoang!` — sinh ra hàm.** Mỗi dòng `ten: lo..=hi` trong đầu vào được biến thành một hàm `fn ten(x: i32) -> bool`. Macro không chỉ sinh biểu thức — nó có thể sinh ra *item*: hàm, struct, khối `impl`. Đây chính là kỹ thuật mà macro `dinh_nghia_truong!` của Vy dùng.

**`dem!` — đệ quy.** Macro gọi chính nó với ít token hơn mỗi lần, cho đến khi hết, để đếm số đối số *lúc biên dịch*. Kết quả là một hằng số.

**Hygiene.** Macro của Rust là *hygienic* (vệ sinh): biến `m` khai báo bên trong `ban_do!` không bao giờ va chạm với một biến `m` tình cờ tồn tại ở chỗ gọi macro. Đây là bài học từ macro của C, nơi `#define MAX(a, b) ((a) > (b) ? (a) : (b))` có thể gây ra những lỗi kinh điển khi đối số có tác dụng phụ hoặc khi tên biến trùng nhau. Macro của C là thay thế văn bản thuần túy; macro của Rust hiểu cấu trúc cú pháp.

**Đọc một macro lạ như thế nào.** Ba ký hiệu là đủ để đọc phần lớn `macro_rules!`:

| Viết | Đọc là |
|---|---|
| `$x:expr` | nhận một biểu thức, gọi nó là `x` |
| `$( ... ),*` | lặp lại không hoặc nhiều lần, cách nhau bởi dấu phẩy |
| `$( ... )+` | lặp lại ít nhất một lần |
| `$(,)?` | có thể có thêm một dấu phẩy cuối |

Quy tắc cần nhớ khi viết: biến bắt được trong một cặp `$(...)*` chỉ dùng được trong một cặp `$(...)*` ở phần thân. Số lần lặp ở hai nơi phải khớp nhau.

### 3. Macro thủ tục

Macro thủ tục (*procedural macro*) mạnh hơn nhiều: chúng là những **hàm Rust thật**, nhận một luồng token làm đầu vào và trả về một luồng token khác. Bên trong, bạn có thể làm bất cứ điều gì — phân tích cú pháp phức tạp, đọc file, thậm chí kết nối mạng. Có ba loại:

- **Derive macro** — `#[derive(Ten)]` — thêm code cho một struct hoặc enum. Ví dụ: `serde::Serialize`, `thiserror::Error`, `clap::Parser`.
- **Attribute macro** — `#[ten(...)]` — biến đổi item mà nó được gắn vào. Ví dụ: `#[tokio::main]` biến `async fn main` thành một hàm `main` thường có tạo runtime; `#[test]` đánh dấu hàm test.
- **Function-like macro** — `ten!(...)` — trông như `macro_rules!` nhưng logic tùy ý. Ví dụ nổi tiếng: `sqlx::query!("SELECT ...")` **kết nối tới cơ sở dữ liệu thật lúc biên dịch**, kiểm tra câu SQL có hợp lệ không, và suy ra kiểu Rust của từng cột kết quả. Một lỗi chính tả trong tên cột trở thành lỗi biên dịch.

Macro thủ tục phải nằm trong một crate riêng có khai báo `proc-macro = true` trong `Cargo.toml`. Sách có crate `chapter-18-derive` cài một derive macro `MoTa` đơn giản:

{{code:chapter-18-derive/src/lib.rs}}

Ba thư viện gần như luôn đi cùng nhau khi viết macro thủ tục:

- **`syn`** phân tích `TokenStream` thành một cây cú pháp Rust có cấu trúc. `parse_macro_input!(input as DeriveInput)` cho bạn một `DeriveInput` với tên struct, danh sách trường, các thuộc tính...
- **`quote`** làm việc ngược lại: macro `quote!` cho phép bạn viết code Rust "mẫu" với các chỗ chèn — `#ten` chèn một biến, `#(...)*` lặp lại cho mỗi phần tử — và tạo ra `TokenStream` mới.
- **`proc_macro2`** là cầu nối, cho phép `syn` và `quote` được dùng cả ngoài ngữ cảnh macro (ví dụ trong test).

Khi đầu vào không hợp lệ — ví dụ ai đó dùng `#[derive(MoTa)]` trên một enum trong khi macro chỉ hỗ trợ struct — macro trả về lỗi bằng `syn::Error::to_compile_error()`. Người dùng nhận được một thông báo lỗi trỏ đúng vào code của *họ*, như một lỗi biên dịch thông thường, chứ không phải một panic khó hiểu từ bên trong macro.

{{fig:ch18-derive}}

### 4. `cfg_select!` (Rust 1.95)

Code đa nền tảng thường cần chọn cách cài đặt khác nhau cho Windows, Linux, macOS. Trước đây, bạn phải viết nhiều khối `#[cfg(...)]` với điều kiện phủ định cẩn thận để chúng không chồng lấn, hoặc dùng crate `cfg-if`. Từ **Rust 1.95**, thư viện chuẩn có `cfg_select!`:

```rust
let nen_tang = cfg_select! {
    windows => "Windows",
    target_os = "linux" => "Linux",
    _ => "khac",
};
```

Nó hoạt động như một `match` trên cấu hình biên dịch: chọn nhánh đầu tiên có điều kiện đúng, và chỉ nhánh đó được biên dịch. Những nhánh không được chọn thậm chí không cần biên dịch được trên nền tảng hiện tại — rất hữu ích khi mỗi nhánh gọi API riêng của hệ điều hành.

## Góc chuyên sâu: macro được mở rộng khi nào

Hiểu thứ tự các giai đoạn trong trình biên dịch giúp bạn hiểu giới hạn của macro:

{{fig:ch18-giai-doan}}

Macro chạy **trước** kiểm tra kiểu. Điều này có nghĩa là macro không biết kiểu của bất kỳ biểu thức nào — nó chỉ thấy token. Một derive macro nhìn thấy struct `struct A { x: MyType }` và biết có một trường tên `x` với kiểu được *viết* là `MyType`, nhưng không biết `MyType` là gì, có cài trait nào. Đó là lý do derive macro thường sinh ra code có trait bound (`where MyType: Serialize`) và để trình biên dịch kiểm tra sau.

Khi gỡ lỗi macro, công cụ quan trọng nhất là xem code sau khi mở rộng:

```bash
cargo install cargo-expand
cargo expand --bin macros
```

Bạn sẽ thấy chính xác code mà macro sinh ra, và thường hiểu ngay vì sao có lỗi.

Một lưu ý về chi phí: macro thủ tục làm chậm biên dịch, vì trước hết phải biên dịch `syn` (một thư viện khá lớn) và chính crate macro, rồi chạy macro cho mỗi lần sử dụng. Với dự án lớn, `cargo build --timings` cho bạn biểu đồ thời gian biên dịch từng crate, và macro thủ tục thường hiện lên rõ ràng.

## Khi nào *không* nên dùng macro

Macro là công cụ mạnh, và như mọi công cụ mạnh, dễ bị lạm dụng.

- **Khi hàm hoặc generic làm được.** Hàm có chữ ký kiểu rõ ràng, có tài liệu, rust-analyzer hiểu chúng hoàn toàn, và thông báo lỗi dễ đọc. Macro thì không có những thứ đó. Nếu một hàm generic giải quyết được vấn đề, hãy dùng hàm.
- **Khi macro tạo ra một ngôn ngữ con mà người mới không đọc được.** Một DSL viết bằng macro có thể rất gọn với người viết, nhưng là bức tường với người đọc sau đó — và với AI agent, vốn hiểu code Rust thông thường tốt hơn nhiều so với một DSL tự chế.

Macro tốt nhất là macro **loại bỏ những thứ lặp lại mà generic không diễn đạt được**: số lượng đối số thay đổi (`vec!`, `println!`), sinh ra item từ một bảng mô tả (128 trường ISO 8583), kiểm tra lúc biên dịch (`sqlx::query!`), hoặc cài trait một cách máy móc (`derive`).

## Lỗi thường gặp

- **Macro biểu thức cần nhiều câu lệnh mà chỉ dùng một cặp ngoặc.** Viết `=> {{ let x = ...; x + 1 }}` với hai cặp ngoặc — cặp ngoài thuộc cú pháp macro, cặp trong tạo một khối biểu thức. Thiếu cặp trong, biến tạm có thể lọt ra ngoài.
- **Dùng `$x:expr` hai lần trong thân macro.** Biểu thức sẽ được tính hai lần, có thể gây tác dụng phụ hai lần. Gán vào một biến cục bộ trước: `let v = $x;`.
- **Dùng macro trước khi định nghĩa trong cùng file.** `macro_rules!` tuân theo thứ tự văn bản. Đặt định nghĩa macro lên đầu file, hoặc dùng `#[macro_export]`.
- **Derive macro báo lỗi khó hiểu.** Dùng `syn::Error::new_spanned(node, "thông báo")` để lỗi trỏ đúng vào phần code gây ra nó.

## Bài tập

1. Viết `macro_rules! hashset` tương tự `vec!`, tạo một `HashSet` từ danh sách phần tử.
2. Viết macro `enum_str!` sinh ra một enum kèm phương thức `fn ten(&self) -> &'static str` trả về tên của mỗi biến thể.
3. Mở rộng derive `MoTa` để sinh thêm `fn ten_truong() -> &'static [&'static str]` trả về danh sách tên các trường.
4. Dùng `cfg_select!` chọn đường dẫn thư mục cấu hình mặc định theo hệ điều hành.
5. Viết phiên bản thu nhỏ của `dinh_nghia_truong!` cho 5 trường ISO 8583, sinh ra một struct và một hàm `doc(du_lieu: &[u8]) -> Result<Self, Loi>`.

## Lời giải tham khảo

Phần đáng đọc nhất là bài 5: bản thu nhỏ của `dinh_nghia_truong!`. Một macro phụ, `doc_truong!`, biết cách đọc từng loại trường; macro chính chỉ việc lặp qua bảng.

{{bin:chapter-18/loi_giai_ch18}}

{{out:chapter-18/loi_giai_ch18}}

- **Bài 2.** `stringify!` biến tên biến thể thành chuỗi ngay lúc biên dịch. Thêm một biến thể mới thì `ten()` và `TAT_CA` tự cập nhật.
- **Bài 3.** Trong `quote!`, dùng phép lặp `#(...)*` với vector `truong` đã có sẵn: `pub fn ten_truong() -> &'static [&'static str] { &[#(#truong),*] }`.
- **Bài 5.** Thứ tự `let` trong `doc` chính là thứ tự các dòng của bảng. Vì mỗi lần đọc dùng `?`, dữ liệu bị cắt cụt cho ra lỗi có *tên trường*, không phải một panic vượt biên.

## Tóm tắt

- `macro_rules!` so khớp cây token và sinh code; nó *hygienic* và hữu ích cho số lượng đối số thay đổi và sinh item từ bảng mô tả.
- Macro thủ tục là chương trình Rust chạy lúc biên dịch, dùng `syn` và `quote`; chúng là nền tảng của `serde`, `tokio`, `clap`, `sqlx`.
- Macro chạy trước kiểm tra kiểu nên chỉ thấy cú pháp. Dùng `cargo expand` để gỡ lỗi.
- `cfg_select!` (1.95) giúp viết code đa nền tảng gọn gàng.
- Ưu tiên hàm và generic trước macro; chỉ dùng macro khi chúng thật sự loại bỏ được sự lặp lại.

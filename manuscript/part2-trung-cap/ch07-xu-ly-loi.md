---
chapter: 7
title: "Xử lý lỗi: Result, Option, panic và kiểu never"
part: 2
code: code/chapter-07
---

# Chương 7. Xử lý lỗi: Result, Option, panic và kiểu never

## Mục tiêu
- Phân biệt **lỗi có thể phục hồi** (`Result`) và **lỗi lập trình** (`panic!`).
- Dùng toán tử `?`, `map_err`, `ok_or`, chuyển đổi lỗi bằng `From`.
- Thiết kế kiểu lỗi riêng; biết khi nào dùng `Box<dyn Error>`, `thiserror`, `anyhow`.
- Hiểu kiểu never `!` — ổn định từ **Rust 1.100**.

## Câu chuyện
Trong Java, chữ ký `int parse(String s)` không cho biết hàm có thể ném exception gì (trừ checked exception, thứ mà phần lớn code né tránh). Trong Go, `v, err := parse(s)` buộc bạn nhìn thấy lỗi, nhưng quên kiểm tra `err` vẫn biên dịch được. Trong C, mã lỗi trả về `-1` hoặc `errno` dễ bị bỏ qua nhất.

Rust đặt lỗi vào **kiểu trả về**: `fn parse(s: &str) -> Result<u32, ParseIntError>`. Muốn lấy `u32` ra, bạn *phải* xử lý trường hợp `Err` — bằng `match`, bằng `?` (đẩy lên trên), hoặc bằng `unwrap()` (tuyên bố công khai "tôi chấp nhận panic ở đây"). Và `Result` có `#[must_use]`: bỏ qua nó là cảnh báo.

## Kiến thức

### 1. `Result` và toán tử `?`

{{bin:chapter-07/xu_ly_loi}}

{{out:chapter-07/xu_ly_loi}}

- `expr?` nghĩa là: nếu `Ok(v)` thì lấy `v`; nếu `Err(e)` thì `return Err(From::from(e))` ngay. Phần `From::from` là chìa khóa: lỗi được **tự chuyển đổi** sang kiểu lỗi của hàm hiện tại.
- `ok_or(...)` biến `Option` thành `Result`; `map_err` đổi kiểu lỗi và **thêm ngữ cảnh** (lỗi ở khóa nào).
- Trong closure `find_map`, `?` hoạt động trên `Option` — cùng cơ chế, khác kiểu.
- `LoiCauHinh` là enum: người gọi `match` được từng loại lỗi để xử lý khác nhau. Cài `Display` để in cho người, cài `std::error::Error` để hòa nhập hệ sinh thái.
- `main` trả `Result<(), Box<dyn Error>>`: lỗi bất kỳ được đóng hộp; nếu `main` trả `Err`, chương trình in lỗi và thoát với mã khác 0.

### 2. `panic!` dành cho bug

{{bin:chapter-07/panic_demo}}

{{out:chapter-07/panic_demo}}

`panic!` (và `assert!`, `unwrap`, `expect`, chỉ số vượt biên) dừng luồng hiện tại, chạy destructor trên đường "tháo" stack (unwinding), in thông báo và vị trí. Dùng khi **bất biến của chương trình bị vi phạm** — tức là có bug — không phải khi người dùng nhập sai.

Quy tắc thực dụng:
- Thư viện: hầu như luôn trả `Result`. Panic chỉ khi người gọi vi phạm hợp đồng đã ghi trong tài liệu (như `chia_deu` với `so_nguoi = 0`).
- Ứng dụng: `expect("lý do")` chấp nhận được ở chỗ thất bại nghĩa là cấu hình triển khai sai (ví dụ thiếu biến môi trường bắt buộc khi khởi động).
- Test và ví dụ: `unwrap` thoải mái.
- `v.get(i)` trả `Option`, `v[i]` panic khi vượt biên — chọn theo việc chỉ số có đến từ dữ liệu không tin cậy hay không.

`[profile.release] panic = "abort"` bỏ unwinding: binary nhỏ hơn, panic dừng cả tiến trình ngay. Hay dùng cho firmware và WebAssembly.

### 3. Kiểu never `!` (Rust 1.100)

{{bin:chapter-07/never_type}}

{{out:chapter-07/never_type}}

`!` là kiểu của biểu thức **không bao giờ trả về**: `panic!()`, `loop {}` không `break`, `std::process::exit`, `return`, `continue`. Vì không có giá trị nào thuộc kiểu `!`, nó *ép được về mọi kiểu* — đó là lý do nhánh `Err(_) => tu_choi(...)` hợp lệ trong một `match` trả `u32`.

Từ Rust 1.100, `!` được dùng như kiểu thường ở mọi chỗ:
- `Result<T, !>` nói "thao tác này không thể lỗi" — và `let Ok(tu) = tach_tu(...);` không cần `else`, vì trình biên dịch biết `Err(!)` không thể tồn tại.
- `std::convert::Infallible` giờ là **bí danh** của `!`. Code cũ dùng `Infallible` tiếp tục chạy.
- Lưu ý tương thích: với edition 2015/2018/2021, cơ chế "fallback" của kiểu never đổi từ `()` sang `!`; một số code hiếm gặp dựa vào hành vi cũ có thể cần sửa.

### 4. Thư viện lỗi phổ biến
- **`thiserror`** (cho thư viện): `#[derive(Error)]` sinh `Display`, `Error`, `From` từ khai báo enum — đỡ viết tay như ví dụ trên.
- **`anyhow`** (cho ứng dụng): `anyhow::Result<T>` chứa lỗi bất kỳ kèm chuỗi ngữ cảnh `.context("đọc file cấu hình")`, in đẹp cả chuỗi nguyên nhân.

Quy tắc: thư viện dùng enum lỗi cụ thể (người gọi cần phân biệt), ứng dụng dùng `anyhow` (người cuối chỉ cần đọc).

## Góc chuyên sâu: chi phí của Result
`Result<u32, LoiCauHinh>` là một enum bình thường, trả về qua thanh ghi/stack như mọi giá trị — không có bảng exception, không có stack unwinding cho đường lỗi. Đường lỗi và đường đúng tốn ngang nhau, dự đoán được. Ngược lại, C++ exception "miễn phí khi không ném" nhưng rất đắt khi ném, và làm khó phân tích luồng điều khiển. Đó là lý do nhiều codebase C++ lớn (Google, game engine, firmware) cấm exception — Rust không có vấn đề này.

Để `Result` không phình to, giữ kiểu lỗi nhỏ: nếu enum lỗi chứa dữ liệu lớn, đóng hộp nó (`Box<LoiChiTiet>`). Clippy có lint `result_large_err` nhắc việc này.

## Lỗi thường gặp
- `unwrap()` khắp nơi trong code production → dùng `?` và chỉ `expect` ở ranh giới có lý do rõ ràng.
- Dùng `?` trong hàm trả `()` → lỗi `E0277`. Đổi kiểu trả về thành `Result`.
- Nuốt lỗi bằng `let _ = ghi_file();` → mất dấu vết. Ít nhất hãy log.
- Mất ngữ cảnh: trả nguyên `io::Error` "No such file" mà không nói file nào → dùng `map_err`/`context`.

## Bài tập
1. Viết lại `LoiCauHinh` bằng crate `thiserror`; so sánh số dòng.
2. Viết hàm đọc file `cau_hinh.txt`, trả `anyhow::Result<CauHinh>` với `.context(...)` ở mỗi bước; cố tình làm hỏng file để xem chuỗi lỗi.
3. Viết `fn chuan_hoa(s: &str) -> Result<String, !>` và gọi nó mà không có nhánh `Err`.
4. Thêm `panic = "abort"` vào profile release, chạy `panic_demo` và so sánh output, mã thoát.

## Tóm tắt
- `Result` cho lỗi phục hồi được, `panic!` cho bug. Lỗi nằm trong kiểu, không thể vô tình bỏ qua.
- `?` đẩy lỗi lên và tự chuyển đổi qua `From`.
- Kiểu never `!` (1.100) diễn đạt "không bao giờ trả về" và "không thể lỗi"; `Infallible` là bí danh của nó.

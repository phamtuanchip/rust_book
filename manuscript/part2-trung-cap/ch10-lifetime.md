---
chapter: 10
title: "Lifetime"
part: 2
code: code/chapter-10
---

# Chương 10. Lifetime

## Mục tiêu
- Hiểu lifetime là gì — và *không* là gì.
- Đọc và viết chú thích lifetime trong hàm, struct, impl.
- Thuộc ba quy tắc lược bỏ (elision); biết ý nghĩa thật của `'static`.

## Câu chuyện
Lifetime là phần đáng sợ nhất trong mắt người mới học Rust, chủ yếu vì cú pháp `'a` lạ mắt. Thực ra ý tưởng rất đời thường: *nếu bạn đưa tôi một tấm ảnh chụp tờ giấy, tấm ảnh chỉ có giá trị khi tờ giấy còn đó*. Lifetime chỉ là cách nói cho trình biên dịch biết "tấm ảnh" (tham chiếu) được chụp từ "tờ giấy" nào, để nó kiểm tra tờ giấy không bị xé trước.

## Kiến thức

### 1. Vì sao cần chú thích
```rust
fn dai_hon(x: &str, y: &str) -> &str { if x.len() >= y.len() { x } else { y } }
```
Lỗi `E0106: missing lifetime specifier`. Kết quả trỏ vào `x` hay `y`? Trình biên dịch không đoán qua thân hàm — chữ ký hàm phải tự đủ thông tin, để người gọi kiểm tra được mà không cần đọc thân hàm. Ta viết:
```rust
fn dai_hon<'a>(x: &'a str, y: &'a str) -> &'a str
```
Đọc là: "tồn tại một khoảng `'a` mà cả `x` và `y` đều sống ít nhất bằng nó; kết quả cũng sống trong `'a`". Thực tế `'a` sẽ là **phần giao** của hai khoảng sống.

**Lifetime không kéo dài thời gian sống của dữ liệu.** Nó chỉ mô tả quan hệ để trình biên dịch kiểm tra.

### 2. Ví dụ

{{bin:chapter-10/lifetimes}}

{{out:chapter-10/lifetimes}}

- Trong khối `{}`, `kq` dùng khi `b` còn sống → OK. Dùng `kq` sau khối → `E0597: b does not live long enough`.
- `struct TuKhoa<'a> { tu: &'a str, ... }` — struct giữ tham chiếu phải khai báo lifetime: một `TuKhoa` không được sống lâu hơn chuỗi gốc.
- `impl<'a> Iterator for BoTach<'a> { type Item = TuKhoa<'a>; }` — mỗi từ trả về là một **lát cắt của chuỗi gốc**, không phải bản sao. Duyệt văn bản 1 GB không cấp phát thêm chuỗi nào. Đây là kỹ thuật *zero-copy parsing* mà các parser nhanh như `serde_json` (khi mượn chuỗi), `nom`, `winnow` sử dụng.
- `chu_dau("Ân")` trả `"Â"`: cắt đúng ranh giới ký tự bằng `len_utf8`.

### 3. Quy tắc lược bỏ (elision)
Phần lớn hàm không cần viết lifetime nhờ ba quy tắc:
1. Mỗi tham số tham chiếu nhận một lifetime riêng.
2. Nếu có **đúng một** lifetime đầu vào, nó được gán cho mọi tham chiếu đầu ra (`fn chu_dau(s: &str) -> &str`).
3. Nếu là phương thức có `&self`/`&mut self`, lifetime của `self` gán cho đầu ra.

Chỉ khi ba quy tắc không đủ (như `dai_hon` có hai đầu vào) mới phải viết.

### 4. `'static`
- `&'static str`: tham chiếu hợp lệ suốt chương trình — chuỗi literal, dữ liệu `static`, hoặc dữ liệu bị `Box::leak` có chủ ý.
- Bound `T: 'static` (ví dụ `thread::spawn` đòi) **không** có nghĩa "T sống mãi", mà là "T không chứa tham chiếu nào ngắn hơn `'static`" — `String`, `Vec<u8>`, `i32` đều thỏa vì chúng *sở hữu* dữ liệu. Đây là điểm hiểu nhầm phổ biến nhất về lifetime.

## Góc chuyên sâu: borrow checker suy luận thế nào
Trình biên dịch xây đồ thị luồng điều khiển (MIR) của hàm, gán cho mỗi tham chiếu một *vùng* (tập điểm trong chương trình nơi nó còn được dùng), rồi giải hệ ràng buộc "vùng A phải chứa vùng B". Vi phạm → lỗi kèm ba vị trí: nơi mượn, nơi xung đột, nơi dùng sau. Thế hệ borrow checker tiếp theo — **Polonius** — đã được bật thử nghiệm ở bản nightly (blog Rust, 8/2026); nó chấp nhận thêm một số mẫu code đúng mà checker hiện tại từ chối (ví dụ trả về tham chiếu có điều kiện từ `HashMap::get_mut` rồi chèn khi không có).

## Lỗi thường gặp
- Thêm `'a` lung tung cho đến khi hết lỗi → thường dẫn tới chữ ký quá chặt. Bắt đầu không có lifetime, chỉ thêm khi trình biên dịch yêu cầu.
- Struct giữ `&str` khi thực ra nên sở hữu `String` (ví dụ cấu hình đọc từ file rồi trả đi xa). Quy tắc: struct sống lâu → sở hữu; struct tạm thời trong lúc phân tích → mượn.
- Nghĩ `T: 'static` nghĩa là phải leak bộ nhớ.
- Cố trả về tham chiếu tới biến cục bộ — không lifetime nào cứu được; trả giá trị sở hữu.

## Bài tập
1. Viết `fn dong_dai_nhat<'a>(van_ban: &'a str) -> &'a str` trả dòng dài nhất.
2. Thêm phương thức `fn dau_tien(&self) -> Option<&str>` cho một struct `CauHinh<'a> { dong: Vec<&'a str> }`; giải thích vì sao không cần viết lifetime trong chữ ký phương thức.
3. Sửa `BoTach` để trả cả số thứ tự từ. Đo bộ nhớ khi tách một chuỗi 100 MB (gợi ý: không đổi).
4. Giải thích vì sao `thread::spawn(|| println!("{}", s))` với `s: &String` lỗi còn với `s: String` + `move` thì không.

## Tóm tắt
- Lifetime mô tả quan hệ "tham chiếu này lấy từ dữ liệu kia", để kiểm tra không có tham chiếu treo.
- Phần lớn được suy luận nhờ elision; chỉ viết khi có nhiều đầu vào tham chiếu hoặc struct giữ tham chiếu.
- `'static` bound nghĩa là "không mượn gì ngắn hạn", không phải "sống mãi".

---
chapter: 3
title: "Biến, kiểu dữ liệu, hàm và luồng điều khiển"
part: 1
code: code/chapter-03
---

# Chương 3. Biến, kiểu dữ liệu, hàm và luồng điều khiển

## Mục tiêu
- Khai báo biến bất biến/khả biến, hiểu shadowing.
- Nắm các kiểu vô hướng (số nguyên, số thực, bool, char) và kiểu ghép (tuple, mảng).
- Xử lý tràn số đúng cách; ép kiểu an toàn.
- Viết hàm, dùng `if`/`loop`/`while`/`for`/`match` như **biểu thức**.

## Câu chuyện
Năm 1996, tên lửa Ariane 5 tự hủy 37 giây sau khi phóng. Nguyên nhân được báo cáo là một phép chuyển số thực 64-bit sang số nguyên 16-bit bị tràn trong phần mềm dẫn đường. Rust không thể ngăn mọi lỗi như vậy, nhưng nó buộc bạn **nói rõ ý định**: chuyển đổi có thể mất dữ liệu phải viết `as` (cắt bit) hoặc `try_from` (trả lỗi), cộng có thể tràn thì chọn `checked_`, `wrapping_`, `saturating_` — không có chuyển đổi ngầm.

## Kiến thức

### 1. Biến
- `let x = 5;` — bất biến. Gán lại là lỗi biên dịch.
- `let mut x = 5;` — khả biến.
- `const MAX: u32 = 100;` — hằng lúc biên dịch, phải ghi kiểu, có thể dùng ở mọi scope.
- `static NAME: &str = "...";` — một địa chỉ cố định suốt chương trình.
- **Shadowing**: `let x = x * 2;` tạo *biến mới* cùng tên, có thể đổi kiểu. Hay dùng khi biến đổi dữ liệu theo bước: `let input = input.trim(); let input: u32 = input.parse()?;`.

### 2. Kiểu vô hướng
| Loại | Kiểu |
|---|---|
| Nguyên có dấu | `i8 i16 i32 i64 i128 isize` |
| Nguyên không dấu | `u8 u16 u32 u64 u128 usize` |
| Số thực | `f32 f64` (IEEE 754) |
| Logic | `bool` |
| Ký tự | `char` — 4 byte, một Unicode scalar value (không phải một byte!) |

`isize`/`usize` có kích thước bằng con trỏ (8 byte trên máy 64-bit) và là kiểu dùng cho chỉ số, độ dài. Mặc định số nguyên là `i32`, số thực là `f64`. Có thể viết `1_000_000`, `0xff`, `0b1010`, `0o777`, `b'A'` (byte).

### 3. Ví dụ: biến, kiểu, tràn số, ép kiểu

{{bin:chapter-03/bien_va_kieu}}

{{out:chapter-03/bien_va_kieu}}

Điểm cần nhớ:
- `checked_add` trả `Option` (`None` khi tràn), `wrapping_add` quay vòng, `saturating_add` kẹp ở giá trị biên, `overflowing_add` trả cả kết quả lẫn cờ tràn. Hãy chọn theo **ý nghĩa nghiệp vụ**: số tiền → `checked`, bộ đếm vòng → `wrapping`, âm lượng → `saturating`.
- `300 as u8` = 44 — cắt 8 bit thấp, không báo lỗi. `u8::try_from(300)` trả `Err`. Khi dữ liệu đến từ bên ngoài, dùng `try_from`.
- `bit_width` và `isolate_highest_one` mới có từ **Rust 1.97**: số bit cần để biểu diễn giá trị, và giữ lại riêng bit cao nhất — tiện cho bộ cấp phát, cấu trúc cây, nén dữ liệu.

### 4. Hàm
```rust
fn cong(a: i32, b: i32) -> i32 {
    a + b // biểu thức cuối không có `;` là giá trị trả về
}
```
- Kiểu tham số **bắt buộc** ghi; kiểu trả về ghi sau `->`. Không ghi nghĩa là trả `()` (unit — "không có gì").
- Rust phân biệt **câu lệnh** (statement, kết thúc bằng `;`, không có giá trị) và **biểu thức** (expression, có giá trị). Thêm `;` vào dòng cuối biến biểu thức thành câu lệnh → hàm trả `()` → lỗi kiểu. Đây là lỗi người mới gặp nhiều nhất.

### 5. Luồng điều khiển là biểu thức

{{bin:chapter-03/dieu_khien}}

{{out:chapter-03/dieu_khien}}

- `if` trả giá trị nên không cần toán tử ba ngôi `?:`. Hai nhánh phải cùng kiểu.
- `loop` có thể `break gia_tri`. `while` và `for` luôn trả `()`.
- **Nhãn vòng lặp** `'ngoai:` cho phép `break 'ngoai` thoát vòng ngoài — gọn hơn cờ boolean.
- `for x in 0..n` duyệt iterator; Rust không có vòng `for(i=0;i<n;i++)` kiểu C, nên không có lỗi lệch một (off-by-one) ở điều kiện dừng.
- `match` phải **phủ hết** mọi trường hợp. Pattern có thể là khoảng (`1..=9`), hằng, hay `_`. Thiếu trường hợp là lỗi biên dịch — đây là tính năng quan trọng bậc nhất, ta sẽ gặp lại ở chương 6.
- `(a, b) = (b, a + b)` — gán destructuring, không cần biến tạm.

## Góc chuyên sâu: vì sao debug panic còn release thì quay vòng?
Kiểm tra tràn số trên mỗi phép cộng tốn một lệnh so sánh + nhánh. Rust chọn: bản debug kiểm tra để bạn phát hiện lỗi khi test; bản release bỏ kiểm tra để có tốc độ như C, *nhưng kết quả vẫn được định nghĩa* (quay vòng hai bù), không phải UB như tràn số có dấu trong C. Muốn release cũng kiểm tra, thêm vào `Cargo.toml`:
```toml
[profile.release]
overflow-checks = true
```
Nhiều dự án tài chính và bảo mật bật tùy chọn này.

## Lỗi thường gặp
- Thêm `;` sau biểu thức cuối của hàm → `expected i32, found ()`.
- So sánh `i32` với `u32` → lỗi kiểu; Rust không tự ép. Dùng `as` hoặc `try_from` có chủ đích.
- Dùng `f64` làm khóa HashMap, so sánh bằng `==` → số thực không có thứ tự toàn phần (`NaN`). Dùng `total_cmp` (chương 13 có ví dụ).
- Nghĩ `char` là 1 byte: `'Ạ'` chiếm 4 byte dưới dạng `char`, 3 byte trong UTF-8.

## Bài tập
1. Viết `fn giai_thua(n: u32) -> Option<u64>` dùng `checked_mul`; tìm `n` lớn nhất không tràn.
2. Viết hàm chuyển nhiệt độ C ↔ F; dùng `match` để chọn chiều chuyển từ một `char` ('C' hoặc 'F').
3. Viết FizzBuzz chỉ bằng `match` trên tuple `(n % 3, n % 5)`.
4. Dùng `loop` + `break` có giá trị để tìm số Fibonacci đầu tiên lớn hơn 1 tỷ.

## Tóm tắt
- Biến bất biến mặc định; `mut` khi cần; shadowing để biến đổi theo bước.
- Không có chuyển đổi kiểu ngầm; tràn số có bốn chiến lược rõ ràng.
- `if`, `match`, `loop` là biểu thức; `match` bắt buộc phủ hết trường hợp.

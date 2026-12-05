---
chapter: 6
title: "Struct, enum và pattern matching"
part: 1
code: code/chapter-06
---

# Chương 6. Struct, enum và pattern matching

## Mục tiêu
- Định nghĩa `struct`, viết phương thức trong `impl`.
- Dùng `enum` mang dữ liệu để mô hình hóa trạng thái — "làm cho trạng thái sai không thể biểu diễn được".
- Thành thạo pattern matching hiện đại: destructuring, guard, `@`, slice pattern, `let-else`, **let chains** (1.88) và **if-let guard** (1.95).

## Câu chuyện
Một đối tượng kết nối trong Java thường có dạng: `boolean connected; String address; int retries; Long sessionId;`. Có bao nhiêu tổ hợp vô nghĩa? `connected = true` mà `address = null`; `sessionId` khác null khi chưa kết nối... Mỗi tổ hợp vô nghĩa là một chỗ phải `if` kiểm tra, và một bug khi quên kiểm tra.

Với `enum` mang dữ liệu, mỗi trạng thái chỉ mang **đúng** những trường thuộc về nó. Tổ hợp vô nghĩa không thể tạo ra.

## Kiến thức

### 1. Struct và impl
```rust
struct Diem { x: f64, y: f64 }          // struct có tên trường
struct Mau(u8, u8, u8);                 // tuple struct
struct DonViRong;                       // unit struct (không có dữ liệu)
```
Phương thức nằm trong `impl`. Tham số đầu cho biết cách phương thức dùng đối tượng:
- `&self` — đọc; `&mut self` — sửa; `self` — tiêu thụ (move vào).
- Không có `self` là *hàm liên kết* (associated function), gọi bằng `Diem::goc()` — Rust không có constructor, quy ước dùng `new`/tên mô tả.

`#[derive(Debug, Clone, PartialEq)]` yêu cầu trình biên dịch sinh sẵn cài đặt các trait in debug, sao chép, so sánh.

### 2. Enum mang dữ liệu

{{bin:chapter-06/struct_enum}}

{{out:chapter-06/struct_enum}}

- `Hinh` có ba biến thể với dữ liệu khác nhau. `match` trên `self` vừa phân nhánh vừa **lấy dữ liệu ra** (destructuring). `..` bỏ qua các trường còn lại.
- `TrangThai` mô hình hóa vòng đời kết nối. `DangKetNoi` có `lan_thu`; `DaKetNoi` có `phien`; `Ngat` không có gì. Không thể "đã kết nối mà không có phiên".
- Dòng `kn = match kn { ... }` **tiêu thụ** trạng thái cũ và trả trạng thái mới — mẫu *state machine bằng giá trị*. `da @ TrangThai::DaKetNoi { .. } => da` dùng `@` để vừa khớp pattern vừa giữ toàn bộ giá trị.

`Option<T>` (`Some(T)` / `None`) và `Result<T, E>` (`Ok(T)` / `Err(E)`) chỉ là hai enum bình thường trong thư viện chuẩn. Rust **không có null**: "có thể không có" phải ghi trong kiểu, và trình biên dịch buộc bạn xử lý `None`.

### 3. Pattern matching hiện đại

{{bin:chapter-06/pattern_matching}}

{{out:chapter-06/pattern_matching}}

- **`let-else`**: `let PATTERN = expr else { thoát };` — khớp thì các biến dùng tiếp ở ngoài, không khớp thì nhánh `else` *bắt buộc* thoát (`return`, `break`, `continue`, `panic!`). Giúp tránh code lồng nhau sâu.
- **Let chains** (**Rust 1.88**, cần edition 2024): nối nhiều `let` và điều kiện bằng `&&` trong một `if`/`while`. Trước đây phải lồng 4 tầng `if let`.
- **If-let guard** (**Rust 1.95**): trong nhánh `match`, guard có thể là `if let ...`, và biến bắt được (`n`) dùng được trong thân nhánh. Nếu parse thất bại, `match` thử tiếp nhánh sau.
- **Slice pattern**: `[]`, `[x]`, `[dau, .., cuoi]`, `[dau, giua @ .., cuoi]` — phân tích cấu trúc mảng không cần chỉ số, không thể đọc quá biên.
- **Guard** `if dau == cuoi` thêm điều kiện cho nhánh; `n @ 0..=12` vừa kiểm tra khoảng vừa đặt tên.

### 4. Tính phủ hết (exhaustiveness)
Thêm biến thể `Hinh::Elip` mà quên sửa `dien_tich` → **lỗi biên dịch** `E0004: non-exhaustive patterns` ở *mọi* chỗ `match` trên `Hinh`. Đây là lý do refactor code Rust dễ chịu: trình biên dịch liệt kê mọi nơi cần sửa. Vì vậy hạn chế dùng `_ =>` cho enum của chính mình — nó tắt cơ chế bảo vệ này.

## Góc chuyên sâu: enum nằm trong bộ nhớ thế nào
Một enum là *tagged union*: một trường "tag" cho biết biến thể nào + vùng nhớ đủ lớn cho biến thể lớn nhất. Rust tối ưu **niche**: `Option<&T>`, `Option<Box<T>>`, `Option<NonZeroU32>` có cùng kích thước với `&T`, `Box<T>`, `u32`, vì giá trị 0 không hợp lệ cho các kiểu đó nên dùng 0 để biểu diễn `None`. Kết quả: `Option<&T>` an toàn nhưng tốn y như con trỏ nullable của C.
```rust
assert_eq!(size_of::<Option<&u8>>(), size_of::<&u8>());       // 8
assert_eq!(size_of::<Option<Box<u8>>>(), size_of::<Box<u8>>()); // 8
```

## Lỗi thường gặp
- Dùng `_ =>` trong `match` enum của mình → mất cảnh báo khi thêm biến thể.
- `match` trên `String` với literal: phải `match s.as_str() { "a" => ... }`.
- Quên rằng `match x { y => ... }` với `y` là tên biến sẽ **bắt mọi giá trị** (tạo biến mới), không so sánh với biến `y` bên ngoài. So sánh với hằng thì dùng `const` hoặc guard `v if v == y`.
- Let chains báo lỗi trên edition 2021 → nâng `edition = "2024"`.

## Bài tập
1. Mô hình hóa đèn giao thông bằng enum có `fn tiep_theo(self) -> Self` và `fn thoi_gian(&self) -> u32`.
2. Viết enum `LenhCli { Them { ten: String }, Xoa(u32), LietKe, Thoat }` và hàm phân tích từ `&str` bằng `let-else` + `match` trên slice của các từ.
3. Dùng let chains viết hàm đọc cấu hình `"host=...;port=..."` trả `Option<(String, u16)>`.
4. Kiểm tra bằng `size_of` kích thước `Option<u32>` và `Option<std::num::NonZeroU32>`, giải thích kết quả.

## Tóm tắt
- `struct` gom dữ liệu, `impl` gắn hành vi; `enum` mang dữ liệu mô hình hóa trạng thái chính xác.
- Không có null: `Option`; không có exception: `Result` (chương 7).
- `match` phải phủ hết; `let-else`, let chains, if-let guard giúp code phẳng và rõ.

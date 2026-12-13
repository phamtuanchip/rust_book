---
chapter: 6
title: "Struct, enum và pattern matching"
part: 1
code: code/chapter-06
summary: "Thiết kế kiểu dữ liệu sao cho trạng thái sai không thể viết ra được, rồi để trình biên dịch liệt kê mọi chỗ bạn quên xử lý."
---

# Chương 6. Struct, enum và pattern matching

## Mục tiêu

Sau hai chương về ownership và borrowing — những chương nói về *bộ nhớ* — chương này nói về *ý nghĩa*: làm sao để cấu trúc dữ liệu của bạn phản ánh đúng nghiệp vụ, đến mức những trạng thái vô lý không thể nào tạo ra được. Nhiều lập trình viên chuyển sang Rust vì an toàn bộ nhớ, rồi ở lại vì chương này. Đọc xong, bạn sẽ:

- định nghĩa `struct` và viết phương thức trong khối `impl`;
- dùng `enum` mang dữ liệu để mô hình hóa trạng thái, theo nguyên tắc *"làm cho trạng thái sai không thể biểu diễn được"*;
- hiểu vì sao Rust không có `null`, và `Option` thay thế nó như thế nào;
- thành thạo pattern matching hiện đại: destructuring, guard, `@`, slice pattern, `let-else`, **let chains** (Rust 1.88) và **if-let guard** (Rust 1.95).

## Câu chuyện: giao dịch vừa hoàn tiền vừa chưa thanh toán

Trong hệ thống thanh toán cũ của công ty, một giao dịch được biểu diễn bằng một class Java có dạng như thế này:

```java
class GiaoDich {
    String trangThai;          // "KHOI_TAO", "DA_UY_QUYEN", "DA_QUYET_TOAN", "HOAN_TIEN", "THAT_BAI"
    Long maUyQuyen;            // chỉ có khi đã ủy quyền
    LocalDateTime thoiGianQuyetToan;  // chỉ có khi đã quyết toán
    Long soTienHoan;           // chỉ có khi hoàn tiền
    String lyDoThatBai;        // chỉ có khi thất bại
}
```

Hãy đếm xem có bao nhiêu tổ hợp vô nghĩa. Trạng thái `"HOAN_TIEN"` mà `soTienHoan` là `null`. Trạng thái `"KHOI_TAO"` mà đã có `thoiGianQuyetToan`. Trạng thái `"THAT_BAI"` mà `lyDoThatBai` rỗng. Trạng thái viết sai chính tả thành `"DA_QUYET_TOAM"`. Mỗi tổ hợp vô nghĩa là một chỗ trong code phải có `if` để kiểm tra, và một lỗi tiềm tàng ở mỗi chỗ quên kiểm tra.

{{fig:ch06-trang-thai}}

Minh đã thấy một sự cố thật từ chính class này: một luồng xử lý hoàn tiền đặt `trangThai = "HOAN_TIEN"` rồi mới tính `soTienHoan`. Ở giữa hai dòng đó, một exception xảy ra. Cơ sở dữ liệu lưu lại một giao dịch "đã hoàn tiền" với số tiền hoàn là `null`. Báo cáo cuối tháng ném `NullPointerException`, và kế toán mất hai ngày đối soát bằng tay.

— Vấn đề không phải là người viết quên kiểm tra, — chị Lan nói khi xem lại sự cố. — Vấn đề là kiểu dữ liệu *cho phép* trạng thái đó tồn tại. Nếu kiểu dữ liệu không cho phép, thì không có gì để quên.

Đó chính là nguyên tắc mà cộng đồng lập trình hàm gọi là *"make illegal states unrepresentable"* — làm cho trạng thái sai không thể biểu diễn được. Và `enum` của Rust là công cụ để thực hiện nó.

## Kiến thức

### 1. Struct và impl

`struct` gom nhiều giá trị liên quan thành một kiểu có tên. Rust có ba dạng:

```rust
struct Diem { x: f64, y: f64 }          // struct có tên trường
struct Mau(u8, u8, u8);                 // tuple struct: trường không tên
struct DonViRong;                       // unit struct: không có dữ liệu
```

Dạng đầu tiên là phổ biến nhất. Tuple struct hữu ích khi bạn muốn tạo một kiểu mới bọc quanh một kiểu có sẵn — ví dụ `struct MaGiaoDich(u64);` để trình biên dịch không cho bạn nhầm mã giao dịch với số tiền, dù cả hai đều là `u64`. Kỹ thuật này gọi là *newtype*, và bạn sẽ gặp lại nhiều lần.

Phương thức được định nghĩa trong khối `impl`. Tham số đầu tiên của phương thức cho biết nó dùng đối tượng như thế nào — và đây là chỗ ownership của chương 4 và borrowing của chương 5 xuất hiện trở lại:

- `&self` — mượn để đọc. Phương thức không sửa đối tượng.
- `&mut self` — mượn độc quyền để sửa.
- `self` — lấy quyền sở hữu. Sau khi gọi, đối tượng không dùng được nữa. Hữu ích cho các phép biến đổi "tiêu thụ cái cũ, trả về cái mới".

Một hàm trong `impl` mà không có `self` được gọi là *hàm liên kết* (*associated function*), và được gọi qua tên kiểu: `Diem::goc()`. Rust không có constructor như Java hay C++; quy ước là viết một hàm liên kết tên `new` hoặc một tên mô tả như `goc`, `tu_chuoi`, `voi_dung_luong`.

Dòng `#[derive(Debug, Clone, PartialEq)]` phía trên struct yêu cầu trình biên dịch tự sinh mã cho ba khả năng: in ra để gỡ lỗi bằng `{:?}`, sao chép sâu bằng `.clone()`, và so sánh bằng `==`. Trong Java bạn phải tự viết `toString`, `equals`, `hashCode` (hoặc nhờ IDE sinh ra và rồi quên cập nhật khi thêm trường). Trong Rust, `derive` sinh ra chúng một cách chính xác và luôn đồng bộ với định nghĩa struct.

### 2. Enum mang dữ liệu

Trong C, Java hay Go, `enum` chỉ là một tập hằng số có tên. Trong Rust, mỗi biến thể của `enum` có thể **mang dữ liệu riêng**, với kiểu và số lượng khác nhau. Đây là khái niệm mà lý thuyết ngôn ngữ gọi là *kiểu tổng* (*sum type*), và nó có mặt trong Haskell, OCaml, F#, Swift, Kotlin (dưới dạng `sealed class`) — nhưng chưa bao giờ phổ biến trong ngôn ngữ hệ thống trước Rust.

{{bin:chapter-06/struct_enum}}

{{out:chapter-06/struct_enum}}

**Hình học.** `Hinh` có ba biến thể: hình tròn mang tâm và bán kính, hình chữ nhật mang góc, chiều rộng và chiều cao, tam giác mang ba đỉnh. Không có trường nào thừa. Không thể tạo một "hình tròn có chiều rộng". Phương thức `dien_tich` dùng `match` để vừa phân nhánh theo biến thể vừa **lấy dữ liệu ra** (*destructuring*) trong cùng một bước. Dấu `..` nghĩa là "bỏ qua các trường còn lại".

**Máy trạng thái kết nối.** `TrangThai` mô hình hóa vòng đời một kết nối mạng. `Ngat` không mang gì. `DangKetNoi` mang địa chỉ và số lần thử. `DaKetNoi` mang địa chỉ và mã phiên. Bạn không thể tạo một trạng thái "đã kết nối mà không có phiên" — kiểu dữ liệu không cho phép.

Hãy nhìn kỹ dòng `kn = match kn { ... }`. `match` này **tiêu thụ** trạng thái cũ (lấy quyền sở hữu) và trả về trạng thái mới. Trong nhánh thứ hai, `dia_chi` được *move* từ trạng thái cũ sang trạng thái mới — không sao chép chuỗi. Đây là mẫu *máy trạng thái bằng giá trị*: mỗi bước chuyển trạng thái là một hàm từ trạng thái cũ sang trạng thái mới, và trạng thái cũ không còn tồn tại để bị dùng nhầm.

Cú pháp `da @ TrangThai::DaKetNoi { .. } => da` dùng toán tử `@` để vừa kiểm tra giá trị có khớp pattern hay không, vừa giữ lại *toàn bộ* giá trị trong biến `da`.

Áp dụng vào giao dịch thanh toán của công ty, bản Rust trông như sau:

```rust
enum GiaoDich {
    KhoiTao { so_tien: u64 },
    DaUyQuyen { so_tien: u64, ma_uy_quyen: u64 },
    DaQuyetToan { so_tien: u64, ma_uy_quyen: u64, thoi_gian: DateTime },
    HoanTien { so_tien_goc: u64, so_tien_hoan: u64 },
    ThatBai { ly_do: String },
}
```

Một giao dịch "hoàn tiền mà không có số tiền hoàn" đơn giản là không thể viết ra. Và lỗi chính tả `"DA_QUYET_TOAM"` trở thành lỗi biên dịch.

Trạng thái nằm trong kiểu, còn *luật chuyển trạng thái* nằm trong chữ ký các phương thức:

{{fig:ch06-may-trang-thai}}

**`Option` và sự vắng mặt của `null`.** Rust không có `null`. Khi một giá trị có thể không tồn tại, bạn dùng `Option<T>`, một enum bình thường trong thư viện chuẩn:

```rust
enum Option<T> {
    Some(T),
    None,
}
```

Tương tự, `Result<T, E>` với hai biến thể `Ok(T)` và `Err(E)` là cách Rust biểu diễn một phép tính có thể thất bại (chương 7). Không có gì đặc biệt ở hai kiểu này — chúng chỉ là enum, được định nghĩa bằng chính những công cụ bạn vừa học.

Điều quan trọng là: một `Option<String>` **không phải** là một `String`. Bạn không thể gọi `.len()` trên nó. Bạn phải xử lý trường hợp `None` trước — bằng `match`, `if let`, hoặc các phương thức như `unwrap_or`. Trình biên dịch không cho phép bạn quên. Đó là cách Rust tránh được "sai lầm tỉ đô" mà Tony Hoare thú nhận: khả năng vắng mặt được ghi ngay trong kiểu, không phải là một bất ngờ lúc chạy.

Trong code hằng ngày, bạn hiếm khi viết `match` đầy đủ cho `Option`. Vài phương thức sau lo được phần lớn trường hợp:

| Bạn muốn | Viết |
|---|---|
| giá trị mặc định khi vắng | `x.unwrap_or(0)`, `x.unwrap_or_default()` |
| biến đổi nếu có | `x.map(\|v\| v * 2)` |
| bước tiếp theo cũng có thể vắng | `x.and_then(tim_tiep)` |
| vắng thì coi là lỗi | `x.ok_or("thieu ma giao dich")?` |
| lấy ra và để lại `None` | `x.take()` |

:::can-than `unwrap()` là một lời khẳng định
`x.unwrap()` nói rằng "tôi chắc chắn ở đây có giá trị, nếu không thì cứ panic". Trong ví dụ và test, như vậy là ổn. Trong code chạy thật, hãy dùng `x.expect("lý do vì sao chắc chắn có")`: nếu bạn không viết nổi lý do, có lẽ bạn chưa chắc.
:::

### 3. Pattern matching hiện đại

Pattern matching trong Rust đã phát triển rất nhiều qua các phiên bản. Ví dụ sau tập hợp những kỹ thuật bạn sẽ dùng hằng ngày:

{{bin:chapter-06/pattern_matching}}

{{out:chapter-06/pattern_matching}}

**`let-else`.** Hàm `phan_tich_cong` bắt đầu bằng:

```rust
let Some((_, cong)) = s.split_once(':') else {
    return Err(format!("thieu ':' trong '{s}'"));
};
```

Cú pháp `let PATTERN = biểu_thức else { ... };` có nghĩa: nếu giá trị khớp pattern, các biến trong pattern (ở đây là `cong`) dùng được ở phần còn lại của hàm; nếu không khớp, nhánh `else` chạy và **bắt buộc** phải thoát — bằng `return`, `break`, `continue` hoặc `panic!`. Trình biên dịch kiểm tra điều này. Kết quả là code xử lý lỗi nằm ngay đầu hàm, và phần logic chính không bị lồng sâu trong các khối `if`. Lập trình viên Go sẽ thấy quen thuộc: đây là phong cách "kiểm tra lỗi sớm và thoát" (*early return*), nhưng có sự đảm bảo của trình biên dịch.

**Let chains** — từ **Rust 1.88**, cần edition 2024. Bạn có thể nối nhiều `let` và điều kiện boolean bằng `&&` trong cùng một `if`:

```rust
if let Some(cau_hinh) = doc_file()
    && let Ok(cong) = cau_hinh.port.parse::<u16>()
    && cong > 1024
{
    // dùng được cả cau_hinh và cong ở đây
}
```

Trước 1.88, đoạn code trên phải viết thành ba tầng `if let` lồng nhau. Tính năng này đã được cộng đồng chờ đợi suốt nhiều năm, và việc nó cần edition 2024 là một ví dụ điển hình cho cách edition cho phép thay đổi ngôn ngữ mà không phá code cũ.

**If-let guard** — từ **Rust 1.95**. Trong một nhánh `match`, điều kiện guard giờ có thể là `if let`:

```rust
match dau_vao {
    Some(s) if let Ok(n) = s.parse::<u16>() => println!("cổng {n}"),
    Some(s) => println!("chuỗi '{s}'"),
    None => println!("không có"),
}
```

Biến `n` bắt được trong guard dùng được trong thân nhánh. Nếu `parse` thất bại, `match` thử tiếp nhánh sau — tự nhiên như guard `if` thông thường.

**Slice pattern.** Hàm `mo_ta` phân tích cấu trúc của một slice mà không cần một chỉ số nào: `[]` khớp slice rỗng, `[x]` khớp slice một phần tử, `[dau, .., cuoi]` lấy phần tử đầu và cuối, `[dau, giua @ .., cuoi]` lấy thêm cả phần giữa thành một slice. Không thể đọc quá biên, vì pattern chỉ khớp khi slice đủ dài.

**Guard và `@` với khoảng.** `n @ 0..=12 if n < 6` vừa kiểm tra giá trị nằm trong khoảng 0–12, vừa đặt tên cho nó là `n`, vừa thêm điều kiện phụ. Các nhánh được thử từ trên xuống; nhánh đầu tiên khớp sẽ được chọn.

### 4. Tính phủ hết: lý do refactor Rust dễ chịu

Giả sử bạn thêm biến thể `Hinh::Elip { tam: Diem, a: f64, b: f64 }` vào enum `Hinh`, nhưng quên sửa phương thức `dien_tich`. Trình biên dịch báo:

```text
error[E0004]: non-exhaustive patterns: `&Hinh::Elip { .. }` not covered
```

— và báo ở **mọi** chỗ có `match` trên `Hinh` trong toàn bộ dự án. Trong một codebase lớn, đây là món quà vô giá: bạn thêm một trạng thái giao dịch mới, và trình biên dịch đưa cho bạn danh sách chính xác mọi chỗ cần cập nhật. Không cần grep, không cần hy vọng bộ test bao phủ đủ.

Đây cũng là lý do bạn nên **hạn chế dùng `_ =>`** trong `match` trên enum do chính bạn định nghĩa. Nhánh `_` khớp mọi thứ, kể cả những biến thể sẽ được thêm vào trong tương lai, và nó tắt mất cơ chế bảo vệ này.

Khi Vy giao cho AI agent nhiệm vụ "thêm trạng thái `DangTranhChap` cho giao dịch", agent thêm biến thể vào enum, chạy `cargo check`, và nhận về danh sách mười một vị trí cần xử lý. Nó sửa từng chỗ một cho đến khi trình biên dịch im lặng. Không có chỗ nào bị bỏ sót — không phải vì agent thông minh, mà vì trình biên dịch không cho phép bỏ sót.

## Góc chuyên sâu: enum nằm trong bộ nhớ thế nào

Một enum trong Rust được lưu như một *tagged union*: một trường "nhãn" (*tag*) nhỏ cho biết đang là biến thể nào, cộng với một vùng nhớ đủ lớn để chứa biến thể lớn nhất. Chi phí bộ nhớ thường chỉ là vài byte cho nhãn.

Điều thú vị là Rust còn tối ưu được cả nhãn đó, bằng kỹ thuật gọi là *niche optimization*. Một tham chiếu `&T` không bao giờ có giá trị 0 (vì tham chiếu luôn hợp lệ). Vậy thì `Option<&T>` có thể dùng chính giá trị 0 để biểu diễn `None`, và không cần nhãn riêng:

```rust
assert_eq!(size_of::<Option<&u8>>(), size_of::<&u8>());       // 8
assert_eq!(size_of::<Option<Box<u8>>>(), size_of::<Box<u8>>()); // 8
```

Kết quả: `Option<&T>` có chi phí bộ nhớ và tốc độ y hệt một con trỏ có thể null trong C — nhưng trình biên dịch buộc bạn kiểm tra `None` trước khi dùng. An toàn mà không mất phí. Tối ưu tương tự áp dụng cho `Option<Box<T>>`, `Option<NonZeroU32>`, và nhiều kiểu khác có giá trị "không hợp lệ" để tận dụng.

{{fig:ch06-niche}}

## Lỗi thường gặp

- **Dùng `_ =>` trong `match` enum của chính mình.** Mất cảnh báo khi thêm biến thể mới.
- **`match` trên `String` với chuỗi literal.** Không khớp kiểu. Hãy viết `match s.as_str() { "a" => ..., _ => ... }`.
- **Nghĩ rằng `match x { y => ... }` so sánh `x` với biến `y` bên ngoài.** Không phải. Một tên biến trong pattern luôn tạo biến *mới* và khớp *mọi* giá trị. Muốn so sánh, hãy dùng `const` hoặc guard: `v if v == y => ...`.
- **Let chains báo lỗi.** Bạn đang dùng edition 2021. Nâng `edition = "2024"` trong `Cargo.toml`.
- **Mô hình hóa trạng thái bằng struct với nhiều trường `Option`.** Đó là bản Rust của class Java ở đầu chương. Nếu các trường chỉ có nghĩa trong một số trạng thái nhất định, hãy dùng enum.

## Bài tập

1. Mô hình hóa đèn giao thông bằng một enum, với `fn tiep_theo(self) -> Self` và `fn thoi_gian(&self) -> u32` (số giây mỗi đèn).
2. Viết enum `LenhCli { Them { ten: String }, Xoa(u32), LietKe, Thoat }` và hàm phân tích từ `&str`, dùng `let-else` và `match` trên slice các từ (`["them", ten] => ...`).
3. Dùng let chains viết hàm đọc chuỗi cấu hình dạng `"host=...;port=..."`, trả về `Option<(String, u16)>`.
4. Viết enum `GiaoDich` như trong phần Kiến thức, kèm phương thức `hoan_tien(self, so_tien: u64) -> Result<GiaoDich, String>` chỉ cho phép hoàn tiền từ trạng thái `DaQuyetToan` và số tiền hoàn không vượt quá số tiền gốc.
5. Dùng `size_of` kiểm tra kích thước của `Option<u32>` và `Option<std::num::NonZeroU32>`. Giải thích vì sao chúng khác nhau.

## Lời giải tham khảo

{{bin:chapter-06/loi_giai_ch06}}

{{out:chapter-06/loi_giai_ch06}}

- **Bài 2.** Gom các từ vào `Vec<&str>` rồi `match` trên `as_slice()`. Mỗi lệnh là một hình dạng, đọc như bảng cú pháp. Nhánh cuối gom *mọi* trường hợp sai vào một chỗ.
- **Bài 4.** `hoan_tien` nhận `self`. Sau khi gọi, giao dịch cũ không còn, nên không thể hoàn tiền hai lần trên cùng một biến. Nhánh `khac =>` ở đây là có chủ đích: mọi trạng thái khác, kể cả trạng thái thêm sau này, đều *không* được hoàn tiền.
- **Bài 5.** `Option<u32>` cần 8 byte vì mọi giá trị `u32` đều hợp lệ, không còn chỗ trống để biểu diễn `None`. `NonZeroU32` hứa không bao giờ bằng 0, nên số 0 được dùng làm `None` và kích thước vẫn là 4 byte.

## Tóm tắt

- `struct` gom dữ liệu; `impl` gắn hành vi; tham số `&self`, `&mut self`, `self` cho biết phương thức mượn hay lấy quyền sở hữu.
- `enum` mang dữ liệu cho phép mô hình hóa trạng thái chính xác: mỗi trạng thái chỉ mang đúng những dữ liệu thuộc về nó. Trạng thái sai không thể biểu diễn được.
- Rust không có `null`: dùng `Option`. Không có exception: dùng `Result` (chương 7). Cả hai chỉ là enum bình thường.
- `match` phải phủ hết mọi trường hợp — trình biên dịch chỉ ra mọi chỗ cần sửa khi bạn thêm biến thể. `let-else`, let chains và if-let guard giữ cho code phẳng và rõ ràng.

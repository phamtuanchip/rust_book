---
chapter: 17
title: "Trait nâng cao và trait object"
part: 3
code: code/chapter-17
summary: "Một con tàu 125 triệu đô la mất vì nhầm đơn vị đo. Bộ công cụ trait giúp những lỗi như thế không biên dịch được."
---

# Chương 17. Trait nâng cao và trait object

## Mục tiêu

Chương 9 giới thiệu trait như một hợp đồng về hành vi. Chương này đi sâu hơn: cách trait được dùng để xây những API vừa linh hoạt, vừa an toàn, vừa không tốn chi phí lúc chạy. Đây là bộ công cụ mà tác giả các thư viện Rust lớn dùng hằng ngày. Đọc xong, bạn sẽ:

- so sánh static dispatch và dynamic dispatch; hiểu vtable và fat pointer nằm trong bộ nhớ thế nào;
- dùng trait upcasting — ổn định ở **Rust 1.86** — và `Any` để kiểm tra kiểu lúc chạy khi thật sự cần;
- dùng associated type, associated const, GAT, blanket impl, extension trait và mẫu newtype;
- viết `async fn` trong trait và hiểu rằng `Future` thực chất chỉ là một trait.

## Câu chuyện: 125 triệu đô la và một đơn vị đo

Ngày 23/9/1999, tàu thăm dò Mars Climate Orbiter của NASA, trị giá khoảng 125 triệu đô la, biến mất khi tiến vào quỹ đạo sao Hỏa. Báo cáo điều tra chỉ ra nguyên nhân: một phần mềm mặt đất do nhà thầu viết xuất dữ liệu xung lực của động cơ theo đơn vị Anh (pound-lực giây), trong khi phần mềm điều hướng của NASA đọc nó như thể là đơn vị SI (newton giây). Hệ số chênh lệch khoảng 4,45. Tàu đi vào khí quyển sao Hỏa thấp hơn dự kiến rất nhiều và bị phá hủy. Cả hai con số, trong cả hai phần mềm, đều có cùng một kiểu: `double`.

Công ty của Minh không phóng tàu vũ trụ, nhưng có một phiên bản đời thường của lỗi này. Khi bắt đầu hỗ trợ thanh toán quốc tế, một hàm tính phí nhận vào `amount: i64` — và có người truyền số tiền bằng xu đô la Mỹ vào chỗ cần số tiền bằng đồng Việt Nam. Phí giao dịch thấp hơn đúng khoảng hai vạn năm nghìn lần. Lỗi được phát hiện sau ba ngày, khi bộ phận kế toán thắc mắc vì sao doanh thu phí giảm mạnh.

Trong Rust, cả hai lỗi này có thể được biến thành lỗi biên dịch, với chi phí lúc chạy bằng không, nhờ một kỹ thuật đơn giản: **newtype**. Bọc mỗi đơn vị trong một kiểu riêng — `struct Vnd(i64)`, `struct XuUsd(i64)`, `struct Met(f64)`, `struct Feet(f64)` — và trình biên dịch sẽ không cho phép bạn truyền cái này vào chỗ cần cái kia.

{{fig:ch17-don-vi}}

Chương này cũng kể nửa còn lại của câu chuyện dịch vụ trạng thái: hệ thống *quy tắc chống gian lận* được nạp lúc chạy từ cấu hình, mỗi quy tắc một kiểu khác nhau. Đó là nơi `dyn Trait` tỏa sáng.

## Kiến thức

### 1. Static dispatch và dynamic dispatch

{{bin:chapter-17/trait_objects}}

{{out:chapter-17/trait_objects}}

Ví dụ mô phỏng một giao diện người dùng gồm nhiều thành phần — nút bấm, ô nhập liệu — mỗi thành phần biết cách tự vẽ.

**Static dispatch.** Hàm `ve_tinh<T: ThanhPhan>(t: &T)` là generic. Như chương 9 đã giải thích, trình biên dịch sinh ra một bản riêng của hàm cho mỗi kiểu `T` được dùng. Lời gọi `t.ve()` bên trong là gọi trực tiếp tới hàm cụ thể, và có thể được inline.

**Dynamic dispatch.** `Vec<Box<dyn ThanhPhan>>` là một danh sách **không đồng nhất**: chứa cả `Nut` lẫn `ONhap`, hai kiểu khác nhau. Khi duyệt qua danh sách và gọi `t.ve()`, trình biên dịch không biết lúc biên dịch phần tử nào là kiểu gì. Nó phải tra cứu lúc chạy.

**Fat pointer và vtable.** Dòng `size_of &Nut = 8, &dyn ThanhPhan = 16` trong output tiết lộ cách tra cứu đó hoạt động. Một tham chiếu thường `&Nut` chỉ là một con trỏ, 8 byte. Một `&dyn ThanhPhan` là một **fat pointer** 16 byte gồm hai phần: con trỏ tới dữ liệu, và con trỏ tới một **vtable**. Vtable là một bảng tĩnh mà trình biên dịch tạo ra cho mỗi cặp (kiểu cụ thể, trait), chứa kích thước và căn chỉnh của kiểu, hàm drop của nó, và địa chỉ của từng phương thức trong trait. Gọi `t.ve()` nghĩa là: lấy địa chỉ hàm `ve` từ vtable, rồi gọi nó.

Điểm khác biệt với C++ là vị trí của con trỏ vtable. Trong C++, mỗi *đối tượng* có lớp ảo đều chứa một con trỏ vtable ẩn bên trong, kể cả khi bạn không bao giờ dùng nó một cách đa hình. Trong Rust, con trỏ vtable nằm trong *tham chiếu*, không nằm trong đối tượng. Một `Nut` chỉ tốn đúng kích thước dữ liệu của nó; chỉ khi bạn tạo `&dyn ThanhPhan`, chi phí vtable mới xuất hiện.

{{fig:ch17-vtable}}

**Trait upcasting — mới ở 1.86.** Trait `ThanhPhan` khai báo `Any` là *supertrait* của nó (`trait ThanhPhan: Any`). Từ **Rust 1.86**, bạn có thể chuyển trực tiếp một `&dyn ThanhPhan` thành `&dyn Any`, rồi dùng `downcast_ref::<ONhap>()` để kiểm tra lúc chạy xem nó có thật là `ONhap` không. `downcast_ref` so sánh `TypeId` — một định danh duy nhất cho mỗi kiểu — và trả về `Some(&ONhap)` nếu khớp. Trước 1.86, để làm được điều này, bạn phải tự thêm một phương thức `fn as_any(&self) -> &dyn Any` vào trait và cài đặt nó cho mọi kiểu — một đoạn code lặp đi lặp lại mà ai cũng ghét.

Nên dùng downcast một cách tiết kiệm. Nếu bạn thấy mình downcast thường xuyên, có lẽ một `enum` sẽ phù hợp hơn `dyn Trait`.

**Dyn compatibility.** Không phải trait nào cũng dùng được với `dyn`. Một trait *dyn-compatible* (trước đây gọi là *object safe*) khi các phương thức của nó có thể được đặt vào vtable — nghĩa là không có phương thức trả về `Self` (vì kích thước của `Self` không biết lúc chạy) và không có phương thức có tham số kiểu generic (vì sẽ cần vô số mục trong vtable). Nếu một phương thức vi phạm, bạn có thể thêm `where Self: Sized` vào phương thức đó để loại nó khỏi vtable — phương thức vẫn dùng được với kiểu cụ thể, chỉ không gọi được qua `dyn`.

### 2. Bộ công cụ thiết kế API

{{bin:chapter-17/trait_nang_cao}}

{{out:chapter-17/trait_nang_cao}}

**Associated type.** Trong `trait DonVi { type Goc; ... }`, mỗi kiểu cài trait chọn **đúng một** kiểu `Goc`. Điều này khác với generic `trait DonVi<Goc>`, cho phép một kiểu cài trait nhiều lần với nhiều `Goc` khác nhau. Ví dụ nổi tiếng nhất là `Iterator::Item`: một iterator chỉ sinh ra một loại phần tử, nên `Item` là associated type. Ngược lại, `From<T>` là generic, vì `String` có thể được tạo `From<&str>`, `From<char>`, `From<Box<str>>`...

**Associated const.** `const KY_HIEU: &str;` là một hằng gắn với kiểu, truy cập bằng `Feet::KY_HIEU`. Nó cho phép code generic đọc thông tin tĩnh về kiểu mà không cần một giá trị cụ thể.

**Newtype.** `struct Met(f64)` và `struct Feet(f64)` là hai kiểu khác nhau, dù cùng biểu diễn bộ nhớ (một `f64`). Trình biên dịch sẽ không cho phép truyền `Feet` vào hàm nhận `Met`. Chuyển đổi phải đi qua một hàm tường minh, như `1000 ft = 304.80 m` trong output. Sau khi biên dịch, newtype biến mất hoàn toàn — chi phí lúc chạy bằng không. Với nhóm của Minh, mọi số tiền trong code Rust mới đều là newtype theo đơn vị tiền tệ.

Newtype còn là cách hợp pháp để vượt qua orphan rule của chương 9: bạn không thể cài `Display` cho `Vec<GiaoDich>`, nhưng có thể cài cho `struct DanhSachGiaoDich(Vec<GiaoDich>)`.

**GAT — generic associated type** (từ 1.65). Associated type có thể có tham số, kể cả tham số lifetime: `type Item<'a> where Self: 'a;`. Điều này cho phép một mẫu gọi là *lending iterator*: iterator trả ra những phần tử *mượn từ chính nó*. Trong ví dụ, iterator trả về các cửa sổ `&mut [u8]` vào một bộ đệm nội bộ — mỗi lần `next` trả ra một tham chiếu độc quyền vào bộ đệm, và tham chiếu đó phải hết hạn trước lần `next` tiếp theo. `Iterator` chuẩn không làm được điều này, vì `Item` của nó không phụ thuộc vào lần mượn `&mut self`. GAT mở ra cách đọc dữ liệu lớn theo từng khối mà dùng lại cùng một bộ đệm.

**Blanket impl.** `impl<T: Display + ?Sized> InDam for T` cài trait `InDam` cho **mọi** kiểu thỏa mãn `Display`, chỉ trong một dòng. Thư viện chuẩn dùng mẫu này rất nhiều: `impl<T: Display> ToString for T` là lý do mọi kiểu in được đều có phương thức `.to_string()`. Ký hiệu `?Sized` nới lỏng yêu cầu mặc định rằng `T` phải có kích thước biết trước, cho phép cài trait cho cả `str` — kiểu không có kích thước cố định.

Một ứng dụng phổ biến của blanket impl là *extension trait*: thêm phương thức cho kiểu mà bạn không sở hữu. Bạn không thể thêm phương thức trực tiếp vào `str`, nhưng có thể định nghĩa `trait ChuoiViet { fn bo_dau(&self) -> String; }` và cài nó cho `str`. Người dùng chỉ cần `use ChuoiViet;` là gọi được `"Việt Nam".bo_dau()`.

**`async fn` trong trait — và `Future` chỉ là một trait.** Trait `Kho` có phương thức `async fn lay(&self, k: u32) -> Option<String>`. Phần thú vị của ví dụ là cách nó chạy future đó: không có Tokio, chỉ là một vòng lặp gọi `poll` với một `Waker::noop()` — một waker "không làm gì" được ổn định từ Rust 1.85. Vì future trong ví dụ không chờ I/O thật, một lần `poll` là đủ để nó hoàn thành. Ví dụ này minh họa điều chương 16 đã nói: `Future` chỉ là một trait trong thư viện chuẩn; runtime là chuyện của thư viện.

### 3. Chọn generic, `impl Trait` hay `dyn Trait`

| Tiêu chí | Generic / `impl Trait` | `dyn Trait` |
|---|---|---|
| Tốc độ gọi | Nhanh nhất, inline được | Gián tiếp qua vtable |
| Kích thước binary | Lớn hơn (mỗi kiểu một bản) | Nhỏ hơn |
| Danh sách nhiều kiểu | Không | Có |
| Plugin nạp lúc chạy | Không | Có |
| Thời gian biên dịch | Lâu hơn | Nhanh hơn |

Quy tắc thực tế: **mặc định dùng generic**; dùng `dyn` ở *ranh giới* của hệ thống — plugin, middleware, handler HTTP, quy tắc nghiệp vụ nạp từ cấu hình — hoặc khi kích thước binary và thời gian biên dịch quan trọng hơn vài nano giây mỗi lời gọi.

Hệ thống quy tắc chống gian lận của nhóm Minh là ví dụ điển hình cho `dyn`: danh sách quy tắc (`Vec<Box<dyn QuyTac + Send + Sync>>`) được nạp từ file cấu hình lúc khởi động, mỗi quy tắc một kiểu khác nhau — giới hạn số tiền, giới hạn tần suất, danh sách đen theo quốc gia. Bên trong mỗi quy tắc, mọi tính toán là generic và được inline đầy đủ.

{{fig:ch17-quy-tac}}

### 4. Hai mẫu thiết kế nên biết tên

**Typestate: trạng thái nằm trong kiểu.** Một kết nối phải xác thực trước khi gửi. Thay vì kiểm tra lúc chạy, hãy cho mỗi trạng thái một kiểu:

```rust
struct KetNoi<TrangThai> { socket: TcpStream, _tt: PhantomData<TrangThai> }

impl KetNoi<ChuaXacThuc> {
    fn xac_thuc(self, khoa: &Khoa) -> Result<KetNoi<DaXacThuc>, Loi> { /* ... */ }
}
impl KetNoi<DaXacThuc> {
    fn gui(&mut self, goi: &[u8]) -> Result<(), Loi> { /* ... */ }
}
```

Phương thức `gui` đơn giản là *không tồn tại* trên một kết nối chưa xác thực. Vì `xac_thuc` nhận `self` theo giá trị, bạn cũng không thể giữ lại kết nối cũ để dùng nhầm.

**Sealed trait: trait mà người ngoài không cài được.** Đặt một supertrait vào module riêng tư: `pub trait DinhDang: rieng::Khoa {}`. Người dùng gọi được mọi phương thức, nhưng không cài được trait cho kiểu của họ. Nhờ vậy bạn thêm được phương thức mới về sau mà không làm hỏng code của ai.

## Góc chuyên sâu: chi phí thật của dynamic dispatch

Một lời gọi qua vtable gồm hai bước: đọc con trỏ hàm từ vtable trong bộ nhớ, rồi gọi gián tiếp qua con trỏ đó. Trên CPU hiện đại với bộ dự đoán nhánh tốt, khi cùng một kiểu được gọi lặp lại, chi phí thêm chỉ vài chu kỳ.

Cái giá lớn hơn thường bị bỏ qua là **mất khả năng inline**. Khi trình biên dịch không biết hàm nào sẽ được gọi, nó không thể chèn thân hàm vào chỗ gọi, và mất luôn mọi tối ưu xuyên hàm — vector hóa, loại bỏ code chết, gộp các phép tính. Trong một vòng lặp nóng gọi một hàm nhỏ hàng triệu lần, đó mới là điểm chậm thật sự. Đôi khi LLVM có thể *devirtualize* — chuyển lời gọi gián tiếp thành trực tiếp — khi nó chứng minh được kiểu cụ thể, nhưng đừng dựa vào điều đó.

Lời khuyên: nếu một `dyn Trait` nằm trong vòng lặp nóng, hãy cân nhắc đổi thứ tự — duyệt theo kiểu ở bên ngoài, và vòng lặp generic ở bên trong — hoặc dùng một `enum` thay cho `dyn`, vì `match` trên enum thường được tối ưu tốt hơn.

## Lỗi thường gặp

- **`the trait cannot be made into an object`.** Trait có phương thức generic hoặc trả về `Self`. Thêm `where Self: Sized` vào phương thức đó, hoặc tách thành hai trait.
- **Quên `+ Send` hoặc `'static` khi cất `Box<dyn Trait>` để dùng qua luồng.** Viết đầy đủ: `Box<dyn Fn() + Send + 'static>`.
- **Dùng associated type khi thực ra cần nhiều cài đặt.** Nếu một kiểu có thể có nhiều cách cài trait với tham số khác nhau, trait đó phải là generic.
- **Blanket impl xung đột với impl cụ thể.** Rust ổn định chưa có *specialization*, nên `impl<T: Display> X for T` và `impl X for MyType` (nếu `MyType: Display`) sẽ xung đột. Thiết kế lại.
- **Downcast khắp nơi.** Dấu hiệu bạn nên dùng enum.

## Bài tập

1. Thêm `struct HopChon { chon: bool }` vào giao diện. Dùng downcast để đếm số hộp được chọn.
2. Viết newtype `Vnd(i64)` và `XuUsd(i64)`. Cài `Add` chỉ cho cùng loại tiền, và một hàm đổi tiền tường minh nhận tỷ giá. Thử cộng `Vnd` với `XuUsd` và đọc lỗi.
3. Viết một lending iterator trả về các dòng của một `String` bộ đệm được *tái sử dụng* khi đọc từ `BufRead`.
4. Viết extension trait `ChuoiViet` cho `str` với `fn bo_dau(&self) -> String` (chuyển "Việt Nam" thành "Viet Nam").
5. Thiết kế trait `QuyTac` cho hệ thống chống gian lận, với phương thức `fn kiem_tra(&self, gd: &GiaoDich) -> KetQua`. Cài ba quy tắc và nạp chúng vào một `Vec<Box<dyn QuyTac + Send + Sync>>`.

## Lời giải tham khảo

Ba bài dưới đây được ghép thành một chương trình nhỏ: quy tắc được đọc bằng lending iterator (bài 3), tiền có đơn vị trong kiểu (bài 2), và danh sách quy tắc là các trait object (bài 5).

{{bin:chapter-17/loi_giai_ch17}}

{{out:chapter-17/loi_giai_ch17}}

- **Bài 1.** Duyệt danh sách, đổi mỗi `&dyn ThanhPhan` thành `&dyn Any`, rồi `downcast_ref::<HopChon>().is_some_and(|h| h.chon)`.
- **Bài 2.** Thay vì hai struct, lời giải dùng một `Tien<DonVi>` với `PhantomData`: phép cộng chỉ viết một lần, và vẫn chỉ cộng được cùng loại. Cộng `Vnd` với `XuUsd` cho lỗi `E0308`.
- **Bài 3.** Thử giữ kết quả của `tiep()` qua lần gọi kế tiếp, bạn sẽ nhận `E0499`: dòng cũ phải hết hạn trước khi bộ đệm được ghi lại.
- **Bài 5.** `nap` trả `Option<Box<dyn QuyTac + Send + Sync>>`. Trong hệ thống thật, một dòng cấu hình sai phải làm dịch vụ *từ chối khởi động*, không phải bị bỏ qua lặng lẽ. Hãy đổi `Option` thành `Result`.

## Tóm tắt

- Generic cho tốc độ và inline, đổi lại binary lớn hơn; `dyn Trait` cho danh sách không đồng nhất và plugin, gọi qua vtable bằng fat pointer 16 byte.
- Trait upcasting (1.86) cùng `Any` cho phép kiểm tra kiểu lúc chạy khi thật cần.
- Associated type, associated const, GAT, blanket impl, extension trait và newtype là bộ công cụ thiết kế API mạnh mà không tốn chi phí lúc chạy.
- Newtype biến những lỗi nhầm đơn vị — đã từng làm mất một con tàu vũ trụ — thành lỗi biên dịch.

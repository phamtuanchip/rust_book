---
chapter: 9
title: "Generic và trait"
part: 2
code: code/chapter-09
summary: "Không có kế thừa lớp, và đó là một sự giải thoát. Trait mô tả hành vi, generic dùng hành vi ấy cho mọi kiểu mà không mất tốc độ."
---

# Chương 9. Generic và trait

## Mục tiêu

Đến đây, bạn đã có thể viết những chương trình Rust làm việc với một kiểu dữ liệu cụ thể. Nhưng phần mềm thực tế cần *trừu tượng*: một hàm sắp xếp dùng được cho mọi kiểu so sánh được, một hệ thống thanh toán làm việc với nhiều ngân hàng có định dạng khác nhau. Chương này giới thiệu hai công cụ trừu tượng của Rust. Đọc xong, bạn sẽ:

- viết hàm và struct **generic** với **trait bound**;
- định nghĩa trait, viết phương thức mặc định, cài trait cho kiểu của mình và cho kiểu của thư viện chuẩn;
- hiểu *monomorphization* — lý do generic của Rust nhanh như code viết tay;
- phân biệt ba cách viết "một thứ gì đó có hành vi X": `T: Trait`, `impl Trait` và `dyn Trait`.

## Câu chuyện: mười hai ngân hàng, một cây kế thừa

Công ty của Minh kết nối với mười hai ngân hàng đối tác. Mỗi ngân hàng gửi dữ liệu thẻ theo một định dạng hơi khác: ngân hàng này dùng trường độ dài 2 byte, ngân hàng kia 3 byte; ngân hàng này mã hóa số tiền theo BCD, ngân hàng kia theo ASCII; một ngân hàng còn thêm một trường mở rộng không có trong đặc tả chuẩn.

Phiên bản Java cũ của lớp xử lý được tổ chức theo cây kế thừa cổ điển:

{{fig:ch09-ke-thua}}

Sáu tầng. Muốn biết `BankBV2Adapter` phân tích số tiền thế nào, bạn phải đọc ngược lên qua bốn lớp cha, mỗi lớp ghi đè vài phương thức của lớp trên. Một lần, có người sửa một phương thức trong `AbstractIso8583Adapter` để xử lý lỗi của ngân hàng A, và vô tình làm hỏng ngân hàng F — vì F kế thừa phương thức đó qua một nhánh khác mà không ai nhớ.

Khi viết lại bằng Rust, nhóm không thể dùng cấu trúc này, vì **Rust không có kế thừa lớp**. Ban đầu Minh thấy đó là một thiếu sót. Ba tuần sau, anh thấy đó là một sự giải thoát.

Thay cho kế thừa, Rust có **trait**: một tập hành vi mà một kiểu cam kết cung cấp. Mỗi ngân hàng là một kiểu riêng, cài đặt trait `DinhDangNganHang` theo cách của mình. Những phần dùng chung được viết thành hàm generic hoặc phương thức mặc định của trait. Không có tầng nào ẩn giấu, không có "phương thức này được ghi đè ở đâu đó phía trên". Go, Swift, Kotlin và hầu hết ngôn ngữ ra đời sau năm 2009 đều đi theo hướng tương tự: *hợp thành và interface* thay vì *kế thừa*.

## Kiến thức

### 1. Ví dụ tổng hợp

{{bin:chapter-09/generic_trait}}

{{out:chapter-09/generic_trait}}

Ví dụ này gói nhiều khái niệm trong chưa đầy một trăm dòng. Ta sẽ tách từng phần.

### 2. Trait: hợp đồng về hành vi

```rust
trait HinhHoc {
    fn dien_tich(&self) -> f64;
    fn ten(&self) -> String {
        String::from("hinh")
    }
}
```

Một trait khai báo các phương thức mà kiểu cài đặt nó phải có. Phương thức không có thân — như `dien_tich` — **bắt buộc** phải cài. Phương thức có thân — như `ten` — là phương thức **mặc định**: kiểu có thể dùng nguyên, hoặc ghi đè. Trong ví dụ, `Vuong` ghi đè `ten` để in ra cạnh hình vuông, còn `Tron` dùng mặc định và in ra "hinh".

Nếu bạn quen Java, trait giống `interface` có phương thức `default`. Nếu bạn quen Go, nó giống `interface`, với một khác biệt quan trọng: trong Go, một kiểu tự động thỏa mãn interface nếu nó có đủ phương thức (*structural typing*); trong Rust, bạn phải viết rõ `impl HinhHoc for Vuong` (*nominal typing*). Việc viết rõ ràng này giúp tránh trường hợp một kiểu "vô tình" thỏa mãn một interface mà người viết không hề có ý định.

Thư viện chuẩn định nghĩa rất nhiều trait mà bạn sẽ gặp liên tục:

- `Debug`, `Display` — in ra cho lập trình viên và cho người dùng.
- `Clone`, `Copy` — sao chép.
- `PartialEq`, `Eq`, `PartialOrd`, `Ord`, `Hash` — so sánh, sắp xếp, dùng làm khóa băm.
- `Default` — giá trị mặc định.
- `From`, `Into` — chuyển đổi giữa các kiểu (chương 7 đã dùng `From` cho lỗi).
- `Iterator` — chương 11.
- `Drop` — dọn dẹp khi bị hủy (chương 4).
- `Add`, `Sub`, `Mul`... — nạp chồng toán tử.

**Orphan rule.** Bạn được phép viết `impl Trait for Kieu` khi *hoặc* trait *hoặc* kiểu thuộc về crate của bạn. Bạn có thể cài `Display` (trait của thư viện chuẩn) cho `Vuong` (kiểu của bạn), và cài `HinhHoc` (trait của bạn) cho `f64` (kiểu của thư viện chuẩn). Nhưng bạn không thể cài `Display` cho `Vec<i32>` — cả hai đều không thuộc về bạn. Quy tắc này nghe có vẻ hạn chế, nhưng nó ngăn một tình huống tồi tệ: hai crate khác nhau cùng cài cùng một trait cho cùng một kiểu theo hai cách khác nhau, và chương trình của bạn không biết dùng cách nào.

{{fig:ch09-orphan}}

### 3. Generic và trait bound

```rust
fn lon_nhat<T: PartialOrd + Copy>(xs: &[T]) -> Option<T>
```

Hàm này tìm phần tử lớn nhất trong một slice, và hoạt động với `i32`, `f64`, `char` — mọi kiểu `T` thỏa mãn hai điều kiện: so sánh được (`PartialOrd`) và sao chép được (`Copy`). Phần `T: PartialOrd + Copy` gọi là **trait bound**.

Một điểm khác biệt quan trọng so với template của C++: trong C++, bạn có thể viết template mà không nói gì về `T`, và lỗi chỉ xuất hiện khi ai đó dùng template với một kiểu không phù hợp — thường là một thông báo lỗi dài vài trang, chỉ vào bên trong thư viện. Trong Rust, nếu thân hàm dùng `>` mà bạn chưa khai báo `T: PartialOrd`, trình biên dịch báo lỗi **ngay tại định nghĩa hàm**. Và khi người gọi truyền một kiểu không thỏa mãn bound, lỗi chỉ đúng vào chỗ gọi, nói rõ kiểu nào thiếu trait nào.

Khi bound dài, dùng mệnh đề `where` cho dễ đọc:

```rust
fn in_bang<K, V>(m: &HashMap<K, V>)
where
    K: Display + Ord,
    V: Debug,
{ ... }
```

**Generic struct và impl có điều kiện.** `Vec2<T>` là một vector hai chiều với tọa độ kiểu `T` bất kỳ. Phần thú vị là:

```rust
impl<T: Add<Output = T>> Add for Vec2<T> { ... }
```

Dòng này nói: "cài phép `+` cho `Vec2<T>` *khi và chỉ khi* bản thân `T` cộng được". Vì vậy `Vec2<i32>` và `Vec2<f64>` đều cộng được, nhưng `Vec2<bool>` thì không — và nếu bạn cố cộng, trình biên dịch báo lỗi rõ ràng.

Tương tự, `impl<T: Display> Vec2<T> { fn in_dep ... }` thêm phương thức `in_dep` chỉ cho những `Vec2<T>` mà `T` in được. Đây gọi là *impl có điều kiện*, và nó cho phép một kiểu generic có những khả năng khác nhau tùy vào kiểu bên trong — một điều rất khó làm với kế thừa.

### 4. Ba cách viết "một thứ có hành vi X"

| Cách viết | Cơ chế | Khi nào |
|---|---|---|
| `fn f<T: HinhHoc>(x: &T)` | Static dispatch: sinh một bản hàm cho mỗi `T` | Hiệu năng, kiểu biết lúc biên dịch |
| `fn f(x: &impl HinhHoc)` | Giống trên, viết gọn | Như trên, khi không cần đặt tên `T` |
| `fn f(x: &dyn HinhHoc)` | Dynamic dispatch qua vtable | Danh sách gồm nhiều kiểu khác nhau; giảm kích thước binary |
| `fn f() -> impl Iterator<Item=u32>` | Trả về một kiểu cụ thể nhưng giấu tên | Trả về iterator hoặc closure mà không phải viết kiểu dài |

Trong ví dụ, `tong_dien_tich(&[&v, &t])` nhận `&[&dyn HinhHoc]`. Vì sao không dùng generic? Vì một slice phải chứa các phần tử *cùng kiểu*, mà `Vuong` và `Tron` là hai kiểu khác nhau, chỉ có chung trait `HinhHoc`. `&dyn HinhHoc` là một "tham chiếu tới thứ gì đó cài `HinhHoc`, kiểu cụ thể chỉ biết lúc chạy". Mỗi lời gọi `dien_tich` sẽ tra một bảng phương thức (*vtable*) để tìm hàm đúng — giống phương thức ảo trong C++ hay mọi lời gọi phương thức trong Java.

{{fig:ch09-goi-ham}}

Còn `day_chan` trả về `impl Iterator<Item = u32>`. Kiểu thật của giá trị trả về là một thứ dài dòng như `Filter<Range<u32>, {closure}>` — thậm chí không thể viết ra được, vì closure không có tên. `impl Iterator` cho phép bạn nói "tôi trả về một iterator các `u32`", trong khi trình biên dịch vẫn biết kiểu chính xác và tối ưu đầy đủ.

Trong thư viện thẻ của nhóm Minh, hàm phân tích chính là generic — `fn phan_tich<D: DinhDangNganHang>(du_lieu: &[u8]) -> Result<GiaoDich, Loi>` — vì mỗi luồng xử lý biết trước nó làm việc với ngân hàng nào, và hiệu năng là quan trọng. Còn bảng định tuyến chọn ngân hàng theo mã BIN thì chứa `Box<dyn DinhDangNganHang>`, vì danh sách ngân hàng được nạp từ cấu hình lúc chạy. Chương 17 sẽ đi sâu vào `dyn`.

:::meo Chưa biết chọn gì thì chọn `&impl Trait`
Đọc dễ nhất, nhanh nhất, và đổi sang `<T: Trait>` hay `&dyn Trait` sau này chỉ là sửa chữ ký hàm. Chỉ chuyển sang `dyn` khi bạn cần *nhiều kiểu trong cùng một danh sách* hoặc khi kiểu chỉ được quyết định lúc chạy, ví dụ theo file cấu hình.
:::

### 5. Associated type hay tham số generic?

Đến chương 11 bạn sẽ gặp `trait Iterator { type Item; ... }`. Vì sao không viết `trait Iterator<T>`? Câu hỏi để chọn rất đơn giản: *một kiểu có thể cài trait này mấy lần?*

- `Vec<String>` chỉ duyệt ra **một** loại phần tử. Khi chỉ có một câu trả lời, dùng *associated type*: `type Item = String;`.
- `u64` có thể được tạo từ `u8`, từ `u32`, từ `bool`. Khi có nhiều câu trả lời, dùng *tham số generic*: `impl From<u8> for u64`, `impl From<u32> for u64`.

Phép cộng trong ví dụ dùng cả hai: `trait Add<Rhs> { type Output; }`. Bạn có thể cộng với nhiều loại vế phải, nhưng với mỗi loại chỉ có một kiểu kết quả.

## Góc chuyên sâu: monomorphization

Khi bạn gọi `lon_nhat(&[3, 9, 2])` và `lon_nhat(&[1.5, -2.0])`, trình biên dịch Rust sinh ra **hai hàm riêng biệt**: `lon_nhat::<i32>` và `lon_nhat::<f64>`. Mỗi bản được tối ưu riêng, như thể bạn viết tay hai hàm cho hai kiểu. Quá trình này gọi là *monomorphization* — biến một hàm đa hình thành nhiều hàm đơn hình.

{{fig:ch09-don-hinh}}

Kết quả: generic trong Rust không có chi phí lúc chạy. Không có boxing, không có kiểm tra kiểu, không có lời gọi gián tiếp. So sánh với Java, nơi generic dùng *type erasure*: `List<Integer>` thực chất là `List<Object>`, mỗi số nguyên phải được đóng hộp thành một đối tượng `Integer` trên heap, và mỗi lần lấy ra phải ép kiểu.

Tất nhiên, không có gì miễn phí hoàn toàn. Mỗi kiểu một bản hàm có nghĩa là binary lớn hơn và thời gian biên dịch dài hơn. Trong các thư viện lớn, có một kỹ thuật phổ biến để giảm thiểu: hàm generic chỉ là một lớp vỏ mỏng, chuyển đổi tham số rồi gọi một hàm *không* generic chứa phần lớn logic.

```rust
pub fn doc_file<P: AsRef<Path>>(p: P) -> io::Result<String> {
    fn trong(p: &Path) -> io::Result<String> {
        // phần lớn code ở đây — chỉ biên dịch một lần
    }
    trong(p.as_ref())
}
```

Hàm `doc_file` nhận được mọi thứ có thể coi như đường dẫn (`&str`, `String`, `PathBuf`...), nhưng chỉ phần `as_ref()` nhỏ xíu bị nhân bản cho mỗi kiểu. Thư viện chuẩn của Rust dùng mẫu này rất nhiều.

## Lỗi thường gặp

- **Thiếu trait bound.** Lỗi `binary operation '>' cannot be applied to type 'T'`. Thêm `T: PartialOrd`. Thông báo lỗi thường gợi ý luôn bound cần thêm.
- **Muốn cài `Display` cho `Vec<KieuCuaToi>`.** Vi phạm orphan rule. Bọc trong một newtype: `struct DanhSach(Vec<KieuCuaToi>)`, rồi cài `Display` cho `DanhSach` (chương 17).
- **Trả về `impl Trait` từ hai nhánh `if` có kiểu cụ thể khác nhau.** `impl Trait` vẫn phải là *một* kiểu cụ thể. Dùng `Box<dyn Trait>` hoặc một enum bọc cả hai.
- **Tái tạo cây kế thừa bằng trait.** Những người đến từ Java đôi khi cố mô phỏng kế thừa bằng chuỗi trait kế thừa nhau và struct lồng struct. Hãy dừng lại và hỏi: mình cần chia sẻ *dữ liệu* hay *hành vi*? Dữ liệu chung thì dùng hợp thành (struct chứa struct); hành vi chung thì dùng trait với phương thức mặc định.
- **Lạm dụng generic.** Biến mọi hàm thành generic làm thời gian biên dịch tăng vọt mà không được gì. Chỉ dùng generic khi thật sự cần nhiều kiểu.

## Bài tập

1. Thêm `struct TamGiac { a: f64, b: f64, c: f64 }` cài `HinhHoc`, tính diện tích bằng công thức Heron.
2. Viết `fn tong<T: std::iter::Sum<T> + Copy>(xs: &[T]) -> T`.
3. Cài `Mul<f64>` cho `Vec2<f64>` (nhân vô hướng) và `Neg` (đổi dấu).
4. Viết trait `MoTa` có phương thức mặc định `fn mo_ta(&self) -> String` dựa trên `Debug`, rồi cài nó cho *mọi* `T: Debug` chỉ bằng một dòng (gợi ý: *blanket impl*, chương 17).
5. Thiết kế trait `DinhDangNganHang` với các phương thức `ma_bin(&self) -> &str`, `doc_so_tien(&self, du_lieu: &[u8]) -> Result<u64, LoiPhanTich>`, và một phương thức mặc định `kiem_tra_do_dai`. Cài nó cho hai ngân hàng giả định có định dạng số tiền khác nhau.

## Lời giải tham khảo

{{bin:chapter-09/loi_giai_ch09}}

{{out:chapter-09/loi_giai_ch09}}

- **Bài 4.** `impl<T: Debug> MoTa for T {}` là *blanket impl*: một dòng cài trait cho mọi kiểu thỏa điều kiện. Thư viện chuẩn dùng đúng cách này để mọi kiểu có `Display` đều có sẵn `.to_string()`.
- **Bài 5.** Hai ngân hàng không biết gì về nhau. Phần kiểm tra độ dài dùng chung nằm trong phương thức mặc định của trait, và nó chỉ dựa vào những gì trait hứa (`do_dai`), không dựa vào trường dữ liệu của ai. Thêm ngân hàng thứ mười ba là thêm một struct, không sửa dòng nào đang chạy.

## Tóm tắt

- Rust không có kế thừa lớp. Trait định nghĩa hành vi chung; mỗi kiểu cài trait một cách tường minh. Orphan rule ngăn xung đột giữa các crate.
- Generic cùng trait bound cho phép viết code một lần cho nhiều kiểu. Lỗi được báo ngay tại định nghĩa và tại chỗ gọi, không phải sâu trong thư viện.
- Generic được monomorphize: nhanh như viết tay, đổi lại binary lớn hơn và biên dịch lâu hơn.
- `T: Trait` và `impl Trait` cho static dispatch; `dyn Trait` cho đa hình lúc chạy khi cần chứa nhiều kiểu khác nhau trong cùng một tập hợp.

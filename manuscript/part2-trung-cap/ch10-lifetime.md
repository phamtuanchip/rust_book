---
chapter: 10
title: "Lifetime"
part: 2
code: code/chapter-10
summary: "Lifetime không làm dữ liệu sống lâu hơn. Nó chỉ nói cho trình biên dịch biết tấm ảnh nào được chụp từ tờ giấy nào."
---

# Chương 10. Lifetime

## Mục tiêu

Lifetime là khái niệm khiến nhiều người bỏ cuộc khi học Rust — phần lớn vì cú pháp `'a` trông lạ lẫm, và vì những thông báo lỗi kiểu "`b` does not live long enough" lúc đầu nghe như một câu đố. Chương này sẽ cho bạn thấy ý tưởng đằng sau thực ra rất đời thường. Đọc xong, bạn sẽ:

- hiểu lifetime là gì — và quan trọng không kém, nó *không* là gì;
- đọc và viết chú thích lifetime trong hàm, struct và khối `impl`;
- thuộc ba quy tắc lược bỏ (*elision*) giúp bạn không phải viết lifetime trong phần lớn trường hợp;
- hiểu đúng ý nghĩa của `'static` — điểm bị hiểu nhầm nhiều nhất về lifetime;
- dùng lifetime để viết parser *zero-copy*: phân tích dữ liệu lớn mà không sao chép một byte nào.

## Câu chuyện: file sao kê hai gigabyte

Mỗi đêm, một ngân hàng đối tác gửi file sao kê dạng văn bản, mỗi dòng một giao dịch. Những ngày cao điểm, file lên tới hai gigabyte. Bản Python cũ đọc từng dòng, tách thành các trường, và tạo một đối tượng mới cho mỗi giao dịch với các chuỗi được *sao chép* từ dòng gốc. Tiến trình dùng tới mười hai gigabyte RAM, và đôi khi bị hệ điều hành giết vì hết bộ nhớ.

Khi viết lại bằng Rust, Minh muốn làm khác: đọc cả file vào một bộ đệm, và mỗi giao dịch chỉ chứa **tham chiếu** tới các đoạn của bộ đệm đó — mã giao dịch là một `&str` trỏ vào giữa dòng, số tài khoản là một `&str` khác. Không sao chép chuỗi nào. Bộ nhớ dùng xấp xỉ kích thước file.

Nhưng có một câu hỏi nguy hiểm: điều gì xảy ra nếu bộ đệm bị giải phóng trong khi vẫn còn giao dịch trỏ vào nó? Trong C, đó là con trỏ treo, và chương trình sẽ đọc rác — hoặc tệ hơn, đọc dữ liệu của file ngày hôm sau. Trong Rust, câu hỏi đó được trả lời lúc biên dịch, bằng **lifetime**.

Chị Lan giải thích cho Vy bằng một hình ảnh:

— Em chụp ảnh một tờ giấy. Tấm ảnh chỉ có giá trị khi tờ giấy còn đó — nếu ai đó xé tờ giấy, tấm ảnh trỏ vào hư không. Lifetime chỉ là cách nói với trình biên dịch: "tấm ảnh này được chụp từ tờ giấy kia". Rồi trình biên dịch kiểm tra rằng tờ giấy không bị xé khi tấm ảnh còn được dùng. Thế thôi.

## Kiến thức

### 1. Vì sao đôi khi phải viết lifetime

Hãy thử viết một hàm trả về chuỗi dài hơn trong hai chuỗi:

```rust
fn dai_hon(x: &str, y: &str) -> &str {
    if x.len() >= y.len() { x } else { y }
}
```

Trình biên dịch từ chối với lỗi `E0106: missing lifetime specifier`. Nó cần biết: tham chiếu trả về được "chụp" từ `x` hay từ `y`? Câu trả lời phụ thuộc vào dữ liệu lúc chạy — có thể là cái này, có thể là cái kia.

Bạn có thể thắc mắc: sao trình biên dịch không tự đọc thân hàm mà suy ra? Đó là một lựa chọn thiết kế có chủ đích. Rust muốn **chữ ký hàm tự đủ thông tin**: người gọi chỉ cần đọc chữ ký là biết cách dùng an toàn, không cần đọc thân hàm. Nếu thân hàm thay đổi, chữ ký — và mọi chỗ gọi — vẫn ổn định. Chữ ký là hợp đồng.

Ta sửa bằng cách thêm tham số lifetime:

```rust
fn dai_hon<'a>(x: &'a str, y: &'a str) -> &'a str
```

`'a` (đọc là "lifetime a") là một tham số generic, giống `T`, nhưng thay vì đại diện cho một kiểu, nó đại diện cho một *khoảng thời gian* trong chương trình. Chữ ký đọc là: "tồn tại một khoảng `'a` mà trong suốt khoảng đó, cả `x` lẫn `y` đều còn hợp lệ; kết quả cũng hợp lệ trong khoảng `'a`". Khi bạn gọi hàm, trình biên dịch chọn `'a` không dài hơn khoảng mà cả hai tham chiếu còn hợp lệ. Hình dung đó là phần giao của hai vùng hợp lệ; ví dụ hai scope lồng nhau thì vùng ngắn hơn giới hạn kết quả.

Điều quan trọng nhất cần nhớ: **lifetime không kéo dài thời gian sống của dữ liệu**. Nó không làm `x` hay `y` sống lâu hơn. Nó chỉ *mô tả* quan hệ giữa các tham chiếu, để trình biên dịch *kiểm tra*. Nếu bạn nghĩ "thêm `'static` vào cho nó sống lâu hơn", bạn đang hiểu sai — và trình biên dịch sẽ từ chối.

### 2. Ví dụ: từ hàm đơn giản đến parser zero-copy

{{bin:chapter-10/lifetimes}}

{{out:chapter-10/lifetimes}}

**Phạm vi sống.** Trong `main`, `a` sống suốt hàm, còn `b` chỉ sống trong khối `{}` bên trong. `kq = dai_hon(&a, &b)` không thể được dùng sau khi `b` hết hiệu lực ở cuối khối bên trong. Dùng `kq` trong khối: hợp lệ. Nếu bỏ comment dòng `println!("{kq}")` sau khối, trình biên dịch báo:

```text
error[E0597]: `b` does not live long enough
  |         let b = String::from("borrow");
  |             - binding `b` declared here
  |         kq = dai_hon(&a, &b);
  |                          ^^ borrowed value does not live long enough
  |     }
  |     - `b` dropped here while still borrowed
  |     println!("{kq}");
  |               ---- borrow later used here
```

Trong trường hợp này, `kq` thực ra trỏ vào `a` ("lifetime" dài hơn "borrow"), nên về lý thuyết là an toàn. Nhưng trình biên dịch chỉ đọc chữ ký, và chữ ký nói kết quả *có thể* trỏ vào `b`. Rust chọn cách thận trọng: từ chối mọi chương trình mà nó không *chứng minh* được là an toàn. Đôi khi điều đó có nghĩa là từ chối cả chương trình đúng — cái giá của một hệ thống kiểm tra tĩnh.

{{fig:ch10-vung-song}}

**Struct giữ tham chiếu.** Khi một struct chứa tham chiếu, nó phải khai báo tham số lifetime:

```rust
struct TuKhoa<'a> {
    tu: &'a str,
    vi_tri: usize,
}
```

Ý nghĩa: "một `TuKhoa` không được sống lâu hơn chuỗi mà trường `tu` trỏ vào". Đây chính là cách diễn đạt "giao dịch không được sống lâu hơn bộ đệm file" trong câu chuyện của Minh.

**Iterator zero-copy.** `BoTach<'a>` là một iterator tách văn bản thành từng từ. Phần quan trọng là:

```rust
impl<'a> Iterator for BoTach<'a> {
    type Item = TuKhoa<'a>;
    ...
}
```

Mỗi từ trả về là một `TuKhoa<'a>` — một **lát cắt của chuỗi gốc**, không phải bản sao. Lifetime `'a` nối tất cả lại: chuỗi gốc, iterator, và mọi từ mà iterator sinh ra đều gắn với cùng một khoảng thời gian. Duyệt qua một văn bản 1 GB không cấp phát thêm một chuỗi nào. Trường `da_qua` theo dõi số byte đã duyệt, để `vi_tri` của mỗi từ là vị trí tuyệt đối trong chuỗi gốc.

{{fig:ch10-zero-copy}}

Kỹ thuật này gọi là *zero-copy parsing*, và nó là bí quyết đằng sau những parser nhanh nhất trong hệ sinh thái Rust: `serde_json` khi mượn chuỗi thay vì sở hữu, các thư viện parser combinator như `nom` và `winnow`, và cả parser của các công cụ ở chương 26. Trong C, bạn cũng có thể làm zero-copy — nhưng tự chịu trách nhiệm đảm bảo bộ đệm sống đủ lâu. Trong Rust, trình biên dịch chịu trách nhiệm đó.

**Cắt chuỗi đúng ranh giới ký tự.** Hàm `chu_dau("Ân")` trả về `"Â"`. Nó lấy ký tự đầu tiên bằng `chars().next()`, rồi dùng `len_utf8()` để biết ký tự đó chiếm bao nhiêu byte (chữ "Â" chiếm 2), và cắt đúng chừng đó. Không bao giờ cắt ngang một ký tự.

### 3. Quy tắc lược bỏ: vì sao bạn hiếm khi phải viết lifetime

Hàm `chu_dau(s: &str) -> &str` trả về tham chiếu, nhưng không có `'a` nào. Vì sao? Vì trình biên dịch áp dụng ba quy tắc *lược bỏ* (*elision*) để tự điền lifetime trong những trường hợp phổ biến:

1. Mỗi tham số là tham chiếu nhận một lifetime riêng.
2. Nếu có **đúng một** lifetime đầu vào, nó được gán cho mọi tham chiếu đầu ra. (`chu_dau` có một tham số tham chiếu, nên kết quả chắc chắn trỏ vào nó.)
3. Nếu là phương thức có `&self` hoặc `&mut self`, lifetime của `self` được gán cho đầu ra. (Một phương thức trả về tham chiếu thường trả về thứ gì đó bên trong `self`.)

Chỉ khi ba quy tắc này không đủ — như `dai_hon` có hai tham số tham chiếu và không phải phương thức — bạn mới phải viết lifetime. Trong thực tế, phần lớn code Rust không có một dấu `'` nào.

{{fig:ch10-luoc-bo}}

Đọc chữ ký đã lược bỏ rồi tự viết lại bản đầy đủ là bài tập tốt nhất để quen với lifetime. Vài ví dụ:

| Bạn viết | Trình biên dịch hiểu |
|---|---|
| `fn chu_dau(s: &str) -> &str` | `fn chu_dau<'a>(s: &'a str) -> &'a str` |
| `fn ten(&self) -> &str` | `fn ten<'a>(&'a self) -> &'a str` |
| `fn tim(&self, khoa: &str) -> &str` | `fn tim<'a, 'b>(&'a self, khoa: &'b str) -> &'a str` |

Dòng cuối có một hệ quả tiện lợi: kết quả chỉ gắn với `self`, nên bạn có thể truyền một `khoa` tạm thời rồi bỏ nó đi ngay.

Những quy tắc này ra đời từ việc nhóm phát triển Rust phân tích một lượng lớn code thật và nhận thấy rằng phần lớn chú thích lifetime đều theo đúng vài mẫu này. Thay vì bắt lập trình viên viết lặp lại, họ để trình biên dịch tự điền.

### 4. `'static` — và điều hay bị hiểu nhầm

`'static` là một lifetime đặc biệt: kéo dài suốt chương trình.

**`&'static str`** là một tham chiếu hợp lệ mãi mãi. Chuỗi literal như `"xin chao"` có kiểu này, vì nội dung của nó nằm sẵn trong file thực thi. Dữ liệu khai báo bằng `static` cũng vậy. Bạn cũng có thể *cố tình* tạo `&'static` bằng `Box::leak` — chủ động rò rỉ một vùng nhớ để nó sống mãi, hữu ích cho cấu hình được đọc một lần lúc khởi động.

**Bound `T: 'static`** thì khác, và đây là điểm hiểu nhầm phổ biến nhất về lifetime. Khi bạn thấy `thread::spawn` yêu cầu closure thỏa mãn `'static`, nó **không** có nghĩa là "closure phải sống mãi mãi". Nó có nghĩa là "closure **không chứa tham chiếu nào ngắn hơn `'static`**". Một `String`, một `Vec<u8>`, một `i32` đều thỏa mãn `'static` — vì chúng *sở hữu* dữ liệu của mình, không mượn gì của ai. Chỉ những kiểu chứa tham chiếu ngắn hạn, như `&'a str` với `'a` là một phạm vi cục bộ, mới không thỏa mãn.

Vì sao `thread::spawn` cần điều này? Vì luồng mới có thể chạy lâu hơn hàm đã tạo ra nó. Nếu closure mượn một biến cục bộ của hàm, biến đó có thể bị hủy trong khi luồng vẫn đang đọc. Yêu cầu `'static` đảm bảo luồng chỉ làm việc với dữ liệu nó sở hữu. Chương 15 sẽ cho bạn thấy cách viết `thread::scope` để mượn dữ liệu một cách an toàn khi bạn biết chắc luồng sẽ kết thúc trước.

:::hoi Khi lifetime trở nên quá rối thì làm gì?
Hãy nghi ngờ thiết kế trước khi nghi ngờ bản thân. Nếu struct của bạn bắt đầu cần hai, ba lifetime, thường là vì nó đang cố *mượn* thứ nó nên *sở hữu*. Đổi `&'a str` thành `String`, đo lại, và trong phần lớn trường hợp bạn sẽ không thấy chậm đi. Hãy để dành tham chiếu trong struct cho những chỗ số liệu chứng minh là đáng, như parser đọc file hai gigabyte.
:::

## Góc chuyên sâu: borrow checker suy luận thế nào

Bên trong, trình biên dịch Rust chuyển mỗi hàm thành một dạng trung gian gọi là MIR (*Mid-level Intermediate Representation*) — một đồ thị luồng điều khiển, nơi mỗi nút là một câu lệnh đơn giản. Với mỗi tham chiếu, borrow checker tính một *vùng*: tập hợp những điểm trong đồ thị nơi tham chiếu còn có thể được dùng. Rồi nó thu thập các ràng buộc dạng "vùng A phải chứa vùng B" — ví dụ, vùng của dữ liệu gốc phải chứa vùng của mọi tham chiếu trỏ vào nó — và kiểm tra xem hệ ràng buộc có lời giải không. Nếu không, nó báo lỗi kèm ba vị trí: nơi mượn, nơi xảy ra xung đột, và nơi tham chiếu còn được dùng sau đó.

Borrow checker hiện tại (dựa trên NLL, từ 2018) đôi khi từ chối những chương trình thực ra đúng. Ví dụ kinh điển: tra cứu trong `HashMap` bằng `get_mut`, nếu tìm thấy thì trả về tham chiếu, nếu không thì chèn giá trị mới. Thế hệ borrow checker tiếp theo, tên là **Polonius**, dùng một mô hình chính xác hơn và chấp nhận được những mẫu như vậy. Nó đang được phát triển và thử nghiệm trên nightly; khi ổn định, một số đoạn code hiện cần đường vòng sẽ viết được tự nhiên hơn — mà không cần bạn thay đổi gì.

## Lỗi thường gặp

- **Thêm `'a` lung tung cho đến khi hết lỗi.** Cách này thường dẫn tới chữ ký quá chặt, gây lỗi ở chỗ khác. Hãy bắt đầu không có lifetime nào, và chỉ thêm khi trình biên dịch yêu cầu — thông báo lỗi thường gợi ý chính xác cần thêm gì.
- **Struct giữ `&str` khi thực ra nên sở hữu `String`.** Ví dụ, cấu hình được đọc từ file rồi truyền đi khắp chương trình. Quy tắc: struct **sống lâu** thì nên **sở hữu** dữ liệu; struct **tạm thời**, chỉ tồn tại trong lúc phân tích, thì có thể **mượn**. Giao dịch trong parser của Minh mượn từ bộ đệm vì chúng chỉ sống trong lúc xử lý file; khi cần lưu vào cơ sở dữ liệu, chúng được chuyển thành phiên bản sở hữu.
- **Nghĩ `T: 'static` nghĩa là phải leak bộ nhớ.** Không phải. `String` thỏa mãn `'static`.
- **Cố trả về tham chiếu tới biến cục bộ.** Không có chú thích lifetime nào cứu được — biến cục bộ bị hủy khi hàm kết thúc. Hãy trả về giá trị sở hữu.

## Bài tập

1. Viết `fn dong_dai_nhat<'a>(van_ban: &'a str) -> &'a str` trả về dòng dài nhất trong văn bản. Lifetime có thật sự cần viết ra không?
2. Thêm phương thức `fn dau_tien(&self) -> Option<&str>` cho struct `CauHinh<'a> { dong: Vec<&'a str> }`. Giải thích vì sao không cần viết lifetime trong chữ ký phương thức — và lifetime được suy ra là gì.
3. Sửa `BoTach` để trả thêm số thứ tự của từ. Tạo một chuỗi 100 MB, tách nó và đo bộ nhớ tiến trình. Bộ nhớ có tăng theo số từ không?
4. Giải thích vì sao `thread::spawn(|| println!("{}", s))` với `s: &String` báo lỗi, còn với `s: String` và `move` thì không.
5. Viết một parser zero-copy cho dòng sao kê dạng `MA_GD|SO_TK|SO_TIEN|NOI_DUNG`, trả về `struct DongSaoKe<'a> { ma: &'a str, tai_khoan: &'a str, so_tien: u64, noi_dung: &'a str }`.

## Lời giải tham khảo

{{bin:chapter-10/loi_giai_ch10}}

{{out:chapter-10/loi_giai_ch10}}

- **Bài 1.** Không cần viết `'a`: chỉ có một tham chiếu đầu vào, quy tắc 2 lo phần còn lại. Khi độ dài bằng nhau, `max_by_key` trả về phần tử *cuối cùng*.
- **Bài 2.** Nếu để lược bỏ, `fn dau_tien(&self) -> Option<&str>` gắn kết quả với `self`, và `dau` sẽ không được phép sống lâu hơn `ch`. Viết rõ `&'a str` nói lên sự thật rộng hơn: kết quả đến từ văn bản gốc. Cả hai đều đúng; bản thứ hai cho người gọi nhiều tự do hơn.
- **Bài 4.** `&String` trong closure là một tham chiếu ngắn hạn, không thỏa `'static`. Với `move` và `String`, closure sở hữu chuỗi nên luồng mới không phụ thuộc vào ai.
- **Bài 5.** `splitn(4, '|')` quan trọng: nội dung chuyển khoản do khách gõ, và khách có thể gõ cả dấu `|`.

## Tóm tắt

- Lifetime mô tả quan hệ "tham chiếu này lấy từ dữ liệu kia", để trình biên dịch kiểm tra không có tham chiếu treo. Nó không kéo dài thời gian sống của dữ liệu.
- Phần lớn lifetime được suy luận nhờ ba quy tắc elision. Chỉ phải viết khi hàm có nhiều đầu vào tham chiếu, hoặc khi struct giữ tham chiếu.
- Lifetime cho phép viết parser zero-copy an toàn: dữ liệu được chia sẻ thay vì sao chép, và trình biên dịch đảm bảo không có gì trỏ vào bộ đệm đã giải phóng.
- `&'static` nghĩa là hợp lệ suốt chương trình; bound `T: 'static` nghĩa là "không mượn gì ngắn hạn", không phải "sống mãi".

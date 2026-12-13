---
chapter: 5
title: "Borrowing, tham chiếu và slice"
part: 1
code: code/chapter-05
summary: "Nhiều người đọc hoặc một người ghi, không bao giờ cả hai. Quy tắc của mọi thư viện cũng là quy tắc chặn data race."
---

# Chương 5. Borrowing, tham chiếu và slice

## Mục tiêu

Chương 4 cho bạn một quy tắc mạnh mẽ nhưng hơi cứng nhắc: mỗi giá trị chỉ có một chủ, và truyền giá trị đi là chuyển quyền sở hữu. Nếu chỉ có vậy, viết Rust sẽ rất mệt — mỗi lần muốn một hàm *đọc* dữ liệu, bạn phải chuyển quyền vào rồi nhận lại. Chương này giới thiệu nửa còn lại của hệ thống: **cho mượn**. Đọc xong, bạn sẽ:

- dùng `&T` và `&mut T` để cho mượn mà không chuyển quyền sở hữu;
- hiểu và thuộc **quy tắc mượn** — nhiều người đọc *hoặc* một người ghi — và vì sao nó loại bỏ cả một họ lỗi kinh điển;
- dùng slice `&[T]` và `&str` — những "ô cửa sổ" nhìn vào dữ liệu do người khác sở hữu;
- biết cách làm việc với chuỗi tiếng Việt mà không bị panic vì cắt ngang một ký tự.

## Câu chuyện: tài liệu chung và bảng tính lỗi

Vy kể một chuyện cô gặp ở công ty cũ. Cả nhóm dùng một file Excel chung trên ổ mạng để theo dõi lịch trực. Mỗi người mở file trên máy mình, sửa, rồi lưu. Thỉnh thoảng hai người cùng mở, cùng sửa, và người lưu sau ghi đè lên thay đổi của người lưu trước. Có tuần hai người cùng trực một đêm, có đêm không ai trực.

— Google Docs giải quyết chuyện đó bằng cách đồng bộ liên tục, — Minh nói. — Nhưng có một cách giải quyết cổ điển hơn mà mọi thư viện ở trường đại học đều dùng: *nhiều người được đọc cùng một cuốn sách, nhưng muốn ghi chú vào sách thì phải mượn riêng, và trong lúc đó không ai khác được động vào*.

Đó chính xác là quy tắc mượn của Rust. Và nó giải quyết một lỗi mà lập trình viên C++ nào cũng từng gặp ít nhất một lần:

```cpp
std::vector<int> v = {1, 2, 3};
for (int& x : v) {
    v.push_back(x * 10);   // push_back có thể cấp phát lại vùng nhớ
}                          // -> x và iterator trỏ vào vùng đã bị giải phóng
```

Đoạn code này biên dịch bình thường. Khi vector đầy, `push_back` cấp phát một vùng nhớ lớn hơn, chép dữ liệu sang, và giải phóng vùng cũ. Iterator của vòng lặp vẫn trỏ vào vùng cũ. Lỗi này có tên gọi riêng — *iterator invalidation* — và nó đã làm sập không biết bao nhiêu chương trình.

{{fig:ch05-iterator-hong}}

Trong Go, một phiên bản khác của cùng vấn đề xuất hiện khi hai goroutine cùng đọc và ghi một `map`: runtime phát hiện và làm sập chương trình với lỗi `concurrent map read and map write` — nếu may mắn phát hiện được. Minh đã thấy dòng lỗi đó trong log dịch vụ trạng thái giao dịch nhiều hơn một lần.

Vấn đề cốt lõi của cả hai trường hợp là một: **vừa có người đọc, vừa có người ghi, cùng một lúc**. Rust cấm đúng tình huống đó — ngay lúc biên dịch.

## Kiến thức

### 1. Tham chiếu

Một **tham chiếu** (*reference*) là một cách để truy cập giá trị mà không sở hữu nó. Trong Rust có hai loại:

- `&x` tạo một tham chiếu **chỉ đọc**, có kiểu `&T`. Bạn có thể đọc giá trị qua nó nhưng không sửa được.
- `&mut x` tạo một tham chiếu **ghi được**, có kiểu `&mut T`. Biến `x` phải được khai báo `mut`.

Hành động tạo tham chiếu được gọi là **mượn** (*borrow*). Khi một hàm nhận tham số kiểu `&String`, ta nói hàm đó "mượn" chuỗi: nó dùng được chuỗi trong thời gian chạy, nhưng khi kết thúc, chuỗi vẫn thuộc về người gọi và không bị giải phóng.

Khác với con trỏ trong C, tham chiếu trong Rust **luôn hợp lệ**. Không có tham chiếu null — nếu một giá trị có thể không tồn tại, bạn dùng `Option<&T>` (chương 6). Không có tham chiếu treo — trình biên dịch đảm bảo tham chiếu không bao giờ sống lâu hơn giá trị nó trỏ tới.

### 2. Quy tắc mượn

Đây là quy tắc quan trọng thứ hai của Rust, sau ba quy tắc ownership. Tại mỗi thời điểm, với một giá trị, bạn có thể có:

- **hoặc** bất kỳ số lượng tham chiếu chỉ đọc `&T`,
- **hoặc** đúng một tham chiếu ghi `&mut T`,

nhưng không bao giờ cả hai cùng lúc. Và mọi tham chiếu không được sống lâu hơn giá trị gốc.

{{fig:ch05-quy-tac}}

Cách gọi chính thức của hai loại tham chiếu này thực ra giúp hiểu rõ hơn: `&T` là **tham chiếu chia sẻ** (*shared reference*), `&mut T` là **tham chiếu độc quyền** (*exclusive reference*). Khả năng ghi chỉ là *hệ quả* của tính độc quyền: vì chắc chắn không có ai khác đang nhìn vào dữ liệu, việc ghi là an toàn. Nhiều lập trình viên Rust có kinh nghiệm nói rằng khi họ chuyển từ cách nghĩ "chỉ đọc / ghi được" sang "chia sẻ / độc quyền", mọi thứ bỗng trở nên rõ ràng.

{{bin:chapter-05/borrowing}}

{{out:chapter-05/borrowing}}

Hãy đi qua từng đoạn.

**Nhiều người đọc cùng lúc.** `r1` và `r2` đều là tham chiếu chia sẻ tới `cau`, và chúng cùng tồn tại — hoàn toàn hợp lệ. Hàm `do_dai` nhận `&str`, đếm số ký tự, và không thay đổi gì.

**Phạm vi mượn kết thúc ở lần dùng cuối.** Sau dòng `println!`, `r1` và `r2` không còn được dùng nữa. Trình biên dịch hiểu rằng phạm vi mượn của chúng đã kết thúc *ở đó*, không phải ở cuối khối `{}`. Tính năng này có tên NLL (*non-lexical lifetimes*), có từ edition 2018, và nó làm cho Rust dễ chịu hơn rất nhiều so với những phiên bản đầu. Nhờ NLL, dòng `let w = &mut cau;` ngay sau đó hợp lệ: không còn ai đang đọc `cau`, nên có thể cho mượn độc quyền.

{{fig:ch05-nll}}

**Một người ghi.** `w` là tham chiếu độc quyền. Trong lúc `w` còn được dùng, nếu bạn cố tạo thêm một tham chiếu chia sẻ `&cau` rồi dùng nó, trình biên dịch sẽ báo lỗi `E0502`. Sau lần dùng cuối của `w`, `cau` lại tự do và có thể in ra bình thường.

**Byte và ký tự.** Chuỗi `"Rust an toàn"` có 12 ký tự nhưng chiếm 13 byte, vì chữ `à` chiếm 2 byte trong mã hóa UTF-8. `len()` trả về số **byte**; `chars().count()` trả về số **ký tự**. Với tiếng Việt, khác biệt này rất quan trọng, và ta sẽ quay lại ở cuối chương.

**Bản Rust của lỗi iterator invalidation.** Nếu bạn viết `for x in &so { so.push(*x); }`, trình biên dịch từ chối:

```text
error[E0502]: cannot borrow `so` as mutable because it is also borrowed as immutable
  |     for x in &so { so.push(*x); }
  |              ---   ^^^^^^^^^^^ mutable borrow occurs here
  |              |
  |              immutable borrow occurs here
  |              immutable borrow later used here
```

Vòng lặp đang mượn `so` để đọc; `push` cần mượn `so` để ghi. Hai việc đó không thể xảy ra cùng lúc. Cách viết đúng là chia làm hai bước: trước tiên mượn để đọc và tính ra những phần tử cần thêm (`so.iter().map(...).collect()`); sau khi việc đọc kết thúc, mới mượn để ghi (`so.extend(them)`). Code dài hơn một dòng, nhưng không có cách nào nó làm sập chương trình.

Khi gặp `E0502`, bạn có ba lối ra quen thuộc. Hãy thử theo thứ tự này:

1. **Đọc xong rồi hãy ghi.** Tính kết quả vào một biến mới, để phép mượn đọc kết thúc, rồi mới ghi. Đây là cách trong ví dụ.
2. **Lấy thứ bạn cần ra khỏi tham chiếu.** Nếu chỉ cần một con số, hãy chép nó: `let dau = so[0];` thay vì `let dau = &so[0];`. Không còn tham chiếu thì không còn xung đột.
3. **Giữ chỉ số thay cho tham chiếu.** `let i = tim_vi_tri(&so);` trả về `usize`, không mượn gì cả. Sau đó `so[i] = 0;` hợp lệ.

`.clone()` cả cấu trúc chỉ để né lỗi là lối ra cuối cùng, không phải đầu tiên.

Lúc đầu, bạn sẽ thấy quy tắc này hạn chế. Theo thời gian, bạn sẽ nhận ra nó buộc code của bạn có cấu trúc rõ ràng hơn: tách bạch "giai đoạn đọc" và "giai đoạn ghi". Đó cũng là cấu trúc giúp code dễ hiểu, dễ kiểm thử và dễ chạy song song.

### 3. Slice: cửa sổ nhìn vào dữ liệu

{{bin:chapter-05/slices}}

{{out:chapter-05/slices}}

Một **slice** là một tham chiếu tới một đoạn *liên tục* của một dãy dữ liệu — mảng, `Vec`, hay `String`. Về mặt máy, slice là một "con trỏ béo" (*fat pointer*): con trỏ tới phần tử đầu tiên cộng với độ dài, tổng cộng 16 byte trên máy 64 bit. Tạo một slice không sao chép bất kỳ dữ liệu nào.

`&[T]` là slice của một dãy phần tử kiểu `T`. `&str` là slice của một chuỗi UTF-8. Một chuỗi literal như `"abc"` có kiểu `&'static str` — một slice trỏ vào vùng dữ liệu nằm sẵn trong file thực thi, sống suốt chương trình.

{{fig:ch05-slice}}

**Hàm nên nhận slice.** Hãy so sánh hai chữ ký:

```rust
fn tong(xs: &Vec<i32>) -> i32 { ... }   // chỉ nhận được Vec
fn tong(xs: &[i32]) -> i32 { ... }      // nhận được Vec, mảng, một phần của Vec, ...
```

Phiên bản thứ hai linh hoạt hơn nhiều: trong ví dụ, cùng một hàm `tong` nhận cả mảng nguyên vẹn `&mang` lẫn một đoạn `&mang[1..4]`. Nhờ một cơ chế gọi là *deref coercion*, `&Vec<i32>` tự động chuyển thành `&[i32]`, và `&String` tự động chuyển thành `&str`. Quy tắc thực tế: **trong tham số hàm, dùng `&str` thay cho `&String`, và `&[T]` thay cho `&Vec<T>`**. Clippy sẽ nhắc bạn nếu quên.

**Chia slice an toàn.** `split_at(2)` chia một slice thành hai slice không chồng lấn. Phiên bản `split_at_mut` cho bạn *hai tham chiếu độc quyền* tới hai nửa của cùng một mảng — điều có vẻ vi phạm quy tắc mượn, nhưng thực ra không, vì hai nửa không bao giờ trùng nhau. Đây là cách thư viện chuẩn cho phép những thao tác mà quy tắc mượn đơn giản không diễn đạt được, mà vẫn đảm bảo an toàn.

**Cửa sổ trượt có kích thước cố định.** `array_windows::<3>()` — ổn định từ **Rust 1.94** — duyệt qua từng cửa sổ 3 phần tử liên tiếp, và mỗi cửa sổ có kiểu `&[i32; 3]`: một mảng có kích thước *biết lúc biên dịch*. Nhờ vậy bạn có thể mở nó ra ngay trong vòng lặp bằng pattern `[a, b, c]`, và trình biên dịch không cần chèn kiểm tra biên khi truy cập từng phần tử. Phiên bản cũ hơn, `windows(3)`, trả về `&[i32]` có độ dài chỉ biết lúc chạy.

**Từ slice sang mảng.** `as_array()` — từ **Rust 1.93** — chuyển một `&[T]` thành `Option<&[T; N]>`: trả về `Some` nếu độ dài khớp đúng `N`, `None` nếu không. Hữu ích khi phân tích dữ liệu nhị phân có trường độ dài cố định — như số thẻ, mã ngân hàng.

**Cắt tiền tố, hậu tố.** `trim_prefix` và `trim_suffix` — mới từ **Rust 1.100** — bỏ tiền tố hoặc hậu tố nếu có, và trả về nguyên chuỗi nếu không có. Khác với `strip_prefix` (trả về `Option`, buộc bạn xử lý trường hợp không khớp), chúng phù hợp khi bạn chỉ muốn "làm sạch nếu cần".

### 4. Cắt chuỗi tiếng Việt

`&s[0..3]` cắt chuỗi theo **chỉ số byte**, không phải theo ký tự. Nếu chỉ số rơi vào giữa một ký tự nhiều byte, chương trình panic:

```rust
let s = "Việt Nam";
let a = &s[0..2];   // "Vi" — OK, 'V' và 'i' mỗi chữ 1 byte
let b = &s[0..3];   // panic: byte index 3 is not a char boundary; it is inside 'ệ'
```

Chữ "ệ" chiếm 3 byte trong UTF-8. Cắt ở byte thứ 3 là cắt ngang chữ đó. Rust chọn panic thay vì trả về một chuỗi UTF-8 không hợp lệ — vì một khi chuỗi không hợp lệ lọt vào hệ thống, nó có thể gây lỗi ở bất kỳ đâu sau đó.

{{fig:ch05-utf8}}

:::thuc-te Lỗi cắt tên khách hàng
Một lỗi rất hay gặp ở hệ thống Việt Nam: màn hình chỉ hiển thị 20 ký tự, và ai đó viết `&ten[..20]`. Mọi thứ ổn với "Nguyen Van A" trong dữ liệu thử, rồi panic với khách hàng thật tên có dấu. Cách viết an toàn là `ten.chars().take(20).collect::<String>()`, hoặc cắt tới một ranh giới hợp lệ bằng `char_indices().nth(20)`.
:::

Với `str`, `char_indices()` cho vị trí byte và giá trị Unicode scalar (`char`); `s.get(..3)` trả `None` thay vì panic nếu byte 3 không nằm ở ranh giới hợp lệ. `split_whitespace()` và `split(',')` trả về các đoạn chuỗi, không phải chỉ số. Một chữ nhìn thấy có thể gồm nhiều `char`: “ệ” có thể được biểu diễn bằng một scalar hoặc bằng `e` kèm hai dấu kết hợp. Nếu cần đếm ký tự theo cách người dùng nhìn thấy, hãy tách theo cụm tự vị (*grapheme cluster*), chẳng hạn bằng `unicode-segmentation`; nếu cần so sánh các dạng tương đương, cân nhắc chuẩn hóa Unicode.

## Góc chuyên sâu: vì sao quy tắc mượn giúp Rust nhanh hơn C

Bạn có thể nghĩ rằng mọi quy tắc an toàn đều phải trả giá bằng hiệu năng. Quy tắc mượn là một ngoại lệ thú vị: nó giúp chương trình **nhanh hơn**.

Trong C, khi một hàm nhận hai con trỏ `int* a, int* b`, trình biên dịch phải giả định rằng chúng **có thể trỏ cùng một chỗ** (hiện tượng *aliasing*). Hệ quả là sau mỗi lần ghi vào `*a`, nó phải đọc lại `*b` từ bộ nhớ thay vì giữ giá trị trong thanh ghi, và nhiều tối ưu như vector hóa bị chặn. C99 có từ khóa `restrict` để lập trình viên hứa "hai con trỏ này không trùng nhau", nhưng hiếm ai dùng, và nếu hứa sai thì đó là hành vi không xác định.

Trong Rust, một `&mut T` **đảm bảo** không có tham chiếu nào khác tới cùng dữ liệu — trình biên dịch đã chứng minh điều đó. Rust truyền thông tin này (thuộc tính `noalias`) xuống LLVM ở *mọi* tham chiếu độc quyền. Thực tế, khi Rust bắt đầu bật `noalias` một cách toàn diện, nhóm phát triển đã phát hiện ra vài lỗi trong chính LLVM — vì chưa có ngôn ngữ nào dùng thông tin này nhiều đến thế.

An toàn và tốc độ, ở đây, là cùng một tính chất nhìn từ hai phía.

## Lỗi thường gặp

- **`E0502: cannot borrow as mutable because it is also borrowed as immutable`.** Tách phần đọc và phần ghi thành hai bước; hoặc giữ chỉ số thay vì giữ tham chiếu.
- **`E0499: cannot borrow as mutable more than once`** khi muốn sửa hai phần tử của cùng một vector. Dùng `split_at_mut`, `get_disjoint_mut([i, j])`, hoặc `swap(i, j)`.
- **Trả về tham chiếu tới biến cục bộ** (`fn tao() -> &String`). Lỗi `E0106` hoặc `E0515`: biến cục bộ bị hủy khi hàm kết thúc, tham chiếu sẽ treo. Hãy trả về giá trị sở hữu (`String`).
- **Cắt chuỗi `&s[..n]` với `n` không nằm ở ranh giới ký tự.** Panic. Dùng `char_indices()` hoặc các hàm `split`, `find`.
- **Dùng `&String` và `&Vec<T>` trong tham số hàm.** Không sai, nhưng hạn chế người gọi. Dùng `&str` và `&[T]`.

## Bài tập

1. Viết `fn dem_nguyen_am(s: &str) -> usize` đếm nguyên âm tiếng Việt, kể cả có dấu. (Gợi ý: tạo một chuỗi chứa mọi nguyên âm có dấu, rồi dùng `contains` trên từng `char`.)
2. Viết `fn hoan_doi_dau_cuoi(v: &mut [i32])` mà không dùng `swap`. (Gợi ý: `split_first_mut`, rồi `split_last_mut` trên phần còn lại.)
3. Dùng `array_windows::<2>()` viết hàm kiểm tra một slice có tăng dần không.
4. Viết `fn tu_dai_nhat(s: &str) -> &str` trả về một slice của chính chuỗi đầu vào, không cấp phát chuỗi mới.
5. Thử viết lại đoạn C++ iterator invalidation ở đầu chương bằng Rust theo đúng cách viết C++. Đọc thông báo lỗi và sửa theo hai cách khác nhau.

## Lời giải tham khảo

{{bin:chapter-05/loi_giai_ch05}}

{{out:chapter-05/loi_giai_ch05}}

- **Bài 1.** Danh sách nguyên âm dài nhưng rõ ràng. Nó giả định chuỗi ở dạng dựng sẵn (NFC), nơi "ệ" là một `char`. Với dữ liệu từ macOS hoặc từ nguồn lạ, hãy chuẩn hóa trước.
- **Bài 2.** `split_first_mut` trả về hai tham chiếu độc quyền không chồng nhau. Đó là lý do trình biên dịch chấp nhận hai `&mut` vào cùng một mảng.
- **Bài 4.** Kiểu trả về `&str` nói rằng kết quả trỏ *vào chính chuỗi đầu vào*. Chương 10 sẽ đặt tên cho mối liên hệ đó.
- **Bài 5.** Cách một: gom vào vector mới rồi `extend`. Cách hai: chốt độ dài ban đầu, `for i in 0..v.len() { let x = v[i]; v.push(x * 10); }`. Cách hai hợp lệ vì `0..v.len()` được tính một lần, và `v[i]` là `i32` được chép ra nên không còn mượn gì khi `push` chạy.

## Tóm tắt

- Tham chiếu cho phép dùng giá trị mà không lấy quyền sở hữu. Tham chiếu luôn hợp lệ: không null, không treo.
- `&T` là tham chiếu chia sẻ, `&mut T` là tham chiếu độc quyền. Không bao giờ vừa có người đọc vừa có người ghi cùng lúc — điều này loại bỏ iterator invalidation và data race ngay lúc biên dịch.
- Phạm vi mượn kéo dài đến lần dùng cuối cùng (NLL), không phải đến cuối khối.
- Slice là con trỏ cộng độ dài, nhìn vào dữ liệu không sở hữu. Trong tham số hàm, ưu tiên `&str` và `&[T]`.
- Chuỗi Rust là UTF-8; cắt theo chỉ số byte có thể panic với tiếng Việt. Hãy dùng các phương thức hiểu ký tự.

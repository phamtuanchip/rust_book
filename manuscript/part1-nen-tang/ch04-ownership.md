---
chapter: 4
title: "Ownership — quyền sở hữu"
part: 1
code: code/chapter-04
summary: "Mỗi giá trị có đúng một chủ. Từ quy tắc ấy, Rust bỏ được cả free() lẫn bộ thu gom rác."
---

# Chương 4. Ownership — quyền sở hữu

## Mục tiêu

Nếu cả cuốn sách chỉ được giữ lại một chương, đó sẽ là chương này. Ownership là ý tưởng khiến Rust khác với mọi ngôn ngữ phổ biến trước nó, và là lý do Rust có thể an toàn mà không cần bộ thu gom rác. Đọc xong chương, bạn sẽ:

- hiểu stack và heap, và vì sao "ai giải phóng vùng nhớ heap" là một trong những câu hỏi khó nhất của lập trình;
- thuộc ba quy tắc ownership, và phân biệt rõ ba thao tác **move**, **copy**, **clone**;
- hiểu `Drop` và RAII: tài nguyên được giải phóng đúng lúc, tự động, tất định — không chỉ bộ nhớ mà cả file, kết nối mạng, khóa.

Chương này có thể khiến bạn khó chịu một chút, vì nó yêu cầu thay đổi một thói quen tư duy đã có từ lâu. Đó là điều bình thường. Gần như mọi lập trình viên Rust đều trải qua giai đoạn "đánh nhau với borrow checker" trong vài tuần đầu, rồi một ngày nhận ra mình đã nghĩ theo cách của Rust mà không cần cố gắng.

## Câu chuyện: dòng log "double free"

Hãy nhớ lại dòng log đã đánh thức Minh lúc hai giờ sáng:

```text
card_parser: double free or corruption (fasttop)
```

Khi đọc lại toàn bộ mã nguồn C của thư viện thẻ, chị Lan phát hiện ngoài lỗi tràn bộ đệm, còn một lỗi khác âm thầm hơn. Một hàm phân tích nhận vào con trỏ tới bộ đệm dữ liệu, và ở một nhánh xử lý lỗi hiếm khi chạy tới, nó gọi `free()` trên bộ đệm đó. Hàm gọi nó, không biết điều này, cũng gọi `free()` trên cùng bộ đệm khi kết thúc. Hai lần giải phóng cùng một vùng nhớ.

— Vấn đề là gì? — chị Lan hỏi cả nhóm. — Là không có ai biết rõ *ai* sở hữu bộ đệm này. Hàm gọi nghĩ là nó. Hàm được gọi cũng nghĩ là nó. Tài liệu không nói. Code không nói. Chỉ có người viết ban đầu biết, và anh ấy nghỉ việc năm năm rồi.

Mọi chương trình dùng bộ nhớ động đều phải trả lời câu hỏi đó: **ai giải phóng vùng nhớ này, và khi nào?** Các ngôn ngữ trả lời theo ba cách:

- **C trả lời:** *lập trình viên, bằng `free()`*. Quên gọi thì rò rỉ bộ nhớ. Gọi hai lần thì double free. Gọi quá sớm thì use-after-free. Trình biên dịch không giúp gì.
- **Java, Go, Python trả lời:** *bộ thu gom rác, khi nào nó thấy cần*. An toàn, nhưng bạn không biết chính xác khi nào bộ nhớ được giải phóng, và phải trả giá bằng CPU và bộ nhớ cho việc theo dõi.
- **Rust trả lời:** *chủ sở hữu, đúng vào lúc chủ sở hữu ra khỏi phạm vi*. Và trình biên dịch kiểm tra rằng mỗi giá trị luôn có **đúng một** chủ.

Câu trả lời thứ ba nghe đơn giản đến mức khó tin là nó hiệu quả. Phần còn lại của chương sẽ thuyết phục bạn.

## Kiến thức

### 1. Stack và heap

Để hiểu ownership, bạn cần hiểu hai vùng nhớ mà chương trình dùng.

**Stack** (ngăn xếp) hoạt động như một chồng đĩa: đặt đĩa mới lên trên cùng, lấy đĩa ra cũng từ trên cùng. Mỗi khi gọi một hàm, một "khung" chứa các biến cục bộ của hàm được đặt lên stack; khi hàm trả về, khung đó bị lấy đi. Cấp phát trên stack cực nhanh — chỉ là dịch một con trỏ — và giải phóng tự động. Nhưng có một điều kiện: kích thước mỗi biến phải biết trước lúc biên dịch. Số nguyên, số thực, `bool`, mảng có kích thước cố định và struct chứa những thứ đó đều nằm trên stack.

**Heap** (vùng nhớ động) dành cho dữ liệu có kích thước chỉ biết lúc chạy, hoặc cần sống lâu hơn hàm tạo ra nó. Khi bạn cần một vùng nhớ trên heap, bộ cấp phát phải tìm một chỗ trống đủ lớn, đánh dấu nó đã dùng và trả về địa chỉ. Chậm hơn stack, và quan trọng nhất: **phải có ai đó giải phóng nó**.

Một `String` trong Rust là sự kết hợp của cả hai. Trên stack là một cấu trúc nhỏ gồm ba trường — con trỏ tới heap, độ dài hiện tại, dung lượng đã cấp phát — tổng cộng 24 byte trên máy 64 bit. Trên heap là mảng byte chứa nội dung chuỗi thật. `Vec<T>` và `Box<T>` cũng theo mô hình này.

{{fig:ch04-stack-heap}}

Câu hỏi "ai giải phóng" chính là câu hỏi: khi phần stack biến mất, ai sẽ giải phóng phần heap?

### 2. Ba quy tắc

Toàn bộ hệ thống ownership của Rust dựa trên ba quy tắc:

1. Mỗi giá trị có **một biến chủ sở hữu** (*owner*).
2. Tại mỗi thời điểm chỉ có **một** owner.
3. Khi owner ra khỏi phạm vi (*scope*), giá trị bị **drop** — hủy và giải phóng mọi tài nguyên nó giữ.

Một cách hình dung: hãy nghĩ về một mảnh đất và cuốn sổ đỏ. Mảnh đất chỉ có một sổ đỏ đứng tên một người. Bạn có thể **chuyển nhượng** mảnh đất cho người khác — khi đó sổ đỏ sang tên, và bạn không còn quyền gì với mảnh đất nữa. Bạn có thể **cho thuê** hay **cho mượn** — người khác được dùng, nhưng bạn vẫn là chủ (đó là chủ đề của chương 5). Và không bao giờ có chuyện hai người cùng cầm sổ đỏ của một mảnh đất, rồi cả hai cùng đem đi bán.

Double free trong thư viện thẻ chính là tình huống "hai người cùng nghĩ mình cầm sổ đỏ". Rust làm cho tình huống đó không thể biên dịch được.

### 3. Move: chuyển quyền, không sao chép

{{bin:chapter-04/ownership_move}}

{{out:chapter-04/ownership_move}}

Hãy tập trung vào dòng `let s2 = s1;`.

Trong nhiều ngôn ngữ, dòng này có nghĩa là "sao chép". Nhưng sao chép cái gì? Rust chỉ sao chép ba trường trên stack — con trỏ, độ dài, dung lượng. Nó **không** sao chép dữ liệu trên heap, vì việc đó có thể tốn kém tùy ý (một chuỗi vài megabyte chẳng hạn). Sau phép gán, cả `s1` và `s2` đều chứa con trỏ trỏ tới cùng một vùng heap.

Nếu Rust dừng ở đó, ta có đúng lỗi của thư viện thẻ: khi `s1` và `s2` ra khỏi phạm vi, cả hai sẽ cùng giải phóng một vùng heap. Double free.

Lời giải của Rust: sau phép gán, **`s1` không còn hợp lệ nữa**. Quyền sở hữu đã được *chuyển* (move) sang `s2`. Nếu bạn cố dùng `s1` — bỏ comment dòng `println!("{s1}")` — trình biên dịch báo:

```text
error[E0382]: borrow of moved value: `s1`
  |     let s1 = String::from("xin chao");
  |         -- move occurs because `s1` has type `String`, which does not implement the `Copy` trait
  |     let s2 = s1;
  |              -- value moved here
  |     println!("{s1}");
  |               ^^^^ value borrowed here after move
```

Chỉ có `s2` giải phóng vùng heap khi ra khỏi phạm vi. Một chủ, một lần giải phóng.

{{fig:ch04-move}}

Truyền giá trị vào hàm cũng là move. Khi gọi `lay_quyen(s2)`, quyền sở hữu chuyển vào tham số `s` của hàm. Khi hàm kết thúc, `s` ra khỏi phạm vi và chuỗi bị giải phóng ngay trong hàm. Sau dòng đó, `s2` ở `main` không còn dùng được. Ngược lại, trả về giá trị từ hàm cũng là move: hàm `tra_lai` nhận quyền sở hữu, sửa chuỗi, rồi trả quyền sở hữu lại cho người gọi.

Nhìn chữ ký hàm là biết số phận của đối số, không cần đọc thân hàm:

```rust
fn dem(s: &String) -> usize;      // mượn: gọi xong, chuỗi vẫn là của bạn
fn them(s: &mut String);          // mượn để sửa: chuỗi vẫn là của bạn, nội dung có thể khác
fn luu(s: String);                // nhận hẳn: gọi xong, bạn không còn chuỗi nữa
```

:::thuc-te Ba câu hỏi chị Lan từng phải tra trong mã nguồn C
*Ai giải phóng bộ đệm này? Hàm kia có giữ lại con trỏ không? Gọi xong tôi còn dùng được không?* Trong C, câu trả lời nằm trong comment nếu may mắn. Trong Rust, cả ba câu trả lời nằm trong kiểu của tham số, và trình biên dịch kiểm tra rằng không ai nói dối.
:::

Nếu mỗi lần muốn một hàm đọc dữ liệu, bạn phải chuyển quyền vào rồi nhận lại, thì code sẽ rất mệt mỏi. Đó là lý do chương 5 giới thiệu *borrowing* — cho mượn mà không chuyển quyền. Nhưng trước hết, bạn cần hiểu move, vì nó là nền móng.

**Copy: những kiểu đủ nhỏ để sao chép.** Bạn để ý rằng `let b = a;` với `a = 42` thì `a` vẫn dùng được. Vì sao? Vì số nguyên nằm hoàn toàn trên stack và không quản lý tài nguyên nào trên heap. Sao chép 4 byte rẻ như move, và không có rủi ro double free. Những kiểu như vậy được đánh dấu bằng trait `Copy`: các kiểu số, `bool`, `char`, tham chiếu chỉ đọc `&T`, và tuple hay mảng chỉ chứa các kiểu `Copy`. Với chúng, phép gán là sao chép bit, và biến cũ vẫn dùng được.

Một kiểu không thể vừa là `Copy` vừa có logic giải phóng tài nguyên. Điều này hợp lý: nếu một kiểu cần dọn dẹp khi bị hủy, thì việc sao chép nó một cách âm thầm sẽ dẫn tới dọn dẹp hai lần.

**Clone: sao chép sâu, phải viết rõ ràng.** Khi bạn thật sự muốn hai bản độc lập của một `String` hay `Vec`, hãy gọi `.clone()`. Phép clone cấp phát một vùng heap mới và chép toàn bộ dữ liệu sang. Rust bắt bạn viết `.clone()` một cách tường minh để chi phí ấy *hiện ra trong code*. Khi review, mỗi `.clone()` là một câu hỏi: "chỗ này có thật sự cần sao chép không?"

So sánh với C++, nơi `std::string s2 = s1;` âm thầm sao chép toàn bộ chuỗi, và người đọc code phải tự biết điều đó. Hoặc với Java, nơi `String s2 = s1;` chỉ sao chép tham chiếu, và cả hai biến cùng trỏ tới một đối tượng mà GC sẽ dọn sau. Rust chọn cách thứ ba: mặc định là move (rẻ và an toàn), sao chép sâu phải xin phép.

{{fig:ch04-move-copy-clone}}

### 4. Drop và RAII

{{bin:chapter-04/ownership_drop}}

{{out:chapter-04/ownership_drop}}

Ví dụ này định nghĩa một kiểu `TaiNguyen` và triển khai trait `Drop` cho nó. `Drop` có một phương thức duy nhất, `drop`, được Rust tự động gọi khi giá trị bị hủy. Ở đây nó chỉ in ra một dòng để ta quan sát thứ tự. Hãy dự đoán thứ tự in trước khi đọc giải thích.

**Thứ tự ngược với khai báo.** Trong khối bên trong, `_b` được khai báo trước `_c`, nhưng khi khối kết thúc, `C` bị drop trước `B`. Rust hủy các biến theo thứ tự **ngược** với thứ tự khai báo, giống destructor trong C++. Lý do: những thứ được tạo sau có thể phụ thuộc vào những thứ được tạo trước (ví dụ một transaction phụ thuộc vào connection), nên phải được hủy trước.

**Hủy sớm bằng `drop`.** `drop(d)` hủy `d` ngay lập tức, không đợi đến cuối phạm vi. Điều thú vị là hàm `drop` trong thư viện chuẩn được định nghĩa đúng như thế này:

```rust
pub fn drop<T>(_x: T) {}
```

Một hàm rỗng! Nó nhận quyền sở hữu tham số, và khi hàm kết thúc, tham số ra khỏi phạm vi và bị hủy. Không có phép màu nào — chỉ là ba quy tắc ownership áp dụng nhất quán.

**Giá trị tạm thời.** Dòng `let dau = v.into_iter().next();` đáng xem kỹ. `into_iter()` *tiêu thụ* vector `v` — chuyển quyền sở hữu mọi phần tử vào một iterator. `.next()` lấy phần tử đầu tiên (`v0`) ra và chuyển quyền cho `dau`. Iterator, vẫn còn giữ `v1`, là một giá trị tạm thời không được gán cho biến nào, nên nó bị hủy ngay khi câu lệnh kết thúc — kéo theo `v1`. Đó là lý do "drop v1" được in ra *trước* "con giu: v0".

**Cuối `main`.** `dau` (chứa `v0`) và `_a` bị hủy theo thứ tự ngược khai báo.

**RAII** — viết tắt của *Resource Acquisition Is Initialization*, một cái tên khó hiểu từ thế giới C++ — là ý tưởng gắn vòng đời của tài nguyên với vòng đời của biến. Trong Rust, điều này không chỉ áp dụng cho bộ nhớ:

- Một `File` tự đóng khi bị drop.
- Một `MutexGuard` (chương 15) tự mở khóa khi bị drop.
- Một kết nối cơ sở dữ liệu từ pool tự trả về pool khi bị drop.
- Một transaction có thể tự rollback nếu bị drop mà chưa commit.

Không cần `try/finally` như Java, không cần `defer` như Go, không cần `with` như Python. Và quan trọng hơn: **không thể quên**. Trong Go, nếu bạn quên viết `defer f.Close()`, file sẽ mở mãi cho đến khi GC chạy (và có thể không bao giờ). Trong Rust, file đóng khi biến ra khỏi phạm vi, dù hàm kết thúc bình thường, trả về sớm, hay thoát vì lỗi.

Khác biệt với GC cũng rất quan trọng. Với GC, bạn không biết *khi nào* tài nguyên được giải phóng. Với Rust, bạn biết chính xác: ở dấu `}` đóng phạm vi của chủ sở hữu. Tính *tất định* này là lý do Rust phù hợp với những hệ thống cần độ trễ ổn định — như dịch vụ mà nhóm của Minh sẽ viết lại ở Phần 3.

{{fig:ch04-raii}}

:::can-than `let _ = ...` không giữ giá trị
Viết `let _ = mo_khoa();` thì kết quả bị drop *ngay lập tức*, vì `_` không phải là một biến. Khóa vừa lấy đã được trả. Viết `let _khoa = mo_khoa();` thì giá trị sống tới hết phạm vi. Một dấu gạch dưới khác nhau hoàn toàn với một cái tên bắt đầu bằng gạch dưới.
:::

### 5. Chọn kiểu tham số

Bạn chưa học `&T` kỹ, nhưng đã đủ để có một thói quen tốt: bắt đầu bằng mượn, chỉ nhận quyền sở hữu khi hàm thật sự cần *giữ lại* giá trị.

{{fig:ch04-quyet-dinh}}

Khi thấy mình định viết `.clone()` để gọi một hàm, hãy xem lại chữ ký của hàm đó trước. Rất thường, lỗi nằm ở chỗ hàm đòi `String` trong khi nó chỉ đọc.

## Góc chuyên sâu: move có tốn gì không?

Một câu hỏi tự nhiên: nếu mỗi phép gán là một move, liệu có tốn kém không?

Về mặt máy, move là một phép `memcpy` phần nằm trên stack — với `String` là 24 byte, ba lệnh sao chép. Trong phần lớn trường hợp, trình tối ưu loại bỏ luôn phép sao chép này bằng cách ghi thẳng giá trị vào vị trí đích ngay từ đầu.

Điều quan trọng hơn là những gì **không** có: không có bộ đếm tham chiếu, không có cờ "đã bị move" kiểm tra lúc chạy, không có GC theo dõi. Trình biên dịch theo dõi trạng thái move của từng biến hoàn toàn lúc biên dịch. Trường hợp duy nhất cần thông tin lúc chạy là khi một biến *có thể* đã bị move tùy vào nhánh `if` nào được chạy; khi đó trình biên dịch tự thêm một "drop flag" — một byte trên stack — để biết có cần gọi `drop` ở cuối phạm vi hay không.

So với C++: `std::move` trong C++ không thực sự di chuyển gì; nó chỉ cho phép move constructor chạy, và để lại đối tượng cũ ở trạng thái "hợp lệ nhưng không xác định". Destructor của đối tượng cũ *vẫn chạy*, và bạn vẫn có thể (vô tình) dùng nó. Rust thì cấm hẳn việc dùng biến đã bị move, và không chạy destructor cho nó. Đơn giản hơn, và an toàn hơn.

## Lỗi thường gặp

- **Dùng biến sau khi đã truyền vào hàm theo giá trị.** Lỗi `E0382`. Hãy truyền tham chiếu `&x` (chương 5) nếu hàm chỉ cần đọc, hoặc thiết kế hàm trả lại quyền sở hữu.
- **Move ra khỏi vector bằng chỉ số.** `let s = v[0];` với `v: Vec<String>` báo lỗi `cannot move out of index`. Vector vẫn sở hữu phần tử, và không thể để lại một "lỗ hổng" ở vị trí 0. Hãy dùng `&v[0]` để mượn, `v[0].clone()` để sao chép, `v.swap_remove(0)` hoặc `v.remove(0)` để lấy hẳn ra, hoặc `std::mem::take(&mut v[0])` để lấy ra và để lại một chuỗi rỗng.
- **Rải `.clone()` khắp nơi để "cho qua" borrow checker.** Code sẽ biên dịch, nhưng mỗi clone trong vòng lặp nóng là một lần cấp phát heap. Đây là dấu hiệu phổ biến nhất của code Rust do người mới hoặc AI viết. Khi thấy mình viết `.clone()`, hãy tự hỏi: hàm này có thật sự cần sở hữu dữ liệu, hay chỉ cần mượn?

## Bài tập

1. Viết struct `TepTam(String)` có `Drop` in ra "xoa tep <tên>". Tạo ba tệp trong các phạm vi lồng nhau. Dự đoán thứ tự in trước khi chạy, rồi kiểm tra.
2. Giải thích vì sao đoạn `let a = [String::new(), String::new()]; let b = a; println!("{:?}", a);` báo lỗi, còn nếu thay bằng `[0; 2]` thì không.
3. Viết hàm `fn noi(a: String, b: &str) -> String` nối hai chuỗi mà **không** cấp phát thêm khi `a` còn đủ dung lượng. Gợi ý: hàm nhận quyền sở hữu `a`, nên nó có thể sửa `a` tại chỗ.
4. Viết lại bằng Rust tình huống double free của thư viện thẻ: một hàm `phan_tich(bo_dem: Vec<u8>)` và người gọi cùng muốn "giải phóng" bộ đệm. Trình biên dịch nói gì?

## Lời giải tham khảo

{{bin:chapter-04/loi_giai_ch04}}

{{out:chapter-04/loi_giai_ch04}}

- **Bài 1.** Tệp ở phạm vi trong cùng bị xóa trước, và trong cùng một phạm vi thì khai báo sau bị xóa trước.
- **Bài 2.** Mảng chỉ là `Copy` khi phần tử của nó là `Copy`. `String` quản lý vùng heap nên không phải, và `let b = a` chuyển cả mảng đi.
- **Bài 3.** Con trỏ trước và sau khi nối bằng nhau: không có cấp phát mới. Nếu hàm nhận `&str` cho cả hai, nó *buộc* phải cấp phát.
- **Bài 4.** Đây chính là lỗi của thư viện thẻ. `phan_tich(bo_dem)` chuyển quyền vào hàm, nên dòng `drop(bo_dem)` của người gọi bị từ chối với `E0382: use of moved value`. Muốn người gọi giữ quyền, đổi tham số thành `&[u8]`, và khi đó *hàm* không thể giải phóng nữa. Cả hai thiết kế đều đúng; chỉ có thiết kế mập mờ là không viết được.

## Tóm tắt

- Mỗi giá trị có đúng một owner; owner ra khỏi phạm vi thì giá trị bị drop. Ba quy tắc này loại bỏ double free và rò rỉ thông thường ngay lúc biên dịch.
- Gán hoặc truyền một kiểu không phải `Copy` là **move**: quyền sở hữu chuyển đi, biến cũ không dùng được nữa. Kiểu `Copy` nhỏ thì được sao chép bit. Sao chép sâu phải viết `.clone()` rõ ràng.
- RAII qua trait `Drop` quản lý mọi loại tài nguyên — bộ nhớ, file, khóa, kết nối — một cách tự động, tất định, không thể quên, không cần GC.
- Move gần như không tốn gì lúc chạy: mọi kiểm tra đều diễn ra lúc biên dịch.

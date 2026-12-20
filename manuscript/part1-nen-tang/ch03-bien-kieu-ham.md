---
chapter: 3
title: "Biến, kiểu dữ liệu, hàm và luồng điều khiển"
part: 1
code: code/chapter-03
summary: "Không chuyển kiểu ngầm, không tràn số âm thầm. Những lựa chọn nhỏ từng làm nổ một tên lửa và làm lệch một báo cáo đối soát."
---

# Chương 3. Biến, kiểu dữ liệu, hàm và luồng điều khiển

## Mục tiêu

Mọi ngôn ngữ đều có biến, kiểu, hàm, `if` và vòng lặp, nên rất dễ đọc lướt chương này với suy nghĩ "cái này mình biết rồi". Đừng vội. Ngay ở những khái niệm cơ bản nhất, Rust đã có những lựa chọn thiết kế khác với C, Go hay Python — và mỗi lựa chọn đều có lý do. Đọc xong chương, bạn sẽ:

- khai báo biến bất biến và khả biến, hiểu *shadowing* và vì sao nó hữu ích;
- nắm các kiểu số, logic, ký tự, tuple và mảng — và vì sao Rust không bao giờ tự chuyển đổi giữa chúng;
- xử lý tràn số theo đúng ý nghĩa nghiệp vụ, chuyển kiểu an toàn;
- viết hàm, và dùng `if`, `loop`, `while`, `for`, `match` như những **biểu thức** trả về giá trị.

## Câu chuyện: 37 giây và một phép chuyển kiểu

Ngày 4/6/1996, tên lửa Ariane 5 của Cơ quan Vũ trụ châu Âu cất cánh lần đầu tiên từ Guiana thuộc Pháp. Ba mươi bảy giây sau, nó lệch khỏi quỹ đạo, vỡ tung và tự hủy. Mười năm phát triển, hàng tỉ đô la, và bốn vệ tinh khoa học tan thành mây khói.

Báo cáo điều tra chỉ ra nguyên nhân: phần mềm dẫn đường, được dùng lại từ tên lửa Ariane 4, chuyển một giá trị số thực 64 bit — vận tốc ngang — sang số nguyên có dấu 16 bit. Ariane 5 bay nhanh hơn Ariane 4 nhiều, giá trị vượt quá 32 767, phép chuyển bị tràn. Hệ thống dẫn đường báo lỗi, hệ thống dự phòng chạy cùng phần mềm và báo cùng lỗi, và máy tính điều khiển hiểu dữ liệu chẩn đoán là dữ liệu bay.

Minh kể câu chuyện này trong buổi chia sẻ nội bộ đầu tiên về Rust, rồi chuyển sang một câu chuyện gần hơn nhiều. Năm ngoái, một dịch vụ đối soát của công ty dùng kiểu `int32` để cộng tổng giá trị giao dịch trong ngày của một đối tác lớn, tính bằng đồng. 2,1 tỉ đồng là giới hạn của `int32`. Đến ngày đối tác chạy khuyến mãi lớn, con số vượt ngưỡng, quay vòng thành số âm, và báo cáo đối soát cho ra một con số âm hàng tỉ đồng. Không ai mất tiền, nhưng ba người mất một cuối tuần để tìm ra lỗi.

— Rust không ngăn được mọi lỗi kiểu này, — Minh nói. — Nhưng nó *buộc* mình phải nói rõ ý định. Không có chuyển đổi kiểu ngầm. Phép cộng có thể tràn thì mình phải chọn: báo lỗi, quay vòng, hay dừng ở giá trị biên. Không có chuyện "trình biên dịch tự quyết định".

## Kiến thức

### 1. Biến: bất biến là mặc định

Chương 1 (mục 10 và 11) đã giới thiệu `let`, `mut`, phạm vi khối, shadowing, `const`/`static` và cách viết hàm, kèm các lỗi biên dịch thường gặp. Mục này và mục 4 nhắc lại ngắn để làm nền cho phần kiểu dữ liệu.

```rust
let x = 5;          // bất biến
let mut y = 5;      // khả biến
y += 1;             // được
// x += 1;          // lỗi biên dịch: cannot assign twice to immutable variable
```

Trong hầu hết ngôn ngữ phổ biến, biến mặc định là thay đổi được, và bạn phải thêm `const` hay `final` để cấm. Rust làm ngược lại: biến mặc định **không** thay đổi được, và bạn phải viết `mut` để cho phép.

Lựa chọn này nghe như chuyện vặt, nhưng nó thay đổi cách bạn đọc code. Khi thấy `let tong = ...;` trong một hàm dài, bạn biết chắc `tong` sẽ giữ nguyên giá trị đó đến hết hàm. Khi thấy `let mut tong`, bạn biết phải để ý — giá trị sẽ thay đổi ở đâu đó. Chữ `mut` là một tín hiệu cho người đọc, và cho cả trình biên dịch: nếu bạn khai báo `mut` mà không bao giờ thay đổi, Rust sẽ cảnh báo.

Ngoài `let`, Rust còn có hai cách khai báo giá trị cố định:

- `const MAX_GIAO_DICH: u32 = 10_000;` — **hằng** được tính lúc biên dịch, phải ghi rõ kiểu, có thể khai báo ở bất kỳ đâu kể cả ngoài hàm. Trình biên dịch chép giá trị vào mọi chỗ dùng.
- `static PHIEN_BAN: &str = "1.0";` — một giá trị nằm ở **một địa chỉ cố định** suốt vòng đời chương trình. Dùng khi bạn thật sự cần một vùng nhớ duy nhất, ví dụ một bộ đếm toàn cục (chương 15).

**Shadowing** là một nét đặc biệt khác. Bạn có thể khai báo lại một biến cùng tên bằng `let`:

```rust
let dau_vao = "  42  ";
let dau_vao = dau_vao.trim();             // &str
let dau_vao: u32 = dau_vao.parse()?;      // u32 — đổi cả kiểu
```

Mỗi dòng tạo ra một biến **mới**, che biến cũ. Điều này khác hẳn `mut`: biến mới có thể có kiểu khác, và mỗi biến vẫn bất biến. Shadowing rất tự nhiên khi bạn biến đổi dữ liệu qua nhiều bước, mà không phải đặt những cái tên gượng ép như `dau_vao_str`, `dau_vao_trimmed`, `dau_vao_so`.

:::hoi Shadowing khác `mut` ở điểm nào, nếu cả hai đều "đổi giá trị"?
Với `mut`, có *một* ô nhớ và nội dung của nó bị thay. Kiểu không đổi được, và mọi tham chiếu tới ô đó đều liên quan. Với shadowing, có *hai* biến. Biến cũ vẫn còn nguyên, chỉ là tên của nó bị che. Vì thế trong ví dụ, biến thứ hai (`&str`) vẫn đang trỏ vào chuỗi của biến thứ nhất, và điều đó hoàn toàn hợp lệ.
:::

### 2. Kiểu vô hướng: mọi thứ đều có kích thước rõ ràng

| Loại | Kiểu |
|---|---|
| Nguyên có dấu | `i8 i16 i32 i64 i128 isize` |
| Nguyên không dấu | `u8 u16 u32 u64 u128 usize` |
| Số thực | `f32 f64` (IEEE 754) |
| Logic | `bool` |
| Ký tự | `char` — 4 byte, một Unicode scalar value (không phải một byte!) |

Trong C, `int` có thể là 16, 32 hay 64 bit tùy máy và tùy trình biên dịch; `long` trên Windows 64 bit là 32 bit, trên Linux 64 bit là 64 bit. Rust loại bỏ hoàn toàn sự mơ hồ đó: `i32` luôn là số nguyên có dấu 32 bit, ở mọi nơi.

Hai kiểu đặc biệt là `isize` và `usize`, có kích thước bằng con trỏ của máy — 8 byte trên máy 64 bit. `usize` là kiểu Rust dùng cho mọi chỉ số mảng và độ dài, vì nó luôn đủ lớn để đánh số mọi byte trong bộ nhớ.

Khi bạn không ghi kiểu, số nguyên mặc định là `i32` và số thực mặc định là `f64`. Bạn có thể viết số theo nhiều cách: `1_000_000` (dấu gạch dưới chỉ để dễ đọc), `0xff` (thập lục phân), `0b1010` (nhị phân), `0o777` (bát phân), `b'A'` (giá trị byte của ký tự A), hoặc gắn kiểu ngay vào số như `250u8`, `2.5e-3_f64`.

Kiểu `char` của Rust đáng để ý. Nó không phải một byte như `char` trong C, mà là một **giá trị Unicode**, chiếm 4 byte. `'A'`, `'Ạ'`, `'中'` và `'🦀'` đều là `char` hợp lệ. Điều này quan trọng với tiếng Việt: chữ "Ạ" là một `char`, nhưng chiếm 3 byte khi lưu trong chuỗi UTF-8. Chương 8 sẽ quay lại chuyện này.

Giới hạn của các kiểu nguyên đáng để thuộc lòng vài con số, vì chúng xuất hiện trong mọi sự cố tràn số:

| Kiểu | Lớn nhất | Tính bằng đồng thì là |
|---|---|---|
| `i16` | 32 767 | chưa đủ một tô phở ở quán gần công ty |
| `i32` | 2 147 483 647 | 2,1 tỉ: một ngày giao dịch của đối tác lớn là vượt |
| `u32` | 4 294 967 295 | 4,3 tỉ: gấp đôi, nhưng chỉ dời ngày sập lại vài tháng |
| `i64` | khoảng 9,22 × 10¹⁸ | đủ cho mọi hệ thống thanh toán |

**Một lời khuyên cho người làm hệ thống tài chính:** đừng bao giờ dùng `f32` hay `f64` để lưu tiền. Số thực nhị phân không biểu diễn chính xác được 0,1, và `0.1 + 0.2` không bằng `0.3`. Hãy lưu tiền bằng số nguyên theo đơn vị nhỏ nhất (đồng, xu), và dùng `i64` hoặc `u64` — đủ cho hơn chín tỉ tỉ đồng.

### 3. Ví dụ: biến, kiểu, tràn số, ép kiểu

{{bin:chapter-03/bien_va_kieu}}

{{out:chapter-03/bien_va_kieu}}

Hãy đi qua từng phần của ví dụ.

**Tràn số.** `a` có kiểu `u8`, giá trị 250. Cộng thêm 10 sẽ ra 260, vượt quá giới hạn 255 của `u8`. Rust cho bạn bốn cách xử lý, và bạn phải chọn một:

- `checked_add` trả về `Option<u8>`: `Some(kết quả)` nếu không tràn, `None` nếu tràn. Bạn bắt buộc phải xử lý trường hợp `None`.
- `wrapping_add` quay vòng theo kiểu số học modulo: 260 trở thành 4.
- `saturating_add` dừng ở giá trị biên: 260 thành 255.
- `overflowing_add` trả về cả kết quả quay vòng lẫn một cờ cho biết có tràn hay không.

Lựa chọn nào đúng phụ thuộc vào **ý nghĩa nghiệp vụ**. Với số tiền, tràn số là lỗi nghiêm trọng, nên dùng `checked_add` và xử lý lỗi. Với bộ đếm vòng tròn (số thứ tự gói tin, chỉ số trong bộ đệm vòng), quay vòng chính là điều bạn muốn — dùng `wrapping_add`. Với âm lượng hay độ sáng, dừng ở mức tối đa là hợp lý — dùng `saturating_add`. Nếu dịch vụ đối soát trong câu chuyện của Minh được viết bằng Rust với `checked_add`, ngày khuyến mãi lớn sẽ cho ra một lỗi rõ ràng thay vì một con số âm vô nghĩa.

{{fig:ch03-tran-so}}

Và nếu bạn chỉ viết `a + 10` thì sao? Ở bản debug, chương trình sẽ panic với thông báo "attempt to add with overflow". Ở bản release, nó quay vòng. Mục "Góc chuyên sâu" giải thích vì sao.

**Tuple và mảng.** Tuple `(10, 2.5, 'R')` gom nhiều giá trị khác kiểu thành một, và có thể được "mở ra" thành từng biến bằng `let (n, f, ch) = diem;` — cú pháp gọi là *destructuring*. Mảng `[0u32; 5]` có kích thước cố định, biết lúc biên dịch, và mọi phần tử cùng kiểu. Truy cập ngoài biên mảng luôn bị kiểm tra: nếu chỉ số là hằng số, trình biên dịch báo lỗi; nếu là biến, chương trình panic thay vì đọc bộ nhớ rác.

**Chuyển kiểu.** Rust không bao giờ tự chuyển kiểu cho bạn, kể cả từ `u8` lên `u32` — phép chuyển an toàn tuyệt đối. Bạn có hai công cụ:

- `as` chuyển kiểu "thô": `300 as u8` cho ra 44, vì nó chỉ giữ lại 8 bit thấp. Không báo lỗi, không cảnh báo. Đây chính là loại phép chuyển đã hủy Ariane 5.
- `u8::try_from(300)` trả về `Result`: `Ok` nếu giá trị vừa, `Err` nếu không. Với mọi dữ liệu đến từ bên ngoài — người dùng, mạng, file, ngân hàng đối tác — hãy dùng `try_from`.

Quy tắc thực tế: `as` chỉ dùng khi bạn *biết chắc* giá trị vừa, và nên có comment giải thích vì sao. Clippy có lint để cảnh báo những phép `as` có thể mất dữ liệu.

{{fig:ch03-as-u8}}

:::meo Mở rộng thì dùng `from`
Khi phép chuyển không bao giờ mất dữ liệu, hãy viết `u64::from(x)` thay cho `x as u64`. Cả hai cho cùng kết quả hôm nay. Nhưng nếu ngày mai ai đó đổi `x` thành `i128`, bản `from` sẽ không biên dịch, còn bản `as` lặng lẽ cắt bớt số. Bạn vừa nhờ trình biên dịch canh giúp một giả định.
:::

**Thao tác bit mới.** `bit_width` và `isolate_highest_one` được ổn định từ **Rust 1.97**: hàm đầu cho biết cần bao nhiêu bit để biểu diễn giá trị, hàm sau chỉ giữ lại bit 1 cao nhất. 88 ở dạng nhị phân là `1011000`, cần 7 bit, và bit cao nhất có giá trị 64. Những hàm này hữu ích khi viết bộ cấp phát bộ nhớ, cấu trúc cây hay thuật toán nén.

### 4. Hàm

```rust
fn cong(a: i32, b: i32) -> i32 {
    a + b // biểu thức cuối không có `;` là giá trị trả về
}
```

Hàm được khai báo bằng `fn`. Kiểu của mọi tham số **bắt buộc** phải ghi — Rust suy luận kiểu rất mạnh bên trong thân hàm, nhưng chữ ký hàm là "hợp đồng" giữa người viết và người gọi, nên phải rõ ràng. Kiểu trả về ghi sau `->`. Nếu không ghi, hàm trả về `()` — đọc là "unit", nghĩa là "không có giá trị gì có ý nghĩa", tương tự `void` trong C.

Điểm khác biệt lớn với C và Go là ở dòng `a + b` không có dấu chấm phẩy. Rust phân biệt hai thứ:

- **Câu lệnh** (*statement*): thực hiện một hành động, kết thúc bằng `;`, không có giá trị.
- **Biểu thức** (*expression*): tính ra một giá trị.

Thân hàm là một khối, và giá trị của khối là giá trị của biểu thức cuối cùng. Vì vậy `a + b` không có `;` chính là giá trị trả về. Bạn vẫn có thể viết `return a + b;` — và nên dùng `return` khi muốn thoát sớm giữa hàm — nhưng ở dòng cuối, phong cách Rust là bỏ `return`.

Đây là lỗi mà gần như mọi người mới học Rust đều gặp: thêm dấu `;` vào dòng cuối theo thói quen, biến biểu thức thành câu lệnh, hàm trả về `()` thay vì `i32`, và trình biên dịch báo `expected i32, found ()`. May mắn là thông báo lỗi sẽ gợi ý luôn: "remove this semicolon".

{{fig:ch03-bieu-thuc}}

### 5. Luồng điều khiển cũng là biểu thức

{{bin:chapter-03/dieu_khien}}

{{out:chapter-03/dieu_khien}}

Ý tưởng "mọi thứ đều là biểu thức" mở rộng sang cả các cấu trúc điều khiển, và nó làm code gọn gàng hơn nhiều.

**`if` trả về giá trị.** `let thoi_tiet = if nhiet_do > 30 { "nong" } else { "mat" };` — không cần toán tử ba ngôi `? :` như C, và cũng không cần khai báo biến trước rồi gán trong từng nhánh. Điều kiện duy nhất: hai nhánh phải trả về cùng kiểu. Và điều kiện của `if` phải là `bool` thật sự — Rust không coi số 0 là `false` hay chuỗi rỗng là `false` như C hay Python.

**`loop` có thể trả về giá trị qua `break`.** `loop` là vòng lặp vô hạn, chỉ thoát bằng `break`. Vì nó *chắc chắn* chỉ kết thúc qua `break`, Rust cho phép `break dem;` mang theo một giá trị. Đây là cách tự nhiên để viết "lặp đến khi tìm thấy rồi trả về kết quả". `while` và `for` thì luôn trả về `()`, vì chúng có thể kết thúc mà không qua `break`.

**Nhãn vòng lặp.** Khi có hai vòng lặp lồng nhau và bạn muốn thoát cả hai từ vòng trong, C buộc bạn dùng biến cờ hoặc `goto`. Rust cho phép đặt nhãn `'ngoai:` trước vòng lặp và viết `break 'ngoai;`. Gọn và rõ ràng.

**`for` luôn duyệt qua iterator.** Rust không có vòng lặp `for (i = 0; i < n; i++)` kiểu C. Thay vào đó, `for i in 0..n` duyệt qua một *range* — từ 0 đến `n - 1`. Viết `0..=n` nếu muốn bao gồm cả `n`. Không phải tự viết điều kiện dừng nghĩa là không có lỗi lệch một (*off-by-one*) — một trong những lỗi phổ biến nhất trong lập trình.

**`match` phải phủ hết mọi trường hợp.** Hàm `phan_loai` dùng `match` để chia số nguyên thành bốn nhóm, với các *pattern* là khoảng (`i32::MIN..=-1`, `1..=9`), giá trị cụ thể (`0`) và ký tự đại diện `_` cho "mọi giá trị còn lại". Nếu bạn quên một khoảng — ví dụ bỏ nhánh `_` — trình biên dịch sẽ từ chối và liệt kê chính xác những giá trị chưa được xử lý. Tính năng này, gọi là *kiểm tra phủ hết* (*exhaustiveness checking*), là một trong những công cụ mạnh nhất của Rust. Chương 6 sẽ cho thấy vì sao.

Ba loại vòng lặp, chọn theo câu hỏi bạn đang trả lời:

| Câu hỏi | Dùng | Ví dụ |
|---|---|---|
| Với *mỗi* phần tử thì làm gì? | `for` | duyệt danh sách giao dịch |
| Làm *cho đến khi* điều kiện sai? | `while` | đọc tiếp khi bộ đệm còn dữ liệu |
| Thử đến khi *có kết quả*? | `loop` + `break gia_tri` | kết nối lại, tìm số đầu tiên thỏa mãn |

**Gán destructuring.** Trong hàm `fibonacci`, dòng `(a, b) = (b, a + b);` gán đồng thời hai biến mà không cần biến tạm. Vế phải được tính xong hoàn toàn trước khi gán, nên không có chuyện `a` bị ghi đè trước khi được dùng.

## Góc chuyên sâu: vì sao debug panic còn release thì quay vòng?

Bạn có thể thắc mắc vì sao Rust không kiểm tra tràn số ở mọi nơi, mọi lúc — chẳng phải an toàn là mục tiêu số một sao?

Câu trả lời nằm ở chi phí. Mỗi phép cộng có kiểm tra tràn cần thêm một phép so sánh và một lệnh rẽ nhánh. Trong một vòng lặp tính toán chặt, điều đó có thể làm chậm đáng kể và cản trở trình biên dịch vector hóa code. Rust chọn một điểm cân bằng:

- Ở bản **debug**, mọi phép tính đều được kiểm tra. Khi bạn chạy test, tràn số sẽ panic ngay, giúp bạn phát hiện lỗi sớm.
- Ở bản **release**, kiểm tra được bỏ đi để có tốc độ như C. Nhưng khác với C, kết quả **vẫn được định nghĩa rõ ràng**: số quay vòng theo kiểu bù hai.

Điểm cuối cùng rất quan trọng. Trong C, tràn số nguyên *có dấu* là *hành vi không xác định* (UB): trình biên dịch được phép giả định nó không bao giờ xảy ra và tối ưu dựa trên giả định đó, đôi khi xóa luôn cả đoạn code kiểm tra tràn mà bạn viết. Trong Rust, tràn số có thể cho kết quả sai, nhưng không bao giờ là UB.

Nếu bạn muốn bản release cũng kiểm tra tràn — điều nhiều dự án tài chính và bảo mật làm — chỉ cần thêm vào `Cargo.toml`:

```toml
[profile.release]
overflow-checks = true
```

Chi phí hiệu năng thực tế thường nhỏ hơn bạn nghĩ, vì phần lớn code không phải vòng lặp tính toán chặt.

## Lỗi thường gặp

- **Thêm `;` sau biểu thức cuối của hàm.** Lỗi `expected i32, found ()`. Bỏ dấu chấm phẩy.
- **So sánh `i32` với `u32`.** Rust báo lỗi kiểu thay vì tự chuyển. Chọn một kiểu chung bằng `as` hoặc `try_from`, có chủ đích.
- **Dùng `f64` làm khóa của `HashMap` hoặc so sánh bằng `==`.** Số thực không có thứ tự toàn phần vì có `NaN` (`NaN != NaN`). Dùng `total_cmp` khi cần sắp xếp, và đừng dùng số thực làm khóa.
- **Lưu tiền bằng số thực.** Dùng số nguyên theo đơn vị nhỏ nhất.
- **Nghĩ `char` là một byte.** `'Ạ'` là 4 byte khi là `char`, 3 byte trong chuỗi UTF-8.
- **Dùng `as` cho dữ liệu từ bên ngoài.** Dùng `try_from` và xử lý lỗi.

## Bài tập

1. Viết `fn giai_thua(n: u32) -> Option<u64>` dùng `checked_mul`. Tìm `n` lớn nhất mà kết quả không tràn `u64`.
2. Viết hàm chuyển nhiệt độ giữa độ C và độ F; dùng `match` trên một `char` (`'C'` hoặc `'F'`) để chọn chiều chuyển.
3. Viết FizzBuzz chỉ bằng một `match` trên tuple `(n % 3, n % 5)`.
4. Dùng `loop` và `break` có giá trị để tìm số Fibonacci đầu tiên lớn hơn một tỉ.
5. Viết hàm cộng tổng giá trị một danh sách giao dịch (tính bằng đồng, kiểu `u64`) trả về `Option<u64>`, trả `None` nếu tổng tràn. Thử với danh sách có hai giá trị `u64::MAX / 2 + 1`.

## Lời giải tham khảo

{{bin:chapter-03/loi_giai_ch03}}

{{out:chapter-03/loi_giai_ch03}}

Vài điều đáng để ý trong lời giải:

- **Bài 1.** `checked_mul` trả `Option`, và dấu `?` thoát khỏi hàm ngay khi gặp `None`. 20! là giai thừa lớn nhất vừa `u64`.
- **Bài 3.** `match` trên tuple biến bốn nhánh `if` lồng nhau thành một bảng. Thứ tự các nhánh quan trọng: `(0, 0)` phải đứng đầu.
- **Bài 5.** `try_fold` là `fold` biết dừng sớm. Với hai giá trị `u64::MAX / 2 + 1`, tổng đúng bằng `u64::MAX + 1`, vượt giới hạn một đơn vị.

## Tóm tắt

- Biến bất biến là mặc định; `mut` khi cần thay đổi; shadowing để biến đổi dữ liệu qua nhiều bước.
- Mọi kiểu số đều có kích thước rõ ràng. Không có chuyển đổi kiểu ngầm: dùng `as` khi biết chắc, `try_from` khi dữ liệu đến từ bên ngoài.
- Tràn số có bốn chiến lược — `checked`, `wrapping`, `saturating`, `overflowing` — chọn theo ý nghĩa nghiệp vụ. Tràn số trong Rust không bao giờ là UB.
- Hàm, `if`, `match` và `loop` đều là biểu thức trả về giá trị. `match` bắt buộc phủ hết mọi trường hợp.

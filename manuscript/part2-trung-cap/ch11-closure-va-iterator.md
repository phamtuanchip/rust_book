---
chapter: 11
title: "Closure và iterator"
part: 2
code: code/chapter-11
summary: "Viết ở mức "lọc, lấy, cộng" mà máy vẫn chạy như vòng lặp viết tay. Closure nhớ môi trường của nó, iterator chỉ làm việc khi có người hỏi."
---

# Chương 11. Closure và iterator

## Mục tiêu

Nếu bạn đọc code Rust do người có kinh nghiệm viết, bạn sẽ thấy rất ít vòng lặp `for` với chỉ số, và rất nhiều chuỗi `.iter().filter(...).map(...).sum()`. Đó không phải sở thích thẩm mỹ: iterator là cách viết vừa gọn hơn, vừa an toàn hơn, và thường còn *nhanh hơn* vòng lặp thủ công. Đọc xong chương này, bạn sẽ:

- viết closure và hiểu cách nó "bắt" biến từ môi trường xung quanh;
- phân biệt ba trait `Fn`, `FnMut`, `FnOnce` — và biết vì sao sự phân biệt đó quan trọng;
- dùng các iterator adaptor (`map`, `filter`, `fold`, `scan`, `zip`, `flat_map`...) thay cho vòng lặp thủ công;
- tự cài trait `Iterator` cho kiểu của mình, và hiểu vì sao iterator "lười" nhưng không tốn chi phí.

## Câu chuyện: báo cáo cuối ngày và bài kiểm tra của chị Lan

Mỗi tối, hệ thống phải tổng hợp một báo cáo: doanh thu của các giao dịch đã thanh toán thành công, khách hàng có giao dịch lớn nhất, danh sách giao dịch chưa thanh toán để nhắc nợ. Bản Go cũ là một hàm dài hai trăm dòng với năm vòng lặp, mười biến tạm, và một lỗi lệch một mà ai đó đã sửa bằng cách thêm `- 1` vào một chỗ không ai hiểu.

Vy viết lại phần đó bằng Rust trong một buổi chiều. Kết quả ngắn đến mức chị Lan nghi ngờ:

— Code ngắn thế này thì chắc chậm. Mấy cái `filter`, `map` này chẳng phải tạo ra hàng loạt mảng trung gian à? Giống stream trong Java ấy?

Vy không chắc. Cả hai cùng mở Compiler Explorer, dán đoạn code vào, bật tối ưu, và nhìn mã máy. Không có mảng trung gian nào. Không có lời gọi hàm nào. Chỉ một vòng lặp chặt, và trình biên dịch còn dùng lệnh SIMD để xử lý nhiều phần tử cùng lúc.

— Ồ, — chị Lan nói. — Vậy thì chị không còn lý do gì để viết vòng lặp tay nữa.

Đây là ý tưởng *trừu tượng không mất phí* mà chương 1 đã nhắc: bạn viết ở mức trừu tượng cao — "lọc những đơn đã trả, lấy số tiền, cộng lại" — và trình biên dịch sinh ra mã máy nhanh như thể bạn tự viết vòng lặp tối ưu bằng tay.

## Kiến thức

### 1. Closure: hàm có nhớ

Một **closure** là một hàm ẩn danh có thể "bắt" (*capture*) các biến từ môi trường nơi nó được tạo ra. Cú pháp dùng hai thanh dọc cho tham số:

```rust
let he_so = 3;
let nhan = |x| x * he_so;   // closure bắt biến he_so
println!("{}", nhan(7));     // 21
```

{{bin:chapter-11/closures}}

{{out:chapter-11/closures}}

Bên dưới, mỗi closure là một **struct ẩn danh** do trình biên dịch sinh ra, chứa các biến mà nó bắt, cộng với một phương thức để gọi. Câu hỏi thú vị là: closure bắt biến *như thế nào* — mượn để đọc, mượn để ghi, hay lấy hẳn quyền sở hữu? Rust tự động chọn cách ít xâm phạm nhất mà vẫn đủ cho những gì closure làm, và kết quả được thể hiện qua ba trait:

| Trait | Closure làm gì với biến bắt | Gọi được |
|---|---|---|
| `Fn` | Chỉ đọc (`&T`) | Nhiều lần, kể cả đồng thời |
| `FnMut` | Sửa (`&mut T`) | Nhiều lần, tuần tự |
| `FnOnce` | Tiêu thụ (move ra ngoài) | Một lần |

Hãy nhìn lại ví dụ:

- `|x| x * he_so` chỉ *đọc* `he_so`, nên nó là `Fn`. Hàm `ap_dung` nhận `F: Fn(i32) -> i32`.
- `|| dem += 1` *sửa* biến `dem`, nên nó là `FnMut`. Nó có thể được gọi nhiều lần, nhưng không thể gọi đồng thời từ hai nơi (vì cả hai sẽ cùng sửa `dem`). Hàm `goi_nhieu_lan` nhận `F: FnMut()`.
- `move || ten + " da tieu thu"` *tiêu thụ* `ten` — phép `+` trên `String` lấy quyền sở hữu vế trái. Sau lần gọi đầu, `ten` không còn nữa, nên closure chỉ gọi được một lần: `FnOnce`.

{{fig:ch11-bac-fn}}

Ba trait này xếp thành bậc: mọi `Fn` cũng là `FnMut`, mọi `FnMut` cũng là `FnOnce`. Khi bạn viết một hàm nhận closure, hãy đòi **trait yếu nhất đủ dùng**. Nếu bạn chỉ gọi closure một lần, nhận `FnOnce` — người gọi có thể truyền vào bất kỳ closure nào. Nếu bạn đòi `Fn` khi chỉ cần `FnOnce`, bạn đang vô cớ từ chối những closure tiêu thụ dữ liệu.

**Từ khóa `move`.** Mặc định, closure mượn biến. Khi bạn viết `move ||`, closure *lấy quyền sở hữu* mọi biến nó bắt (hoặc sao chép nếu biến là `Copy`). Bạn cần `move` khi closure phải sống lâu hơn phạm vi hiện tại: khi trả closure ra ngoài hàm (như `tao_bo_nhan`), khi gửi nó sang luồng khác, khi tạo task async. Không có `move`, closure trong `tao_bo_nhan` sẽ mượn tham số `k` — một biến cục bộ sẽ biến mất khi hàm kết thúc — và trình biên dịch sẽ từ chối.

{{fig:ch11-closure}}

**Hàm cũng là closure.** Một hàm bình thường như `i32::abs` có thể dùng ở bất kỳ chỗ nào cần `Fn`. Và vì mỗi closure có một kiểu ẩn danh riêng, muốn chứa nhiều closure khác nhau trong cùng một `Vec`, bạn phải đóng hộp chúng thành `Box<dyn Fn(i32) -> i32>` — như dòng `chuoi ham` trong ví dụ.

### 2. Iterator: chuỗi biến đổi lười

{{bin:chapter-11/iterators}}

{{out:chapter-11/iterators}}

**Trait `Iterator` chỉ cần một phương thức.** Định nghĩa cốt lõi của nó rất ngắn:

```rust
trait Iterator {
    type Item;
    fn next(&mut self) -> Option<Self::Item>;
    // ... hơn 70 phương thức mặc định dựa trên next
}
```

Mỗi lần gọi `next()`, iterator trả về `Some(phần_tử_tiếp_theo)`, hoặc `None` khi đã hết. Mọi thứ khác — `map`, `filter`, `sum`, `count`, `max`, `zip`, và hàng chục phương thức nữa — đều được cài mặc định dựa trên `next`. Hãy nhìn `Collatz` trong ví dụ: mười hai dòng code, chỉ cài `next`, và ngay lập tức có thể gọi `.count()` và `.max()`.

**Ba cách lấy iterator từ một collection** tương ứng với ba cách dùng dữ liệu từ chương 4 và 5:

- `iter()` cho `&T` — mượn để đọc từng phần tử.
- `iter_mut()` cho `&mut T` — mượn để sửa từng phần tử tại chỗ.
- `into_iter()` cho `T` — tiêu thụ collection, lấy quyền sở hữu từng phần tử.

**Adaptor và consumer.** Các phương thức như `filter`, `map`, `take`, `zip` được gọi là *adaptor*: chúng nhận một iterator và trả về một iterator khác. Điều quan trọng là adaptor **lười** (*lazy*): khi bạn gọi `.filter(...)`, không có gì được lọc cả. Nó chỉ tạo ra một struct nhỏ bọc iterator gốc cùng với closure. Công việc thật chỉ xảy ra khi có một *consumer* — `sum`, `collect`, `count`, `max_by_key`, hoặc một vòng `for` — bắt đầu gọi `next()`.

Tính lười cho phép những điều tưởng như không thể. Trong ví dụ, `(2..)` là một dãy số **vô hạn** bắt đầu từ 2. Ta lọc lấy số nguyên tố, rồi `take(5)`. Vì mọi thứ đều lười, chương trình chỉ kiểm tra đúng đủ số để tìm ra năm số nguyên tố đầu tiên, rồi dừng.

Tính lười cũng có nghĩa là các bước được *kết hợp* với nhau: mỗi phần tử đi qua toàn bộ chuỗi `filter → map → sum` trước khi phần tử tiếp theo bắt đầu. Không có mảng trung gian nào được tạo ra giữa các bước — điều mà chị Lan lo ngại hóa ra không xảy ra.

{{fig:ch11-duong-ong}}

Để đọc một chuỗi iterator dài, hãy hỏi ở mỗi dấu chấm: *lúc này đang có một dòng chảy gồm những gì?* Ví dụ:

```rust
let nhac_no: Vec<String> = don.iter()        // dòng các &DonHang
    .filter(|d| !d.da_tra)                   // vẫn là &DonHang, ít hơn
    .map(|d| format!("{}: {}", d.khach, d.so_tien)) // giờ là String
    .collect();                              // gom lại, và đến đây mọi thứ mới chạy
```

**Những adaptor đáng biết** trong ví dụ:

- `partition` chia iterator thành hai `Vec` theo một điều kiện: đơn đã trả và đơn chưa trả, trong một lần duyệt.
- `max_by_key` tìm phần tử có giá trị khóa lớn nhất — khách có đơn hàng lớn nhất.
- `scan` giống `fold` nhưng trả về *từng* giá trị trung gian, ở đây là tổng lũy kế.
- `zip` ghép hai iterator thành từng cặp, dừng khi iterator ngắn hơn hết.
- `flat_map` biến mỗi phần tử thành một iterator con, rồi nối tất cả lại thành một.
- `rev` đảo chiều — chỉ dùng được khi iterator biết duyệt từ cuối (`DoubleEndedIterator`).

**`collect` biết tạo ra gì.** `collect()` có thể tạo ra `Vec`, `String`, `HashMap`, `HashSet`... tùy vào kiểu bạn yêu cầu qua chú thích. Một mẹo đặc biệt hữu ích: nếu iterator sinh ra các `Result<T, E>`, bạn có thể `collect()` thành `Result<Vec<T>, E>` — kết quả là `Ok` với toàn bộ vector nếu mọi phần tử đều thành công, hoặc `Err` với lỗi *đầu tiên* gặp phải, và iterator dừng ngay ở đó. Đây là cách gọn gàng để phân tích một danh sách và dừng ở dòng lỗi đầu tiên.

### 3. Từ vòng lặp sang iterator

Nếu bạn đến từ C, Go hay Java, bảng này giúp dịch thói quen cũ. Cột phải không chỉ ngắn hơn: nó nói *ý định*, còn vòng lặp chỉ nói *cơ chế*.

| Vòng lặp bạn định viết | Iterator tương ứng |
|---|---|
| biến `tong = 0`, cộng dồn | `.sum()`, hoặc `.fold(khởi_đầu, f)` |
| `if` bên trong vòng lặp | `.filter(...)` |
| tạo mảng mới, `push` từng phần tử đã đổi | `.map(...).collect()` |
| biến cờ `tim_thay`, `break` | `.any(...)`, `.all(...)`, `.find(...)` |
| biến đếm `i` chạy song song | `.enumerate()` |
| hai chỉ số chạy trên hai mảng | `.zip(...)` |
| lọc *và* đổi, đổi có thể thất bại | `.filter_map(...)` |
| so từng cặp phần tử kề nhau | `.windows(2)` hoặc `.array_windows::<2>()` trên slice |

:::meo Khi bí, dùng `inspect`
Chèn `.inspect(|x| println!("{x:?}"))` vào giữa chuỗi để xem phần tử nào đi qua đó, mà không làm đổi dòng chảy. Nó là `println!` gỡ lỗi của thế giới iterator.
:::

## Góc chuyên sâu: zero-cost thật không?

Hãy kiểm chứng điều mà Vy và chị Lan đã thấy. Viết:

```rust
let s: u32 = xs.iter().filter(|x| **x % 2 == 0).map(|x| x * x).sum();
```

Sau monomorphization (chương 9), mỗi adaptor trở thành một struct cụ thể với closure cụ thể bên trong. Trình biên dịch *inline* toàn bộ — chèn thân của `next`, của closure, của `sum` vào cùng một chỗ. LLVM nhìn thấy một vòng lặp duy nhất, không còn lời gọi hàm nào, và trên x86-64 với mức tối ưu cao, nó thường vector hóa vòng lặp bằng lệnh SIMD.

Bạn có thể tự kiểm chứng trên [Compiler Explorer](https://godbolt.org): chọn trình biên dịch rustc, thêm `-C opt-level=3`, và so sánh mã máy của phiên bản iterator với phiên bản vòng lặp chỉ số `for i in 0..xs.len()`. Thường thì phiên bản iterator còn *tốt hơn*, vì iterator biết chắc nó không bao giờ đi quá biên, nên trình biên dịch không cần chèn kiểm tra biên cho mỗi lần truy cập `xs[i]`.

Closure cũng tuân theo nguyên tắc này: mỗi closure là một kiểu riêng, và khi được truyền qua tham số generic `F: Fn`, lời gọi được inline hoàn toàn. Chỉ khi closure đi qua `Box<dyn Fn>` — như vector `ds` trong ví dụ — mới có lời gọi gián tiếp qua vtable.

So sánh với Java Stream: mỗi bước trong chuỗi là một đối tượng trên heap, mỗi lambda là một đối tượng, các phần tử kiểu số nguyên phải được đóng hộp (trừ khi dùng `IntStream` chuyên biệt), và JIT phải cố gắng loại bỏ những thứ đó lúc chạy — đôi khi thành công, đôi khi không. Rust làm việc đó lúc biên dịch, và luôn thành công.

## Lỗi thường gặp

- **Quên consumer.** `v.iter().map(|x| println!("{x}"));` không in gì cả, vì `map` lười và không ai gọi `next`. Trình biên dịch có cảnh báo `unused_must_use`. Dùng vòng `for` hoặc `for_each` khi bạn muốn tác dụng phụ.
- **Hai tầng tham chiếu.** `iter()` trên `Vec<i32>` cho `&i32`; trong `filter`, closure lại nhận tham chiếu tới phần tử, thành `&&i32` — đó là lý do bạn thấy `**x`. Dùng `.copied()` để chuyển sang `i32`, hoặc viết pattern `|&&x|` hay `|x| **x`.
- **`collect()` không biết tạo kiểu gì.** Thêm chú thích: `collect::<Vec<_>>()` hoặc khai báo kiểu cho biến nhận.
- **Closure mượn biến, rồi bạn sửa biến đó khi closure còn sống.** Lỗi mượn. Thu hẹp phạm vi của closure, hoặc dùng `move`.
- **Dùng iterator cho mọi thứ.** Đôi khi một vòng `for` với vài câu lệnh rõ ràng hơn một chuỗi mười adaptor. Đọc được quan trọng hơn ngắn gọn.

## Bài tập

1. Từ mảng `don` trong ví dụ, tính tổng tiền theo từng khách (`HashMap<&str, u32>`) chỉ trong một biểu thức `fold`.
2. Cài iterator `Fibonacci` vô hạn. Lấy tổng của 20 số Fibonacci chẵn đầu tiên.
3. Viết hàm `fn ap_dung_nhieu(fs: &[&dyn Fn(i32) -> i32], x: i32) -> i32` áp dụng lần lượt các hàm lên `x`.
4. Dùng `windows(2)` và `all` kiểm tra một mảng đã được sắp xếp chưa. So sánh với phương thức có sẵn `is_sorted()`.
5. Cho một `Vec<&str>` các dòng số tiền, dùng `map(str::parse::<u64>)` và `collect::<Result<Vec<_>, _>>()` để phân tích tất cả hoặc dừng ở dòng lỗi đầu tiên.

## Lời giải tham khảo

{{bin:chapter-11/loi_giai_ch11}}

{{out:chapter-11/loi_giai_ch11}}

- **Bài 1** dùng `BTreeMap` để output ổn định giữa các lần chạy. Với `HashMap`, code y hệt nhưng thứ tự in ra sẽ khác nhau.
- **Bài 2.** Cài đúng một phương thức `next`, rồi dùng ngay `filter`, `take`, `sum`. Dãy là vô hạn nhưng chương trình dừng, vì `take(20)` ngừng hỏi sau hai mươi phần tử.
- **Bài 5.** Dòng `"y"` không bao giờ được phân tích: `collect` vào `Result` dừng ở lỗi đầu tiên.

## Tóm tắt

- Closure bắt biến từ môi trường một cách tự động, theo cách ít xâm phạm nhất; kết quả là `Fn`, `FnMut` hoặc `FnOnce`. Dùng `move` khi closure cần sở hữu biến và sống lâu hơn phạm vi hiện tại.
- Iterator chỉ cần cài `next`, và có ngay hàng chục adaptor. Adaptor lười: chỉ chạy khi có consumer.
- Chuỗi iterator được monomorphize và inline thành một vòng lặp chặt, thường được vector hóa — gọn như stream, nhanh như viết tay. Hãy dùng chúng mặc định.

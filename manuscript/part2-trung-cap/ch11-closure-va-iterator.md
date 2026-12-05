---
chapter: 11
title: "Closure và iterator"
part: 2
code: code/chapter-11
---

# Chương 11. Closure và iterator

## Mục tiêu
- Viết closure, hiểu cách nó bắt biến môi trường; phân biệt `Fn`, `FnMut`, `FnOnce`.
- Dùng iterator adaptor (`map`, `filter`, `fold`, `scan`, `zip`, `flat_map`...) thay vòng lặp thủ công.
- Tự cài `Iterator`; hiểu vì sao iterator "lười" và không tốn chi phí.

## Câu chuyện
Code xử lý dữ liệu trong các hệ thống thật — lọc đơn hàng, gom nhóm log, tính thống kê — thường là chuỗi biến đổi. Viết bằng vòng lặp lồng nhau thì dài và dễ sai chỉ số; viết bằng stream trong Java hoặc LINQ trong C# thì gọn nhưng có chi phí đối tượng trung gian. Iterator Rust cho cả hai: **gọn như stream, nhanh như vòng lặp tay**.

## Kiến thức

### 1. Closure

{{bin:chapter-11/closures}}

{{out:chapter-11/closures}}

Closure `|x| x * he_so` là một struct ẩn danh do trình biên dịch sinh ra, chứa các biến nó bắt, cộng với một phương thức gọi. Cách bắt được chọn **tự động** theo cách dùng:

| Trait | Closure làm gì với biến bắt | Gọi được |
|---|---|---|
| `Fn` | Chỉ đọc (`&T`) | Nhiều lần, kể cả đồng thời |
| `FnMut` | Sửa (`&mut T`) | Nhiều lần, tuần tự |
| `FnOnce` | Tiêu thụ (move ra) | Một lần |

Mọi `Fn` cũng là `FnMut`, mọi `FnMut` cũng là `FnOnce`. Khi viết hàm nhận closure, đòi **trait yếu nhất** đủ dùng (`FnOnce` nếu gọi một lần) để người gọi có nhiều lựa chọn nhất.

`move ||` buộc closure **sở hữu** biến bắt (move/copy vào trong). Bắt buộc khi closure sống lâu hơn scope hiện tại: trả closure ra ngoài (`tao_bo_nhan`), gửi sang thread khác, spawn task async.

Hàm thường cũng dùng như closure được: `Box::new(i32::abs)`. `Vec<Box<dyn Fn(i32) -> i32>>` chứa các closure khác kiểu.

### 2. Iterator

{{bin:chapter-11/iterators}}

{{out:chapter-11/iterators}}

- Iterator là trait chỉ cần một phương thức: `fn next(&mut self) -> Option<Self::Item>`. Hàng chục adaptor còn lại được cài mặc định dựa trên `next`.
- Ba cách lấy iterator từ collection: `iter()` → `&T`, `iter_mut()` → `&mut T`, `into_iter()` → `T` (tiêu thụ collection).
- Adaptor (`filter`, `map`, `take`...) **lười**: chỉ tạo struct bọc, chưa làm gì. Phải có *consumer* (`sum`, `collect`, `count`, `max_by_key`, `for`) mới chạy. Nhờ vậy `(2..)` — dãy vô hạn — dùng được: `take(5)` dừng sau 5 số nguyên tố.
- `partition` tách thành hai `Vec`; `scan` giữ trạng thái (tổng lũy kế); `zip` ghép cặp; `flat_map` làm phẳng; `rev` đảo chiều (cần `DoubleEndedIterator`).
- `Collatz` là iterator tự viết: 12 dòng, có ngay `count`, `max` và mọi adaptor khác.
- `collect` biết tạo kiểu gì nhờ chú thích kiểu: `Vec<_>`, `String`, `HashMap<_, _>`, `Result<Vec<_>, E>` (dừng ở lỗi đầu tiên!).

## Góc chuyên sâu: zero-cost thật không?
Viết:
```rust
let s: u32 = xs.iter().filter(|x| **x % 2 == 0).map(|x| x * x).sum();
```
Sau monomorphization và inline, LLVM thấy một vòng lặp duy nhất không có lời gọi hàm nào; trên x86-64 với `-O`, nó thường được vector hóa bằng SIMD. Bạn có thể kiểm tra trên [Compiler Explorer](https://godbolt.org) (chọn rustc, thêm `-C opt-level=3`). Thường mã máy *tốt hơn* vòng lặp chỉ số thủ công vì iterator không cần kiểm tra biên ở mỗi lần truy cập `xs[i]`.

Closure cũng vậy: mỗi closure là một kiểu riêng, gọi qua generic `F: Fn` được inline hoàn toàn. Chỉ khi đi qua `Box<dyn Fn>` mới có lời gọi gián tiếp qua vtable.

## Lỗi thường gặp
- Quên consumer: `v.iter().map(|x| println!("{x}"));` không in gì (và có cảnh báo `unused_must_use`). Dùng `for` hoặc `for_each`.
- `iter()` trên `Vec<i32>` cho `&i32`; trong `filter` lại thêm một tầng `&` → `**x`. Dùng `copied()` hoặc pattern `|&x|`.
- `collect()` không biết kiểu → thêm chú thích `::<Vec<_>>` hoặc kiểu cho biến.
- Closure mượn biến rồi bạn sửa biến đó khi closure còn sống → lỗi mượn; giới hạn scope của closure.

## Bài tập
1. Từ `don`, dùng iterator tính tổng tiền theo từng khách (`HashMap<&str, u32>`) chỉ trong một biểu thức `fold`.
2. Cài iterator `Fibonacci` vô hạn; lấy tổng 20 số chẵn đầu tiên.
3. Viết hàm `fn ap_dung_nhieu(fs: &[&dyn Fn(i32) -> i32], x: i32) -> i32` áp dụng lần lượt các hàm.
4. Dùng `windows(2)` và `all` kiểm tra một mảng đã sắp xếp; so sánh với `is_sorted()`.

## Tóm tắt
- Closure bắt biến tự động theo cách dùng → `Fn`/`FnMut`/`FnOnce`; `move` để sở hữu.
- Iterator lười, ghép được, và biên dịch thành vòng lặp chặt — dùng chúng mặc định.
- Chỉ cần cài `next` là có trọn bộ adaptor.

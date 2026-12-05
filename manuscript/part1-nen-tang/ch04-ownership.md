---
chapter: 4
title: "Ownership — quyền sở hữu"
part: 1
code: code/chapter-04
---

# Chương 4. Ownership — quyền sở hữu

## Mục tiêu
- Hiểu stack và heap, và vì sao quản lý heap là bài toán khó.
- Thuộc ba quy tắc ownership; phân biệt **move**, **copy**, **clone**.
- Hiểu `Drop` và RAII: tài nguyên được giải phóng đúng lúc, tự động, không cần GC.

## Câu chuyện: ai giải phóng?
Mọi chương trình dùng heap đều phải trả lời câu hỏi "**ai giải phóng vùng nhớ này, và khi nào?**".
- C trả lời: *lập trình viên, bằng `free()`*. Quên → rò rỉ. Gọi hai lần → double free. Gọi sớm → use-after-free.
- Java/Go trả lời: *GC, khi nào nó thấy cần*. An toàn, nhưng không biết chính xác khi nào, và tốn CPU/bộ nhớ cho việc theo dõi.
- Rust trả lời: ***chủ sở hữu, đúng lúc chủ ra khỏi phạm vi***. Và trình biên dịch kiểm tra rằng mỗi giá trị luôn có **đúng một** chủ.

## Kiến thức

### 1. Stack và heap
- **Stack**: vùng nhớ cấp phát theo kiểu chồng đĩa, cực nhanh (chỉ dịch con trỏ stack), kích thước phải biết lúc biên dịch, tự giải phóng khi hàm trả về. Số, bool, mảng cố định, struct chứa các thứ đó nằm trên stack.
- **Heap**: cấp phát động lúc chạy, kích thước tùy ý, phải tìm chỗ trống (chậm hơn), và **phải có người giải phóng**. `String`, `Vec`, `Box` giữ dữ liệu trên heap.

Một `String` gồm 3 trường trên stack — con trỏ tới heap, độ dài, dung lượng (24 byte trên máy 64-bit) — và mảng byte thật trên heap.

### 2. Ba quy tắc
1. Mỗi giá trị có **một biến chủ sở hữu** (owner).
2. Tại mỗi thời điểm chỉ có **một** owner.
3. Owner ra khỏi phạm vi (scope) → giá trị bị **drop** (hủy, giải phóng tài nguyên).

### 3. Move: chuyển quyền, không sao chép

{{bin:chapter-04/ownership_move}}

{{out:chapter-04/ownership_move}}

`let s2 = s1;` chỉ sao chép 3 trường trên stack (con trỏ, len, cap) — **không** sao chép dữ liệu heap. Nếu sau đó cả `s1` và `s2` đều còn dùng được, khi ra khỏi scope cả hai sẽ giải phóng cùng một vùng heap → double free. Rust giải quyết bằng cách coi `s1` **không còn hợp lệ** sau phép gán: đó là *move*. Dùng lại `s1` là lỗi `E0382: borrow of moved value`.

Truyền vào hàm cũng là move (`lay_quyen(s2)`); trả về từ hàm là move ngược ra (`tra_lai`). Viết như vậy mãi thì mệt — chương 5 giới thiệu *borrowing* để cho mượn mà không chuyển quyền.

**Copy**: kiểu nhỏ, nằm hoàn toàn trên stack và không quản lý tài nguyên (số, `bool`, `char`, tuple/mảng của chúng, `&T`) được đánh dấu trait `Copy`: gán là sao chép bit, biến cũ vẫn dùng được.

**Clone**: sao chép sâu, có thể tốn kém (cấp phát heap mới). Rust bắt bạn viết `.clone()` rõ ràng để chi phí hiện ra trong code.

### 4. Drop và RAII

{{bin:chapter-04/ownership_drop}}

{{out:chapter-04/ownership_drop}}

Quan sát thứ tự:
- Trong scope trong, `_b` khai báo trước `_c`, nhưng **drop ngược thứ tự khai báo** (C trước B) — giống destructor C++. Thứ tự này đảm bảo thứ khai báo sau (có thể phụ thuộc thứ khai báo trước) bị hủy trước.
- `drop(d)` hủy sớm. `drop` thực ra chỉ là `fn drop<T>(_x: T) {}` — nhận quyền sở hữu rồi để tham số ra khỏi scope!
- `v.into_iter()` tiêu thụ vector; `.next()` lấy `v0` ra; iterator (vẫn giữ `v1`) là giá trị tạm bị hủy cuối câu lệnh → `drop v1` in **trước** "con giu".
- Cuối `main`: `dau` (v0) rồi `_a` (A).

**RAII** (Resource Acquisition Is Initialization): gắn vòng đời tài nguyên với vòng đời biến. Không chỉ bộ nhớ: file đóng khi `File` bị drop, mutex mở khóa khi `MutexGuard` bị drop, kết nối trả về pool khi handle bị drop. Không cần `finally`, không cần `defer`, không quên được.

## Góc chuyên sâu: move có tốn gì không?
Về mặt máy, move là `memcpy` vài byte của phần trên stack — với `String` là 24 byte. Trình tối ưu thường loại bỏ hẳn phép sao chép này (ghi thẳng vào vị trí đích). Quan trọng hơn: **không có bộ đếm tham chiếu, không có cờ "đã move" lúc chạy** — trình biên dịch theo dõi trạng thái move hoàn toàn lúc biên dịch. Trường hợp duy nhất cần cờ lúc chạy là khi một biến *có thể* đã bị move tùy nhánh `if`; khi đó trình biên dịch tự thêm một "drop flag" trên stack.

So với C++: `std::move` trong C++ để lại đối tượng cũ ở trạng thái "hợp lệ nhưng không xác định" và destructor của nó *vẫn chạy*. Rust thì cấm hẳn việc dùng biến đã move và không chạy destructor cho nó — đơn giản và an toàn hơn.

## Lỗi thường gặp
- Dùng biến sau khi đã truyền vào hàm theo giá trị → truyền tham chiếu `&x` (chương 5) hoặc cho hàm trả lại quyền.
- Move ra khỏi vector bằng chỉ số `let s = v[0];` → lỗi `cannot move out of index`. Dùng `&v[0]`, `v[0].clone()`, `v.swap_remove(0)` hoặc `std::mem::take(&mut v[0])`.
- `.clone()` trong vòng lặp nóng chỉ để "cho qua" borrow checker — mỗi lần là một cấp phát heap.

## Bài tập
1. Viết struct `TepTam(String)` có `Drop` in ra "xóa tệp <tên>". Tạo ba tệp trong các scope lồng nhau và dự đoán thứ tự in trước khi chạy.
2. Giải thích vì sao `let a = [String::new(), String::new()]; let b = a; println!("{:?}", a);` lỗi, còn với `[0; 2]` thì không.
3. Viết hàm `fn noi(a: String, b: &str) -> String` nối hai chuỗi mà **không** cấp phát thêm khi `a` còn đủ dung lượng.

## Tóm tắt
- Mỗi giá trị có đúng một owner; owner ra scope thì giá trị bị drop.
- Gán/truyền kiểu không-`Copy` là **move**; muốn sao chép sâu phải `.clone()` rõ ràng.
- RAII qua `Drop` quản lý mọi loại tài nguyên, không chỉ bộ nhớ, không cần GC.

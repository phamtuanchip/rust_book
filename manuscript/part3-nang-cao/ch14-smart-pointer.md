---
chapter: 14
title: "Smart pointer: Box, Rc, Arc, Cell, RefCell"
part: 3
code: code/chapter-14
---

# Chương 14. Smart pointer: Box, Rc, Arc, Cell, RefCell

## Mục tiêu
- Dùng `Box<T>` cho dữ liệu trên heap và kiểu đệ quy.
- Dùng `Rc<T>`/`Arc<T>` khi một giá trị cần nhiều chủ; `Weak<T>` để phá vòng tham chiếu.
- Hiểu *interior mutability*: `Cell`, `RefCell`, `Mutex` — và cái giá của việc dời kiểm tra mượn sang lúc chạy.
- Biết `Box::map`, `Rc::map`, `Arc::map` (**Rust 1.100**).

## Câu chuyện
Quy tắc "một chủ sở hữu" phủ được phần lớn chương trình. Nhưng có cấu trúc tự nhiên là đồ thị: một nút DOM có nhiều tham chiếu tới, một texture được nhiều đối tượng trong game dùng chung, một cấu hình được mọi worker đọc. Smart pointer là cách Rust nới quy tắc ownership **một cách có kiểm soát**, với chi phí hiện rõ trong kiểu.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-14/smart_pointers}}

{{out:chapter-14/smart_pointers}}

### 2. `Box<T>` — một chủ, dữ liệu trên heap
- Kích thước một con trỏ; drop thì giải phóng heap.
- Bắt buộc cho **kiểu đệ quy**: `enum BieuThuc { Cong(BieuThuc, BieuThuc) }` có kích thước vô hạn; `Box<BieuThuc>` có kích thước cố định 8 byte. Cây cú pháp (AST) của mọi trình biên dịch viết bằng Rust đều dùng mẫu này.
- Dùng cho `dyn Trait` có sở hữu: `Box<dyn Error>`, `Box<dyn Fn()>`.
- Di chuyển struct lớn mà không `memcpy` nhiều: chỉ chuyển con trỏ.

### 3. `Rc<T>` và `Weak<T>` — nhiều chủ, một luồng
- `Rc::clone(&a)` tăng bộ đếm tham chiếu (rẻ, không sao chép dữ liệu); drop giảm; về 0 thì giải phóng.
- `Rc` chỉ cho **đọc** chung. Muốn sửa phải kết hợp với `RefCell` hoặc `Cell`.
- **Vòng tham chiếu** (cha → con và con → cha bằng `Rc`) khiến bộ đếm không bao giờ về 0 → rò rỉ. Giải pháp: chiều "ngược" (con → cha) dùng `Weak` — không giữ sống đối tượng; `upgrade()` trả `Option<Rc<T>>`.
- Trong ví dụ: `strong(goc) = 1` (chỉ biến `goc`), `weak(goc) = 1` (con trỏ cha từ `home`), `strong(home) = 2` (biến `home` + phần tử trong `goc.con`).

### 4. Interior mutability
Quy tắc mượn được kiểm tra **lúc chạy** thay vì lúc biên dịch:
| Kiểu | Dùng khi | Chi phí | Đa luồng |
|---|---|---|---|
| `Cell<T>` | `T: Copy` nhỏ, chỉ `get`/`set` | ~0 | Không |
| `RefCell<T>` | Cần `&T`/`&mut T` vào bên trong | Bộ đếm mượn; vi phạm → panic hoặc `Err` | Không |
| `Mutex<T>` / `RwLock<T>` | Như `RefCell` nhưng đa luồng | Khóa | Có |
| `Atomic*` | Số nguyên, bool, con trỏ | Lệnh nguyên tử | Có |
| `OnceCell` / `OnceLock` / `LazyLock` | Khởi tạo một lần | Rất nhỏ | `Lock` thì có |

`RefCell::borrow_mut()` khi đang có `borrow()` sẽ **panic**; `try_borrow_mut()` trả `Err` — ví dụ minh họa. Đây là sự đánh đổi: linh hoạt hơn, nhưng lỗi mượn trở thành lỗi lúc chạy. Hãy giữ phạm vi `borrow()` ngắn.

### 5. `Arc<T>` — `Rc` cho đa luồng
Bộ đếm cập nhật bằng lệnh nguyên tử nên chậm hơn `Rc` một chút, nhưng `Send + Sync`. Bộ đôi kinh điển: `Arc<Mutex<T>>` (chương 15). Trình biên dịch **không cho** gửi `Rc` sang thread khác — bạn không thể dùng nhầm.

### 6. Mới ở 1.100: `Box::map`, `Rc::map`, `Arc::map`
`Box::map(b, f)` biến `Box<T>` thành `Box<U>`; khi `T` và `U` có cùng layout, nó **dùng lại** vùng nhớ đã cấp phát thay vì giải phóng rồi cấp phát mới. `Rc::map`/`Arc::map` làm tương tự khi con trỏ là duy nhất. Ngoài ra `Box::take` lấy giá trị ra và giữ lại cấp phát. Đây là các tối ưu nhỏ nhưng hữu ích trong code xử lý dữ liệu nóng.

## Góc chuyên sâu: Rc nằm trong bộ nhớ thế nào
```text
Rc<T> (8 byte, trên stack)  ──►  heap: [ strong: usize | weak: usize | T ]
```
`Rc::new` cấp phát một khối chứa hai bộ đếm và giá trị. `Rc::clone` chỉ tăng `strong`. Khi `strong` về 0: drop `T`. Khi cả `weak` về 0: giải phóng khối. `Arc` giống hệt nhưng bộ đếm là `AtomicUsize`.

So sánh với `std::shared_ptr` của C++: `shared_ptr` luôn dùng bộ đếm nguyên tử (vì không biết có bị chia sẻ giữa thread hay không); Rust tách thành `Rc` (không nguyên tử) và `Arc` (nguyên tử), và hệ kiểu đảm bảo bạn không bao giờ dùng nhầm `Rc` qua thread.

## Lỗi thường gặp
- Lạm dụng `Rc<RefCell<T>>` để "thoát" borrow checker → code giống Java, mất phần lớn lợi ích của Rust, dễ panic lúc chạy. Hãy thử thiết kế lại với ownership rõ ràng hoặc dùng chỉ số trong `Vec` (arena) trước.
- Vòng `Rc` → rò rỉ. Dùng `Weak` cho chiều ngược.
- Giữ `RefCell::borrow()` qua một lời gọi hàm có thể `borrow_mut()` cùng ô → panic `already borrowed`.
- Dùng `Arc<Mutex<T>>` khi chỉ cần đọc → `Arc<T>` là đủ.

## Bài tập
1. Thêm biến thể `Tru` và `Chia` (trả `Option<i64>` khi chia 0) cho `BieuThuc`.
2. Viết hàm in đường dẫn đầy đủ của một nút trong cây thư mục bằng cách đi ngược qua `Weak`.
3. Cố ý tạo vòng `Rc` giữa hai nút, kiểm tra `strong_count` sau khi ra khỏi scope để thấy rò rỉ.
4. Viết lại cây thư mục bằng arena: `Vec<Nut>` và chỉ số `usize` thay cho `Rc/Weak`. So sánh độ phức tạp.

## Tóm tắt
- `Box`: một chủ trên heap; `Rc`/`Arc`: nhiều chủ; `Weak`: tham chiếu không giữ sống.
- `Cell`/`RefCell`/`Mutex` cho phép sửa qua `&T`, chuyển kiểm tra mượn sang lúc chạy.
- Smart pointer là công cụ có chủ đích, không phải lối thoát mặc định khỏi borrow checker.

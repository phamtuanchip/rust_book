---
chapter: 15
title: "Lập trình đồng thời không sợ hãi"
part: 3
code: code/chapter-15
---

# Chương 15. Lập trình đồng thời không sợ hãi

## Mục tiêu
- Tạo thread, truyền thông điệp bằng channel, chia sẻ trạng thái bằng `Arc<Mutex<T>>`.
- Hiểu `Send` và `Sync` — cách Rust chặn data race lúc biên dịch.
- Dùng scoped thread, atomic, `RwLock`, `LazyLock`; `Atomic*::update` (**Rust 1.95**).
- Biết các bậc memory ordering ở mức đủ dùng.

## Câu chuyện
Data race — hai thread truy cập cùng vùng nhớ, ít nhất một bên ghi, không đồng bộ — là loại bug tệ nhất: không tái hiện được, biến mất khi gắn debugger, xuất hiện lại trên production lúc tải cao. Cộng đồng Rust gọi khả năng của mình là *fearless concurrency*: không phải vì đồng thời trở nên dễ, mà vì **data race trở thành lỗi biên dịch**. Deadlock và lỗi logic vẫn có thể xảy ra, nhưng hỏng bộ nhớ do đua thì không.

## Kiến thức

### 1. Thread, channel và Mutex

{{bin:chapter-15/threads_channels}}

{{out:chapter-15/threads_channels}}

- `thread::spawn(move || ...)` chạy closure trên thread hệ điều hành mới, trả `JoinHandle`. Closure phải `'static` (không mượn biến ngắn hạn) → dùng `move`.
- `mpsc::channel()`: *multi-producer, single-consumer*. `tx.clone()` cho mỗi producer. Gửi một giá trị là **move** quyền sở hữu sang thread nhận — không có chuyện hai thread cùng giữ. Khi mọi `tx` bị drop, `rx.iter()` kết thúc.
- `Arc<Mutex<u64>>`: `Arc` cho nhiều chủ qua thread, `Mutex` cho phép sửa. `lock()` trả `MutexGuard` — khóa tự mở khi guard bị drop (RAII). **Dữ liệu nằm trong Mutex**: không có cách chạm vào số đếm mà không khóa. Đây là khác biệt lớn với C/C++/Java, nơi mutex và dữ liệu nó bảo vệ là hai thứ tách rời chỉ liên kết bằng quy ước.

### 2. `Send` và `Sync`
- `T: Send` — chuyển quyền sở hữu `T` sang thread khác được.
- `T: Sync` — chia sẻ `&T` giữa các thread được (tức `&T: Send`).
- Trình biên dịch tự suy ra hai trait này từ các trường. `Rc` (bộ đếm không nguyên tử) không `Send`; `RefCell` không `Sync`; con trỏ thô không cả hai.
- `thread::spawn` yêu cầu closure `Send`. Gửi `Rc` vào → `E0277: Rc<i32> cannot be sent between threads safely`.

Toàn bộ "an toàn đồng thời" của Rust đến từ hai trait đánh dấu này cộng với quy tắc mượn. Không có runtime nào kiểm tra.

### 3. Scoped thread, atomic, RwLock, LazyLock

{{bin:chapter-15/atomics_scoped}}

{{out:chapter-15/atomics_scoped}}

- `thread::scope` (từ 1.63): mọi thread spawn trong scope **chắc chắn kết thúc** trước khi scope trả về → được mượn biến trên stack (`du_lieu`, `tong`) mà không cần `Arc`, không cần `'static`.
- `AtomicU64::fetch_add` — cộng nguyên tử, không khóa.
- `AtomicUsize::update(set_order, fetch_order, |cu| moi)` (**1.95**) — đọc-sửa-ghi nguyên tử bằng closure; bên trong là vòng *compare-and-swap* thử lại khi có thread khác chen vào. Trước 1.95 phải dùng `fetch_update` trả `Result` hơi rườm rà; `try_update` là bản có thể từ chối cập nhật.
- `RwLock`: nhiều đọc đồng thời hoặc một ghi.
- `LazyLock`: biến `static` khởi tạo lần đầu dùng, an toàn đa luồng, đúng một lần.

### 4. Memory ordering — mức đủ dùng
| Ordering | Đảm bảo | Dùng cho |
|---|---|---|
| `Relaxed` | Chỉ tính nguyên tử của chính phép đó | Bộ đếm thống kê |
| `Release` (ghi) + `Acquire` (đọc) | Mọi ghi trước `Release` thấy được sau `Acquire` tương ứng | Cờ "dữ liệu đã sẵn sàng", khóa tự viết |
| `AcqRel` | Cả hai, cho read-modify-write | `update`, `compare_exchange` |
| `SeqCst` | Thứ tự toàn cục duy nhất | Khi không chắc; chậm nhất |

Không chắc thì dùng `Mutex`. Viết cấu trúc lock-free đúng là việc rất khó; đọc *Rust Atomics and Locks* (Mara Bos) trước khi thử.

## Góc chuyên sâu: Mutex của Rust chỉ là một số nguyên
Từ Rust 1.62, `std::sync::Mutex` trên Linux là một `AtomicU32` dùng **futex**: khóa không tranh chấp chỉ là một lệnh `compare_exchange`, không gọi hệ điều hành; chỉ khi tranh chấp mới gọi `futex_wait`. Trên Windows dùng `SRWLOCK`, trên macOS dùng `os_unfair_lock`. `Mutex<T>` không cấp phát heap.

**Poisoning**: nếu một thread panic khi đang giữ khóa, mutex bị "đầu độc", lần `lock()` sau trả `Err(PoisonError)` để báo dữ liệu bên trong có thể ở trạng thái dở dang. Đó là lý do có `.unwrap()` sau `lock()`.

## Lỗi thường gặp
- Giữ `MutexGuard` qua một thao tác chậm (I/O, `sleep`) → các thread khác chờ. Lấy dữ liệu ra, drop guard sớm.
- Deadlock do khóa hai mutex theo thứ tự khác nhau ở hai nơi → luôn khóa theo một thứ tự cố định.
- Dùng `std::sync::Mutex` trong code async và giữ nó qua `.await` → xem chương 16.
- `Relaxed` cho cờ đồng bộ dữ liệu → đọc thấy cờ nhưng chưa thấy dữ liệu.

## Bài tập
1. Viết chương trình đếm từ trong 8 file song song bằng `thread::scope`, mỗi thread một `HashMap`, gộp kết quả cuối.
2. Cài "thread pool" tối giản: N worker nhận job qua `mpsc::Receiver<Box<dyn FnOnce() + Send>>` bọc trong `Arc<Mutex<_>>`.
3. Dùng `AtomicU64::update` cài bộ đếm có trần (không vượt 1000).
4. Cố ý tạo deadlock với hai `Mutex`, rồi sửa bằng thứ tự khóa cố định.

## Tóm tắt
- Channel chuyển quyền sở hữu; `Arc<Mutex<T>>` chia sẻ trạng thái với dữ liệu nằm *trong* khóa.
- `Send`/`Sync` + quy tắc mượn = không data race, kiểm tra lúc biên dịch.
- Scoped thread cho phép mượn dữ liệu stack; atomic cho bộ đếm và cờ; không chắc thì dùng Mutex.

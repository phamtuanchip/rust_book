---
chapter: 16
title: "Async/await và Tokio"
part: 3
code: code/chapter-16
---

# Chương 16. Async/await và Tokio

## Mục tiêu
- Hiểu `Future` trong Rust: lười, không có runtime tích hợp, biên dịch thành state machine.
- Dùng Tokio: `#[tokio::main]`, `join!`, `JoinSet`, `timeout`, channel.
- Dùng async closure (**Rust 1.85**) và `async fn` trong trait.
- Biết khi nào async có ích — và khi nào không.

## Câu chuyện
Một máy chủ chat phục vụ 100.000 kết nối WebSocket, mỗi kết nối phần lớn thời gian chỉ *chờ*. Mô hình "một thread mỗi kết nối" cần 100.000 thread hệ điều hành — mỗi thread vài trăm KB đến vài MB stack, cộng chi phí chuyển ngữ cảnh. Async giải bài toán này bằng **nhiều tác vụ nhẹ trên ít thread**: khi một tác vụ chờ I/O, thread chạy tác vụ khác.

Đây là nền móng của Discord, Cloudflare, AWS và phần lớn dịch vụ mạng Rust mà Phần 4 sẽ phân tích.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-16/async_basics}}

{{out:chapter-16/async_basics}}

(Thời gian được làm tròn xuống bội số 100 ms / 50 ms để output ổn định giữa các lần chạy.)

### 2. Future là gì
- `async fn f() -> T` thực ra trả về `impl Future<Output = T>`. Gọi `f()` **không chạy gì cả** — chỉ tạo giá trị future. Phải `.await` (bên trong async khác) hoặc giao cho runtime (`tokio::spawn`, `block_on`).
- Rust **không có runtime async tích hợp**. Thư viện chuẩn định nghĩa trait `Future`; việc lập lịch do crate đảm nhận: Tokio (phổ biến nhất), smol, embassy (cho vi điều khiển), glommio (io_uring).
- `#[tokio::main]` biến `main` thành: tạo runtime đa luồng → `block_on(main_async)`.

### 3. Đồng thời trong async
- **Tuần tự**: `a().await; b().await;` — 200 ms.
- **Đồng thời**: `tokio::join!(a(), b())` — chạy xen kẽ trên cùng task, 100 ms.
- **Song song + đồng thời**: `tokio::spawn` / `JoinSet` — mỗi task được lập lịch độc lập trên thread pool. 10.000 task × 50 ms ngủ xong trong ~50 ms; mỗi task chỉ tốn vài trăm byte.
- `tokio::time::timeout` và `tokio::select!`: future thua cuộc **bị drop** — đây là cơ chế hủy (cancellation) của Rust async: hủy = drop future.

### 4. Async closure và async trong trait
- **Async closure** `async |msg| ...` (**1.85**): closure trả future *và được mượn biến bắt* trong future đó. Trước 1.85 phải viết `|msg| async move { ... }` và vướng lỗi lifetime khi future cần mượn từ closure.
- **`async fn` trong trait** (từ 1.75): `trait Kho { async fn lay(&self, k: u32) -> Option<String>; }` — ví dụ ở chương 17.

## Góc chuyên sâu: state machine
Trình biên dịch biến một `async fn` thành một enum: mỗi điểm `.await` là một trạng thái, các biến sống qua `.await` là trường của trạng thái đó. Gọi `poll()` chạy tới điểm `.await` tiếp theo; nếu I/O chưa sẵn sàng, trả `Poll::Pending` và đăng ký `Waker` để runtime biết khi nào gọi lại. Vì thế:
- Kích thước future = kích thước trạng thái lớn nhất — biết lúc biên dịch, **không cấp phát heap** cho mỗi lần `.await` (khác goroutine hay coroutine C++20 thường cấp phát frame).
- Future tự tham chiếu (biến mượn biến khác trong cùng future) không được di chuyển sau khi poll → đó là lý do có `Pin`.
- Hàm async đệ quy phải `Box::pin` vì kích thước sẽ vô hạn.

## Khi nào KHÔNG nên dùng async
- Tính toán nặng CPU (nén ảnh, mã hóa, ML): async không làm nhanh hơn, còn chặn các task khác. Dùng thread / Rayon (chương 27), hoặc `tokio::task::spawn_blocking`.
- Chương trình đơn giản ít kết nối: thread thường đơn giản hơn.
- Async làm tăng độ phức tạp: lỗi lifetime khó hơn, stack trace khó đọc hơn, phải chọn runtime.

## Lỗi thường gặp
- Gọi hàm chặn (`std::thread::sleep`, `std::fs::read` lớn, vòng lặp CPU dài) bên trong async → chặn cả worker thread. Dùng phiên bản async hoặc `spawn_blocking`.
- Giữ `std::sync::MutexGuard` qua `.await` → future không còn `Send`, hoặc deadlock. Thu hẹp phạm vi guard, hoặc dùng `tokio::sync::Mutex` khi thật sự cần giữ qua `.await`.
- Quên `.await` → future không chạy (có cảnh báo `unused_must_use`).
- `select!` hủy future giữa chừng → dữ liệu đã đọc dở bị mất. Kiểm tra tính "cancellation safe" trong tài liệu của từng hàm.

## Bài tập
1. Viết hàm tải "song song có giới hạn": chạy 100 tác vụ giả lập nhưng không quá 10 cùng lúc (gợi ý: `tokio::sync::Semaphore`).
2. Dùng `tokio::select!` đọc từ hai channel, ưu tiên channel "khẩn".
3. Đo thời gian chạy một vòng lặp CPU 2 giây bên trong `tokio::spawn` khi có task khác cần phản hồi mỗi 100 ms; sửa bằng `spawn_blocking`.
4. Viết lại ví dụ bằng runtime `smol` và so sánh API.

## Tóm tắt
- Future lười, không có runtime tích hợp; Tokio là runtime phổ biến nhất.
- Async = nhiều tác vụ nhẹ trên ít thread, tối ưu cho I/O; hủy = drop future.
- Async closure (1.85) và `async fn` trong trait làm code async tự nhiên hơn; đừng dùng async cho việc nặng CPU.

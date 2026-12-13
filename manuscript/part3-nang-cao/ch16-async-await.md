---
chapter: 16
title: "Async/await và Tokio"
part: 3
code: code/chapter-16
summary: "Chờ mười nghìn thứ cùng lúc chỉ với vài luồng. Future là máy trạng thái lười, và hủy một tác vụ chỉ là buông nó ra."
---

# Chương 16. Async/await và Tokio

## Mục tiêu

Dịch vụ mạng hiện đại phục vụ hàng chục nghìn, có khi hàng triệu kết nối cùng lúc. Phần lớn thời gian, mỗi kết nối chỉ *chờ*: chờ dữ liệu từ client, chờ cơ sở dữ liệu trả lời, chờ ngân hàng phản hồi. Async là cách để một chương trình chờ hàng nghìn thứ cùng lúc mà không cần hàng nghìn luồng. Đọc xong chương này, bạn sẽ:

- hiểu `Future` trong Rust: lười, không có runtime tích hợp, và được biên dịch thành máy trạng thái;
- dùng Tokio — runtime async phổ biến nhất: `#[tokio::main]`, `join!`, `JoinSet`, `timeout`, channel;
- dùng async closure (**Rust 1.85**) và `async fn` trong trait;
- biết khi nào async có ích — và quan trọng không kém, khi nào không nên dùng.

## Câu chuyện: mười nghìn luồng

Dịch vụ trạng thái giao dịch phải giữ kết nối với hàng chục nghìn máy POS và ứng dụng di động, mỗi kết nối hỏi trạng thái giao dịch vài giây một lần. Trong Go, mỗi kết nối được phục vụ bởi một goroutine — một luồng nhẹ do runtime Go quản lý, chỉ tốn vài kilobyte bộ nhớ. Mười nghìn goroutine là chuyện bình thường.

Khi Minh thử viết phiên bản Rust đầu tiên theo kiểu "một luồng hệ điều hành mỗi kết nối" bằng `thread::spawn` của chương 15, chương trình dùng hơn hai gigabyte RAM chỉ cho stack của các luồng, và CPU tốn đáng kể thời gian chỉ để chuyển qua lại giữa chúng. Luồng hệ điều hành là tài nguyên nặng: mỗi luồng có stack riêng (thường vài trăm KB đến vài MB), và mỗi lần chuyển ngữ cảnh tốn hàng micro giây.

— Mình cần goroutine của Rust, — Minh nói.

— Rust có async, — chị Lan đáp. — Ý tưởng tương tự, nhưng cách làm khác hẳn. Go giấu mọi thứ trong runtime. Rust thì cho em thấy mọi thứ.

Async giải bài toán bằng cách chạy **nhiều tác vụ nhẹ trên ít luồng**: khi một tác vụ phải chờ I/O, luồng đang chạy nó chuyển sang tác vụ khác thay vì ngồi không. Đây là nền móng của Discord, Cloudflare, AWS và phần lớn dịch vụ mạng viết bằng Rust mà Phần 4 sẽ phân tích.

{{fig:ch16-luong}}

## Kiến thức

### 1. Ví dụ

{{bin:chapter-16/async_basics}}

{{out:chapter-16/async_basics}}

(Thời gian trong output được làm tròn xuống bội số 100 ms hoặc 50 ms để kết quả ổn định giữa các lần chạy.)

### 2. Future là gì

Trong Rust, một hàm khai báo `async fn f() -> T` thực ra trả về một giá trị có kiểu `impl Future<Output = T>`. Và đây là điều khiến nhiều người mới ngạc nhiên: **gọi `f()` không chạy gì cả**. Nó chỉ tạo ra một giá trị future — một "lời hứa sẽ tính ra `T`". Để future thật sự chạy, bạn phải `.await` nó (bên trong một hàm async khác), hoặc giao nó cho một runtime (`tokio::spawn`, `block_on`).

Điều này khác với JavaScript, nơi một `Promise` bắt đầu chạy ngay khi được tạo, và khác với Go, nơi `go f()` khởi chạy ngay lập tức. Future của Rust **lười** — giống như iterator ở chương 11. Tính lười cho phép trình biên dịch kết hợp và tối ưu nhiều future lại với nhau trước khi bất cứ thứ gì chạy.

Điều thứ hai khiến người mới ngạc nhiên: **Rust không có runtime async tích hợp**. Thư viện chuẩn chỉ định nghĩa trait `Future` và cú pháp `async`/`await`. Việc thật sự lập lịch các tác vụ, nói chuyện với hệ điều hành để biết socket nào có dữ liệu, quản lý bộ hẹn giờ — tất cả do các crate bên ngoài đảm nhận:

- **Tokio** — phổ biến nhất, dùng cho phần lớn dịch vụ mạng.
- **smol** — nhỏ gọn, đơn giản.
- **Embassy** — cho vi điều khiển, không cần hệ điều hành (chương 22).
- **glommio**, **monoio** — dựa trên io_uring của Linux, mỗi luồng một nhân CPU.

Lựa chọn thiết kế này gây tranh cãi — nó làm hệ sinh thái bị chia tách, và người mới phải chọn runtime trước khi viết dòng async đầu tiên. Nhưng nó cũng cho phép cùng một ngôn ngữ async chạy được trên máy chủ 128 nhân lẫn trên vi điều khiển 64 KB RAM — điều mà Go, với runtime cố định, không làm được.

`#[tokio::main]` là một macro biến hàm `main` async của bạn thành: tạo runtime Tokio đa luồng, rồi chạy `main` async trên đó cho đến khi xong.

### 3. Ba mức đồng thời

Ví dụ minh họa ba cách chạy hai tác vụ mỗi tác vụ chờ 100 ms:

**Tuần tự:** `a().await; b().await;` — chạy `a` xong rồi mới chạy `b`. Tổng 200 ms. Đây là cái bẫy phổ biến: viết `.await` liên tiếp và nghĩ chúng chạy song song.

**Đồng thời trên cùng một tác vụ:** `tokio::join!(a(), b())` — cả hai future được poll xen kẽ trong cùng một tác vụ. Khi `a` đang chờ, `b` được chạy. Tổng 100 ms.

**Song song và đồng thời:** `tokio::spawn` hoặc `JoinSet` — mỗi future trở thành một tác vụ độc lập, được runtime lập lịch trên thread pool của nó, có thể chạy thật sự song song trên nhiều nhân CPU. Trong ví dụ, mười nghìn tác vụ mỗi tác vụ ngủ 50 ms hoàn thành trong khoảng 50 ms tổng cộng, chứ không phải mười nghìn nhân 50 ms. Mỗi tác vụ chỉ tốn vài trăm byte — so với vài trăm kilobyte của một luồng hệ điều hành.

{{fig:ch16-ba-muc}}

**Hủy tác vụ: drop là đủ.** `tokio::time::timeout(thoi_gian, future)` chạy future với giới hạn thời gian. Nếu hết giờ, future **bị drop** — và đó chính là cơ chế hủy của Rust async. Không cần cờ hủy, không cần context truyền qua mọi hàm như Go. Khi future bị drop, mọi tài nguyên nó giữ được giải phóng qua RAII. `tokio::select!` hoạt động tương tự: chờ nhiều future, lấy kết quả của cái xong trước, và drop tất cả những cái còn lại.

### 4. Async closure và async trong trait

**Async closure** — `async |msg| { ... }` — được ổn định ở **Rust 1.85**, cùng với edition 2024. Nó là một closure mà khi gọi trả về một future, và quan trọng là future đó được *mượn* các biến mà closure đã bắt. Trước 1.85, bạn phải viết `|msg| async move { ... }`, và thường xuyên vướng phải những lỗi lifetime khó hiểu khi future cần mượn dữ liệu từ closure. Trong ví dụ, closure `xu_ly` nhận từng thông điệp, chuyển thành chữ hoa và đẩy vào một vector được bắt từ bên ngoài.

**`async fn` trong trait** — ổn định từ Rust 1.75 — cho phép khai báo trực tiếp:

```rust
trait KhoGiaoDich {
    async fn lay(&self, ma: u64) -> Option<GiaoDich>;
}
```

Trước đó, phải dùng crate `async-trait` với một macro đóng hộp mọi future. Chương 17 có ví dụ cụ thể.

## Góc chuyên sâu: future là máy trạng thái

Điều làm async của Rust khác biệt so với hầu hết ngôn ngữ khác nằm ở cách nó được biên dịch.

Trình biên dịch biến mỗi `async fn` thành một **enum**: mỗi điểm `.await` trong hàm là một biến thể (một trạng thái), và các biến cục bộ còn sống qua điểm `.await` đó trở thành trường của biến thể. Future có một phương thức `poll()`: mỗi lần được gọi, nó chạy từ trạng thái hiện tại đến điểm `.await` tiếp theo. Nếu thứ đang chờ (dữ liệu socket, bộ hẹn giờ) chưa sẵn sàng, `poll` trả về `Poll::Pending` và đăng ký một `Waker` — một cách để runtime biết khi nào nên gọi lại. Khi I/O sẵn sàng, hệ điều hành báo cho runtime, runtime đánh thức tác vụ, và `poll` được gọi lại, tiếp tục từ đúng trạng thái đã dừng.

{{fig:ch16-trang-thai}}

{{fig:ch16-poll}}

Hệ quả của thiết kế này:

- **Kích thước của future được biết lúc biên dịch** — bằng kích thước trạng thái lớn nhất. Không có cấp phát heap nào cho mỗi lần `.await`. So sánh với goroutine của Go, mỗi cái có một stack riêng trên heap có thể tự lớn lên, hay coroutine của C++20, thường phải cấp phát frame trên heap.
- **Future tự tham chiếu không được di chuyển.** Nếu một biến trong future mượn một biến khác trong cùng future (ví dụ một slice trỏ vào một buffer cục bộ), thì di chuyển future sang chỗ khác trong bộ nhớ sẽ làm tham chiếu treo. Đó là lý do tồn tại kiểu `Pin`: một cam kết rằng giá trị sẽ không bao giờ bị di chuyển nữa. Bạn hiếm khi phải làm việc trực tiếp với `Pin`, nhưng sẽ thấy nó trong thông báo lỗi và chữ ký thư viện.
- **Hàm async đệ quy phải được đóng hộp** bằng `Box::pin`, vì một enum chứa chính nó sẽ có kích thước vô hạn — giống cây biểu thức ở chương 14.

Thiết kế "async không cần cấp phát" này là lý do async Rust chạy được trên vi điều khiển, và là lý do nó có thể đạt hiệu năng ngang hoặc vượt các framework C++ viết tay.

## Kiến trúc của dịch vụ trạng thái

Ghép mọi mảnh lại, khung của một dịch vụ async thường có bốn phần: vòng lặp nhận kết nối, một tác vụ cho mỗi kết nối, trạng thái dùng chung, và đường tắt máy êm ái.

```rust
let tat = CancellationToken::new();              // crate tokio-util
let nhom = TaskTracker::new();
loop {
    tokio::select! {
        _ = tin_hieu_tat() => break,
        Ok((ket_noi, _)) = cong.accept() => {
            let (tt, tat) = (Arc::clone(&trang_thai), tat.child_token());
            nhom.spawn(async move {
                tokio::select! {
                    _ = tat.cancelled() => {}
                    _ = phuc_vu(ket_noi, tt) => {}
                }
            });
        }
    }
}
tat.cancel();                                    // báo mọi tác vụ dừng
nhom.close();
nhom.wait().await;                               // chờ chúng dọn dẹp xong
```

Đoạn cuối hay bị quên nhất. Thiếu nó, mỗi lần triển khai phiên bản mới sẽ cắt ngang hàng nghìn yêu cầu đang dở.

## Khi nào *không* nên dùng async

Async là công cụ cho một loại bài toán cụ thể: **nhiều tác vụ phần lớn thời gian chờ I/O**. Ngoài loại bài toán đó, nó thường làm mọi thứ phức tạp hơn mà không được gì.

- **Tính toán nặng CPU** — nén ảnh, mã hóa, chạy mô hình học máy. Async không làm phép tính nhanh hơn. Tệ hơn, một tác vụ async tính toán liên tục hai giây sẽ chiếm một luồng worker suốt hai giây, chặn mọi tác vụ khác được lập lịch trên luồng đó. Hãy dùng luồng thường hoặc Rayon (chương 27), hoặc gói phần tính toán vào `tokio::task::spawn_blocking`.
- **Chương trình đơn giản, ít kết nối.** Một công cụ dòng lệnh đọc vài file, một dịch vụ nội bộ phục vụ vài chục request mỗi giây — luồng thường đơn giản hơn nhiều.
- **Khi bạn chưa sẵn sàng trả giá về độ phức tạp.** Lỗi lifetime trong code async khó hiểu hơn, stack trace dài và khó đọc hơn, và bạn phải chọn runtime. Đây là những cái giá thật.

Nhóm của Minh dùng async cho tầng mạng của dịch vụ trạng thái, nhưng phần kiểm tra chữ ký số — tính toán nặng — được đẩy sang một thread pool riêng qua `spawn_blocking`.

## Lỗi thường gặp

- **Gọi hàm chặn bên trong async.** `std::thread::sleep`, `std::fs::read` một file lớn, hay một vòng lặp tính toán dài sẽ chặn cả luồng worker. Dùng phiên bản async (`tokio::time::sleep`, `tokio::fs::read`) hoặc `spawn_blocking`.
- **Giữ `std::sync::MutexGuard` qua `.await`.** Future không còn là `Send` (không gửi sang luồng khác được), hoặc tệ hơn là deadlock nếu tác vụ khác trên cùng luồng cố khóa. Thu hẹp phạm vi của guard để nó bị drop trước `.await`; chỉ dùng `tokio::sync::Mutex` khi thật sự cần giữ khóa qua `.await`.
- **Quên `.await`.** Future không bao giờ chạy. Trình biên dịch cảnh báo `unused_must_use`.
- **Hủy giữa chừng làm mất dữ liệu.** Khi `select!` drop một future đang đọc dở từ socket, phần dữ liệu đã đọc có thể bị mất. Tài liệu Tokio ghi rõ hàm nào là *cancellation safe*; hãy kiểm tra trước khi dùng trong `select!`.

## Bài tập

1. Viết hàm tải "song song có giới hạn": chạy 100 tác vụ giả lập nhưng không quá 10 tác vụ cùng lúc. (Gợi ý: `tokio::sync::Semaphore`.)
2. Dùng `tokio::select!` đọc từ hai channel, ưu tiên channel "khẩn cấp" khi cả hai cùng có dữ liệu. (Gợi ý: `biased;`.)
3. Đặt một vòng lặp tính toán hai giây bên trong `tokio::spawn`, trong khi một tác vụ khác cần in ra mỗi 100 ms. Quan sát độ trễ. Sửa bằng `spawn_blocking`.
4. Viết lại ví dụ bằng runtime `smol` và so sánh API.
5. Viết một hàm async gọi "ngân hàng giả lập" với timeout 2 giây và thử lại tối đa 3 lần, mỗi lần chờ lâu hơn (exponential backoff).

## Lời giải tham khảo

{{bin:chapter-16/loi_giai_ch16}}

{{out:chapter-16/loi_giai_ch16}}

- **Bài 1.** `Semaphore` phát tối đa mười "vé". Vé là một giá trị RAII: tác vụ xong, hoặc bị hủy, hoặc panic, vé đều tự được trả lại.
- **Bài 2.** Không có `biased;`, `select!` chọn ngẫu nhiên giữa các nhánh sẵn sàng để không nhánh nào bị bỏ đói. Có nó, bạn nhận luôn trách nhiệm ấy: nếu kênh khẩn cấp không bao giờ ngơi, kênh thường sẽ không bao giờ được phục vụ.
- **Bài 3.** Cách sửa là `tokio::task::spawn_blocking(tinh_nang).await`. Trên runtime nhiều luồng bạn có thể không thấy độ trễ ngay; hãy thử với `#[tokio::main(flavor = "current_thread")]` để thấy rõ.
- **Bài 5.** Trong hệ thống thật, thêm một khoảng ngẫu nhiên (*jitter*) vào thời gian chờ để hàng nghìn máy khách không thử lại cùng một lúc. Và chỉ thử lại những thao tác an toàn khi lặp: *hỏi trạng thái* thì được, *trừ tiền* thì phải có mã chống trùng.

## Tóm tắt

- Future trong Rust lười: gọi hàm async chỉ tạo future, phải `.await` hoặc giao cho runtime mới chạy. Rust không có runtime tích hợp; Tokio là lựa chọn phổ biến nhất.
- Async cho phép nhiều tác vụ nhẹ chạy trên ít luồng — lý tưởng cho dịch vụ mạng nhiều kết nối. Hủy một tác vụ chỉ đơn giản là drop future.
- Future được biên dịch thành máy trạng thái có kích thước biết trước, không cấp phát heap cho mỗi `.await`.
- Async closure (1.85) và `async fn` trong trait làm code async tự nhiên hơn.
- Đừng dùng async cho việc nặng CPU, và đừng gọi hàm chặn bên trong async.

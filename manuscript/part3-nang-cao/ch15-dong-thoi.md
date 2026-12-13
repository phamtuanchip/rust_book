---
chapter: 15
title: "Lập trình đồng thời không sợ hãi"
part: 3
code: code/chapter-15
summary: "Con ma tối thứ Sáu là một data race. Trong Rust, đoạn code sinh ra nó không biên dịch được."
---

# Chương 15. Lập trình đồng thời không sợ hãi

## Mục tiêu

CPU trong máy chủ của bạn có hàng chục nhân, laptop có tám hay mười sáu. Muốn tận dụng chúng, chương trình phải làm nhiều việc cùng lúc. Và lập trình đồng thời, trong hầu hết ngôn ngữ, là nơi những lỗi khó tìm nhất sinh sôi. Chương này cho thấy vì sao Rust gọi khả năng của mình là *fearless concurrency* — đồng thời không sợ hãi. Đọc xong, bạn sẽ:

- tạo luồng, truyền thông điệp giữa các luồng bằng channel, và chia sẻ trạng thái bằng `Arc<Mutex<T>>`;
- hiểu `Send` và `Sync` — hai trait nhỏ bé là nền tảng cho việc Rust chặn data race ngay lúc biên dịch;
- dùng scoped thread, atomic, `RwLock`, `LazyLock`, và `Atomic*::update` mới của **Rust 1.95**;
- biết về *memory ordering* ở mức đủ dùng — và khi nào nên tránh xa nó.

## Câu chuyện: lỗi chỉ xảy ra lúc 9 giờ tối thứ Sáu

Dịch vụ trạng thái giao dịch bằng Go có một lỗi mà cả nhóm gọi đùa là "con ma tối thứ Sáu". Khoảng một đến hai lần mỗi tháng, luôn vào giờ cao điểm, một vài giao dịch bị báo trạng thái sai — đã thanh toán nhưng hiển thị là đang chờ. Không thể tái hiện trên môi trường thử nghiệm. Khi bật thêm log để điều tra, lỗi biến mất. Khi tắt log, nó quay lại.

Sau ba tuần, Minh tìm ra nguyên nhân: hai goroutine cùng cập nhật một struct trạng thái — một goroutine nhận phản hồi từ ngân hàng, một goroutine xử lý timeout. Chúng dùng chung một `sync.Mutex`, nhưng một đoạn code được thêm vào hai năm trước đọc trường `status` *trước khi* khóa, để "tối ưu". Khi hai goroutine chen vào đúng khoảnh khắc đó, một thay đổi bị ghi đè. Bộ phát hiện race của Go (`go test -race`) bắt được lỗi này — nhưng chỉ khi test đi qua đúng đường code đó với đúng thời điểm đó, và bộ test chưa bao giờ làm vậy.

Đây là định nghĩa của **data race**: hai luồng truy cập cùng một vùng nhớ, ít nhất một bên ghi, mà không có đồng bộ. Đó là loại lỗi tệ nhất trong lập trình: không tái hiện được, biến mất khi bạn quan sát nó (vì quan sát làm thay đổi thời điểm), và xuất hiện lại trên production lúc tải cao nhất.

{{fig:ch15-race}}

Trong Rust, đoạn code "tối ưu" kia không biên dịch được. Không phải vì có công cụ phân tích nào chạy thêm, mà vì trong Rust, **dữ liệu được bảo vệ nằm bên trong mutex** — không có cách nào chạm vào nó mà không khóa.

Cần nói rõ: Rust không làm cho lập trình đồng thời trở nên *dễ*. Deadlock vẫn có thể xảy ra. Lỗi logic — xử lý sai thứ tự sự kiện — vẫn có thể xảy ra. Nhưng data race, loại lỗi làm hỏng bộ nhớ một cách âm thầm, thì không.

## Kiến thức

### 1. Thread, channel và Mutex

{{bin:chapter-15/threads_channels}}

{{out:chapter-15/threads_channels}}

**Tạo luồng.** `thread::spawn(move || ...)` chạy closure trên một luồng hệ điều hành mới, và trả về một `JoinHandle` để bạn chờ luồng kết thúc và lấy kết quả. Như chương 10 đã giải thích, closure phải thỏa mãn `'static` — không mượn biến ngắn hạn nào — vì luồng mới có thể sống lâu hơn hàm tạo ra nó. Từ khóa `move` chuyển quyền sở hữu những biến closure dùng vào bên trong nó.

**Channel: chia sẻ bằng cách giao tiếp.** Có một câu nói nổi tiếng của cộng đồng Go: *"Đừng giao tiếp bằng cách chia sẻ bộ nhớ; hãy chia sẻ bộ nhớ bằng cách giao tiếp."* Rust hỗ trợ triết lý này qua channel. `mpsc::channel()` tạo một kênh *multi-producer, single-consumer*: nhiều luồng gửi, một luồng nhận. Mỗi luồng gửi cần một bản sao của đầu gửi, tạo bằng `tx.clone()`.

Điều khác biệt quan trọng so với Go: khi bạn gửi một giá trị qua channel trong Rust, **quyền sở hữu được chuyển** sang luồng nhận. Luồng gửi không còn dùng được giá trị đó nữa — trình biên dịch đảm bảo. Trong Go, bạn có thể gửi một con trỏ qua channel rồi tiếp tục sửa đối tượng nó trỏ tới, và có ngay một data race. Trong Rust, điều đó không thể xảy ra.

{{fig:ch15-channel}}

Khi mọi đầu gửi bị drop, vòng lặp `for` trên `rx.iter()` tự kết thúc — không cần tín hiệu "đóng kênh" riêng.

**`Arc<Mutex<T>>`: chia sẻ trạng thái.** Khi nhiều luồng thật sự cần cùng sửa một dữ liệu, ta kết hợp hai thứ từ chương 14 và chương này: `Arc` để nhiều luồng cùng sở hữu, `Mutex` để chỉ một luồng sửa tại một thời điểm.

Hãy chú ý cách `Mutex` của Rust khác với hầu hết ngôn ngữ khác. Trong C, C++, Java hay Go, mutex và dữ liệu nó bảo vệ là hai thứ tách rời, chỉ liên kết với nhau bằng *quy ước* — một comment kiểu "trường `status` được bảo vệ bởi `mu`". Không có gì ngăn bạn đọc `status` mà quên khóa `mu` — chính là lỗi "con ma tối thứ Sáu".

Trong Rust, `Mutex<u64>` **chứa** giá trị `u64` bên trong. Cách duy nhất để chạm vào giá trị là gọi `lock()`, nhận về một `MutexGuard`, và truy cập qua guard đó. Khi guard bị drop — ở cuối phạm vi — khóa tự động mở (RAII, chương 4). Không thể quên khóa, không thể quên mở khóa.

{{fig:ch15-mutex}}

Kết quả trong output: `bo dem = 80000`, đúng bằng 8 luồng nhân 10 000 lần tăng. Không mất lần tăng nào.

:::meo Giữ khóa càng ngắn càng tốt
Guard mở khóa khi bị drop, và thường là ở *cuối khối*, không phải ngay sau lần dùng cuối. Muốn mở sớm, hãy tạo một khối riêng hoặc gọi `drop(guard)`:

```rust
let ban_sao = {
    let g = trang_thai.lock().unwrap();
    g.tom_tat()              // lấy đúng thứ cần
};                           // khóa mở ở đây
gui_qua_mang(&ban_sao);      // việc chậm làm ngoài khóa
```
:::

### 2. `Send` và `Sync`: nền móng vô hình

Toàn bộ "an toàn đồng thời" của Rust dựa trên hai trait đánh dấu (*marker trait*) không có phương thức nào:

- **`T: Send`** — có thể chuyển quyền sở hữu một `T` sang luồng khác một cách an toàn.
- **`T: Sync`** — có thể chia sẻ `&T` giữa nhiều luồng một cách an toàn. (Định nghĩa chính thức: `T: Sync` khi và chỉ khi `&T: Send`.)

Bạn gần như không bao giờ phải tự cài hai trait này. Trình biên dịch tự suy ra chúng từ các trường: một struct là `Send` nếu mọi trường của nó là `Send`. Hầu hết kiểu đều là cả hai. Những ngoại lệ đáng chú ý:

- `Rc<T>` không phải `Send`, vì bộ đếm của nó không nguyên tử. Hai luồng cùng tăng bộ đếm có thể làm hỏng nó.
- `RefCell<T>` không phải `Sync`, vì bộ đếm mượn của nó không nguyên tử.
- Con trỏ thô `*const T`, `*mut T` không phải cả hai, vì trình biên dịch không biết chúng trỏ tới đâu.

`thread::spawn` yêu cầu closure của nó phải là `Send`. Nếu closure chứa một `Rc`, bạn nhận được:

```text
error[E0277]: `Rc<i32>` cannot be sent between threads safely
```

Đây là điều đáng kinh ngạc nhất về mô hình đồng thời của Rust: **không có runtime nào kiểm tra gì cả**. Không có bộ phát hiện race chạy song song, không có chi phí lúc chạy. Hai trait đánh dấu, kết hợp với quy tắc mượn của chương 5 ("hoặc nhiều người đọc, hoặc một người ghi"), là đủ để trình biên dịch chứng minh chương trình không có data race.

### 3. Scoped thread, atomic, RwLock, LazyLock

{{bin:chapter-15/atomics_scoped}}

{{out:chapter-15/atomics_scoped}}

**Scoped thread.** Yêu cầu `'static` của `thread::spawn` nhiều khi phiền phức: bạn có một mảng dữ liệu trên stack và muốn chia nó cho bốn luồng xử lý, nhưng không thể mượn nó, nên phải bọc trong `Arc`. `thread::scope` (ổn định từ Rust 1.63) giải quyết điều này. Mọi luồng tạo ra trong một scope **chắc chắn kết thúc** trước khi scope trả về — trình biên dịch đảm bảo. Vì vậy các luồng được phép mượn biến trên stack của hàm bao ngoài, như `du_lieu` và `tong` trong ví dụ, mà không cần `Arc`, không cần `'static`. Đây là cách viết đơn giản và hiệu quả nhất cho bài toán "chia việc cho nhiều luồng rồi gom kết quả".

**Atomic.** Với những dữ liệu đơn giản như bộ đếm hay cờ, khóa là quá nặng. Các kiểu `AtomicU64`, `AtomicUsize`, `AtomicBool`... dùng lệnh nguyên tử của CPU: `fetch_add` cộng một giá trị và trả về giá trị cũ, trong một thao tác không thể bị chen ngang.

**`Atomic*::update`** — mới ở **Rust 1.95** — cho phép thực hiện một thao tác đọc–sửa–ghi bất kỳ một cách nguyên tử bằng một closure:

```rust
max.update(Ordering::AcqRel, Ordering::Acquire, |cu| cu.max(moi));
```

Bên trong là một vòng *compare-and-swap*: đọc giá trị hiện tại, tính giá trị mới bằng closure, rồi chỉ ghi nếu giá trị vẫn chưa bị luồng khác thay đổi; nếu đã bị thay đổi, thử lại. Trước 1.95, bạn phải dùng `fetch_update` trả về `Result`, khá rườm rà cho trường hợp phổ biến. `try_update` là phiên bản cho phép closure từ chối cập nhật.

**`RwLock`.** Giống `Mutex`, nhưng phân biệt đọc và ghi: nhiều luồng có thể cùng đọc, hoặc một luồng ghi. Lại là quy tắc mượn của chương 5, áp dụng lúc chạy cho đa luồng. Phù hợp khi dữ liệu được đọc nhiều hơn ghi rất nhiều — ví dụ bảng định tuyến ngân hàng, thay đổi vài lần mỗi ngày nhưng được đọc hàng triệu lần.

**`LazyLock`.** Một biến `static` được khởi tạo vào lần đầu tiên được dùng, an toàn đa luồng, và chắc chắn chỉ khởi tạo đúng một lần. Output cho thấy dòng "khoi tao cau hinh" chỉ in một lần dù cấu hình được dùng nhiều lần.

### 4. Memory ordering — mức đủ dùng

Mỗi thao tác atomic nhận một tham số `Ordering`. Đây là một trong những chủ đề khó nhất của lập trình hệ thống, vì nó liên quan đến việc CPU và trình biên dịch được phép *sắp xếp lại* các thao tác bộ nhớ để tối ưu. Bảng sau là mức tối thiểu bạn cần biết:

| Ordering | Đảm bảo | Dùng cho |
|---|---|---|
| `Relaxed` | Chỉ tính nguyên tử của chính thao tác đó | Bộ đếm thống kê |
| `Release` (ghi) + `Acquire` (đọc) | Mọi thao tác ghi trước `Release` đều thấy được sau `Acquire` tương ứng | Cờ "dữ liệu đã sẵn sàng", khóa tự viết |
| `AcqRel` | Cả hai, cho thao tác đọc–sửa–ghi | `update`, `compare_exchange` |
| `SeqCst` | Một thứ tự toàn cục duy nhất cho mọi luồng | Khi không chắc; chậm nhất |

Ví dụ kinh điển về sai lầm: luồng A ghi dữ liệu vào một bộ đệm, rồi đặt cờ `san_sang = true` bằng `Relaxed`. Luồng B thấy cờ `true` và đọc bộ đệm — nhưng có thể thấy dữ liệu *cũ*, vì `Relaxed` không đảm bảo thao tác ghi bộ đệm "đến trước" thao tác ghi cờ từ góc nhìn của luồng B. Dùng `Release` khi ghi cờ và `Acquire` khi đọc cờ sẽ sửa lỗi này.

{{fig:ch15-release}}

Lời khuyên thực tế: **nếu không chắc, hãy dùng `Mutex`**. Mutex trong Rust rất nhanh khi không có tranh chấp, và đúng một cách hiển nhiên. Viết cấu trúc dữ liệu lock-free đúng là việc cực kỳ khó, ngay cả với chuyên gia. Nếu bạn thật sự cần, hãy đọc *Rust Atomics and Locks* của Mara Bos — trưởng nhóm thư viện chuẩn Rust — trước khi bắt đầu. Cuốn sách được đọc miễn phí trực tuyến.

### 5. Chọn công cụ nào?

| Tình huống | Dùng |
|---|---|
| Chia một mảng lớn cho các nhân CPU rồi gom kết quả | `thread::scope`, hoặc Rayon (chương 27) |
| Một bên sản xuất, một bên tiêu thụ | channel |
| Bộ đếm, cờ dừng | `AtomicU64`, `AtomicBool` |
| Cấu hình chỉ đọc | `Arc<T>` |
| Bảng dùng chung, đọc và ghi đều thường xuyên | `Arc<Mutex<T>>` |
| Bảng dùng chung, đọc áp đảo | `Arc<RwLock<T>>` |
| Giá trị toàn cục tính một lần | `LazyLock` |
| Chờ hàng nghìn kết nối mạng | async (chương 16), không phải luồng |

:::thuc-te Phương án đơn giản thường thắng
Vy từng đề xuất thay `Mutex<HashMap>` của bảng trạng thái bằng một cấu trúc lock-free tìm thấy trên mạng. Chị Lan bảo đo trước. Kết quả: luồng chờ khóa chưa tới một phần trăm thời gian. Nhóm giữ `Mutex`, và chỉ chia bảng thành nhiều mảnh, mỗi mảnh một khóa, khi số liệu đòi hỏi. Chương 24 kể tiếp câu chuyện này.
:::

## Góc chuyên sâu: `Mutex` của Rust chỉ là một số nguyên

Bạn có thể nghĩ mutex là một đối tượng nặng của hệ điều hành. Từ Rust 1.62, `std::sync::Mutex` trên Linux chỉ là một `AtomicU32`, dùng cơ chế **futex** (*fast userspace mutex*) của nhân Linux. Khi không có tranh chấp — trường hợp phổ biến nhất — khóa chỉ là một lệnh `compare_exchange` duy nhất, hoàn toàn không gọi hệ điều hành. Chỉ khi có luồng khác đang giữ khóa, luồng chờ mới gọi `futex_wait` để hệ điều hành cho nó ngủ. Trên Windows, Rust dùng `SRWLOCK`; trên macOS dùng `os_unfair_lock`. `Mutex<T>` không cấp phát gì trên heap.

**Poisoning.** Có một chi tiết đặc biệt: nếu một luồng panic trong khi đang giữ khóa, mutex bị đánh dấu là "đầu độc" (*poisoned*). Lần `lock()` tiếp theo trả về `Err(PoisonError)`, để báo cho bạn biết dữ liệu bên trong có thể đang ở trạng thái dở dang — ví dụ, luồng kia panic giữa chừng khi đang cập nhật hai trường liên quan. Đó là lý do bạn thấy `.unwrap()` sau mỗi `lock()` trong code Rust: trong phần lớn trường hợp, nếu một luồng đã panic khi giữ khóa, chương trình đã có bug, và dừng lại là hợp lý.

## Lỗi thường gặp

- **Giữ `MutexGuard` qua một thao tác chậm** (đọc file, gọi mạng, `sleep`). Mọi luồng khác phải chờ. Lấy dữ liệu cần thiết ra, để guard bị drop sớm, rồi mới làm việc chậm.
- **Deadlock do khóa hai mutex theo thứ tự khác nhau ở hai nơi.** Luồng 1 khóa A rồi chờ B; luồng 2 khóa B rồi chờ A. Rust không ngăn được điều này. Quy tắc: luôn khóa theo một thứ tự cố định trong toàn bộ chương trình.

{{fig:ch15-deadlock}}
- **Dùng `std::sync::Mutex` trong code async và giữ nó qua `.await`.** Xem chương 16.
- **Dùng `Relaxed` cho cờ đồng bộ dữ liệu.** Luồng đọc thấy cờ nhưng chưa thấy dữ liệu. Dùng `Release`/`Acquire`.

## Bài tập

1. Viết chương trình đếm từ trong tám file song song bằng `thread::scope`: mỗi luồng một `HashMap` riêng, gộp kết quả ở cuối. Vì sao cách này nhanh hơn một `Mutex<HashMap>` chung?
2. Cài một "thread pool" tối giản: N worker nhận việc qua `mpsc::Receiver<Box<dyn FnOnce() + Send>>` bọc trong `Arc<Mutex<_>>`.
3. Dùng `AtomicU64::update` cài một bộ đếm có trần, không bao giờ vượt quá 1000.
4. Cố ý tạo deadlock với hai `Mutex` và hai luồng. Rồi sửa bằng thứ tự khóa cố định.
5. Viết lại "con ma tối thứ Sáu" bằng Rust: một struct trạng thái với hai luồng cập nhật. Thử đọc trường trạng thái mà không khóa. Trình biên dịch nói gì?

## Lời giải tham khảo

{{bin:chapter-15/loi_giai_ch15}}

{{out:chapter-15/loi_giai_ch15}}

- **Bài 1.** Mỗi luồng một bảng riêng thì không ai chờ ai; chỉ có bước gộp là tuần tự. Với một `Mutex` chung, mỗi *từ* phải lấy khóa một lần, và các luồng gần như xếp hàng. Chú ý `.collect()` sau `.map(spawn)`: iterator lười, thiếu nó thì từng luồng được tạo rồi chờ xong mới tới luồng kế tiếp.
- **Bài 2.** Câu lệnh `let viec = nhan.lock().unwrap().recv();` thả khóa ở dấu chấm phẩy. Nếu viết `while let Ok(viec) = nhan.lock().unwrap().recv()`, guard tạm sống hết thân vòng lặp và cả nhóm thợ chỉ làm được một việc mỗi lúc. Đây là một trong những lỗi tinh vi nhất của người mới.
- **Bài 4.** Sắp thứ tự khóa theo mã tài khoản. Tổng số dư cuối cùng không đổi, và chương trình luôn kết thúc.
- **Bài 5.** Không có phương thức nào cho bạn đọc trường mà không khóa: `E0609`, hoặc `E0599`, tùy cách bạn thử. Lỗi của "con ma tối thứ Sáu" không có cú pháp để viết ra.

## Tóm tắt

- Channel chuyển quyền sở hữu giữa các luồng; `Arc<Mutex<T>>` chia sẻ trạng thái, với dữ liệu nằm *bên trong* khóa — không thể chạm vào mà không khóa.
- `Send` và `Sync`, cùng với quy tắc mượn, cho phép trình biên dịch chứng minh không có data race — không cần runtime nào kiểm tra.
- Scoped thread cho phép mượn dữ liệu trên stack; atomic cho bộ đếm và cờ; `RwLock` khi đọc nhiều ghi ít; `LazyLock` cho khởi tạo một lần.
- Memory ordering khó; nếu không chắc, hãy dùng `Mutex`.
- Rust ngăn data race, nhưng không ngăn deadlock hay lỗi logic.

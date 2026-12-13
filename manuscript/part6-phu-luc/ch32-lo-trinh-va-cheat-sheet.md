---
chapter: 32
title: "Lộ trình học tiếp và cheat sheet"
part: 6
code: code/chapter-32
summary: "Một tấm bảng trắng, hai cột: những gì đã đổi, và những gì cố ý không đổi. Kèm cheat sheet và lộ trình học tiếp."
---

# Chương 32. Lộ trình học tiếp và cheat sheet

## Mục tiêu

Đây là chương cuối. Nó không dạy thêm khái niệm mới nào, mà làm ba việc:

- khép lại câu chuyện đã theo bạn suốt cuốn sách;
- ôn lại các ý chính qua một chương trình nhỏ, và cung cấp một cheat sheet để bạn tra nhanh cú pháp, kiểu dữ liệu và lệnh Cargo;
- gợi ý lộ trình học tiếp theo từng hướng nghề nghiệp, cùng vài lời khuyên về việc viết Rust trong thời đại có AI agent.

## Câu chuyện: một năm sau

Một năm sau đêm thứ Bảy mà thư viện thẻ bằng C làm sập hệ thống thanh toán, anh Khoa tổ chức một buổi họp tổng kết. Không có slide. Chỉ có một bảng trắng và năm người: anh Khoa, chị Lan, Minh, Vy và anh Tùng.

Anh Khoa viết lên bảng những gì đã thay đổi.

**Thư viện thẻ** — chín nghìn dòng Rust, bốn mươi ba dòng `unsafe`, thay thế hoàn toàn bản C mà bảy dịch vụ không phải sửa một dòng nào. Mười hai lỗi bảy năm tuổi của bản C được phát hiện trong lúc chạy song song. Không có sự cố bộ nhớ nào kể từ khi chuyển.

**Dịch vụ trạng thái giao dịch** — viết lại từ Go. Độ trễ p99 giảm từ những chiếc gai 60 ms xuống ổn định ở 4 ms. Bộ nhớ giảm còn một phần ba.

**Firmware máy POS** — đang triển khai dần cho hai mươi nghìn máy, viết bằng Rust `no_std` với Embassy. Lỗi tràn bộ đệm đè khóa mã hóa không thể xảy ra nữa — không phải vì ai đó cẩn thận hơn, mà vì không có đường nào trong code dẫn tới nó.

**Chống gian lận thời gian thực** — mô hình từng phải tắt vào giờ cao điểm giờ chạy cho mọi giao dịch, trên GPU, trực tiếp từ dịch vụ thanh toán Rust.

**CI** — từ bốn phút xuống dưới một phút. Vy không còn đi pha cà phê sau mỗi lần đẩy code.

Rồi anh Khoa viết những gì *không* thay đổi.

Dịch vụ báo cáo nội bộ vẫn viết bằng Python — nó chạy mỗi đêm một lần, chậm vài phút cũng không sao, và nhóm dữ liệu viết Python nhanh hơn nhiều. Cổng quản trị web vẫn là TypeScript. Ba dịch vụ Go nhỏ vẫn là Go — chúng chạy ổn định, ít thay đổi, và không có lý do gì để động vào. Không ai đề xuất viết lại chúng.

{{fig:ch32-truoc-sau}}

— Đây là điều tôi muốn mọi người nhớ, — anh Khoa nói, gõ bút vào cột thứ hai. — Chúng ta không chuyển sang Rust. Chúng ta chuyển *những phần cần Rust* sang Rust.

Chị Lan bổ sung một điều mà chị đã nghĩ suốt năm qua:

— Cái làm chị ngạc nhiên nhất không phải tốc độ hay an toàn. Mà là chị không còn sợ sửa code nữa. Hồi viết C, mỗi lần refactor là một lần cầu nguyện. Giờ chị sửa, trình biên dịch phàn nàn, chị sửa tiếp cho đến khi nó im — và chị biết những thứ nó kiểm tra là đúng.

Vy giơ tay — cô vẫn giữ thói quen đó từ những ngày đầu:

— Em nghĩ tụi em sẽ không làm được nếu không có AI. Nhưng em cũng nghĩ AI sẽ không làm được nếu không có tụi em. AI viết bản nháp. Trình biên dịch tìm chỗ sai. Còn tụi em phải hiểu *vì sao* nó sai — và đó là phần em học được nhiều nhất trong năm nay.

Minh không nói gì nhiều. Điện thoại của anh nằm úp trên bàn. Nó không rung lúc hai giờ sáng nữa — không phải vì hệ thống không bao giờ có sự cố, mà vì những sự cố còn lại là lỗi cấu hình, lỗi nghiệp vụ, lỗi của đối tác: những thứ có thể đọc log mà hiểu được. Loại sự cố "bộ nhớ bị hỏng, không ai biết vì sao" đã biến mất khỏi những phần hệ thống được viết lại.

Câu chuyện của họ là hư cấu. Nhưng mỗi mảnh ghép trong đó — đêm sập vì lỗi C, những chiếc gai GC, bản dịch AI đầy lỗi biên dịch, mười hai lỗi cũ được tìm ra khi chạy song song, công cụ nhanh hơn trăm lần, GPU gọi thẳng từ dịch vụ — đều đã xảy ra, ở đâu đó, với những đội ngũ thật, như các chương trong Phần 4 và Phần 5 đã kể.

## Cả cuốn sách trên một trang

{{fig:ch32-ban-do}}

Nếu có ngày bạn quay lại sách để tra một chuyện cụ thể, đây là lối tắt:

| Bạn đang gặp | Đọc lại |
|---|---|
| Borrow checker từ chối, không hiểu vì sao | Chương 4, 5, rồi 10 |
| Không biết trả lỗi thế nào cho gọn | Chương 7 |
| Phân vân giữa generic và `dyn` | Chương 9, 17 |
| Phải dịch code C sang Rust | Chương 13, 19, 20, 25 |
| Chương trình đa luồng bị treo | Chương 15 |
| Dịch vụ async bỗng dưng chậm | Chương 16, 24 |
| Code đúng nhưng chậm | Chương 21, 27 |
| Phải thuyết phục sếp | Chương 23 |
| Có GPU mà chưa biết dùng vào đâu | Chương 28, 31 |

## Một chương trình gói gọn cuốn sách

{{bin:chapter-32/tong_ket}}

{{out:chapter-32/tong_ket}}

Chương trình đọc một đoạn log, phân loại theo mức độ, bỏ qua những dòng sai định dạng, và xử lý song song. Chưa tới một trăm dòng, nhưng nó dùng gần như mọi thứ trong Phần 1 và 2:

- `enum` cùng `match` phủ hết mọi trường hợp (chương 6) — trình biên dịch nhắc bạn nếu thêm một mức độ log mới mà quên xử lý;
- `let-else` để thoát sớm khi dòng sai định dạng (chương 6);
- một kiểu lỗi tự định nghĩa có cài `Display` (chương 7);
- `BTreeMap` cùng entry API để nhóm kết quả theo thứ tự (chương 8);
- struct `DongLog<'a>` *mượn* dữ liệu từ chuỗi gốc thay vì sao chép, với lifetime nói rõ điều đó (chương 10);
- iterator để biến đổi và lọc (chương 11);
- scoped thread mượn dữ liệu trên stack mà không cần `Arc` (chương 15).

Nếu bạn đọc chương trình đó và hiểu vì sao mỗi dòng được viết như vậy, bạn đã nắm được phần cốt lõi của Rust.

## Cheat sheet

### Ownership & borrowing
| Viết | Nghĩa |
|---|---|
| `let b = a;` | Move (nếu `a` không `Copy`) |
| `a.clone()` | Sao chép sâu, tường minh |
| `&a` / `&mut a` | Mượn đọc (nhiều) / mượn ghi (một) |
| `fn f(s: &str)`, `fn f(v: &[T])` | Nhận mượn — linh hoạt nhất |
| `fn f(s: String)` | Nhận quyền sở hữu |
| `Box<T>` / `Rc<T>` / `Arc<T>` | Heap một chủ / nhiều chủ một luồng / nhiều chủ đa luồng |
| `Cell` / `RefCell` / `Mutex` / `RwLock` | Sửa qua `&T` |

Không chắc nên dùng kiểu nào? Đi theo sơ đồ này:

{{fig:ch32-chon-con-tro}}

### Đọc thông báo lỗi
Những mã lỗi bạn sẽ gặp nhiều nhất trong vài tháng đầu. Gõ `rustc --explain E0502` để xem giải thích đầy đủ.

| Mã | Trình biên dịch đang nói | Thử cách này trước |
|---|---|---|
| E0382 | Giá trị đã chuyển chủ mà vẫn bị dùng | Mượn bằng `&`; `clone` chỉ khi thật sự cần hai bản |
| E0499 | Hai `&mut` cùng lúc | Thu ngắn phạm vi của mượn thứ nhất; `split_at_mut` |
| E0502 | Vừa đọc vừa ghi | Lấy giá trị ra trước, rồi mới sửa |
| E0505 | Chuyển chủ khi còn người mượn | Dùng xong mượn rồi mới chuyển |
| E0597 | Giá trị chết trước người mượn | Khai báo nó ở phạm vi ngoài |
| E0106 | Thiếu lifetime | Thêm `'a`, hoặc trả về kiểu sở hữu |
| E0277 | Kiểu chưa cài trait cần có | Đọc dòng `required by`; thường là thiếu `derive` hoặc `Send` |
| E0308 | Sai kiểu | So dòng `expected` với dòng `found` |
| E0004 | `match` chưa phủ hết | Thêm nhánh; đừng vội dùng `_` |

### Lỗi
| Viết | Nghĩa |
|---|---|
| `Option<T>`: `Some(x)`, `None` | Có thể vắng mặt |
| `Result<T, E>`: `Ok(x)`, `Err(e)` | Có thể lỗi |
| `x?` | Trả lỗi lên trên (tự `From`) |
| `.ok_or(e)`, `.map_err(f)`, `.context(...)` (anyhow) | Đổi/ thêm ngữ cảnh lỗi |
| `let Some(x) = y else { return ... };` | let-else |
| `-> !` | Không bao giờ trả về (1.100) |

### Pattern
```rust
match v {
    0 => {}
    1..=9 => {}
    n @ 10..=99 if n % 2 == 0 => {}
    [dau, .., cuoi] => {}             // slice
    Some(s) if let Ok(n) = s.parse::<i32>() => {}   // if-let guard (1.95)
    _ => {}
}
if let Some(a) = x && let Ok(b) = a.parse::<u8>() && b > 3 { }   // let chains (1.88)
```

### Trait hay dùng
`Debug, Display, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Default, From/Into, TryFrom, AsRef, Deref, Iterator, IntoIterator, Drop, Send, Sync, Error, Future`

### Iterator
`iter / iter_mut / into_iter · map · filter · filter_map · flat_map · enumerate · zip · chain · take · skip · take_while · scan · rev · windows · chunks · array_windows · fold · sum · count · min/max(_by_key) · any · all · find · position · partition · collect`

### Cargo
Mỗi dòng là **một lệnh riêng**, không nối bằng dấu pipe. Thay tên project, crate hoặc binary bằng tên của bạn.

```bash
cargo new hello
cargo check
cargo test
cargo clippy
cargo fmt
cargo doc --open
cargo add serde --features derive
cargo tree
cargo build --release
cargo run --release --bin xin_chao
rustup component add clippy rustfmt
```

Lệnh `--bin xin_chao` dùng trong thư mục `code` của repo sách; các lệnh khác chạy trong crate/workspace phù hợp.

### Đồng thời
```rust
thread::scope(|s| { s.spawn(|| ...); });          // mượn dữ liệu stack
let (tx, rx) = mpsc::channel();                   // truyền quyền sở hữu
let shared = Arc::new(Mutex::new(0));             // chia sẻ + sửa
xs.par_iter().map(f).sum::<u64>();                // Rayon
tokio::join!(a(), b());  tokio::spawn(async move { ... });   // async
```

### GPU (wgpu)
`Instance → Adapter → (Device, Queue) → Buffer → ShaderModule (WGSL) → ComputePipeline → BindGroup → CommandEncoder/ComputePass → dispatch_workgroups → submit → map_async + poll → đọc`

## Lộ trình học tiếp
| Hướng | Học tiếp | Dự án luyện tập |
|---|---|---|
| **Backend / dịch vụ mạng** | Tokio sâu, axum, tower, sqlx, tracing, OpenTelemetry | API REST + PostgreSQL; proxy có pool kết nối (chương 24) |
| **Hệ thống / hạ tầng** | *Rust Atomics and Locks*, io_uring, eBPF (aya), rust-vmm | Key-value store; thread pool; parser giao thức |
| **Nhúng** | embedded-hal, Embassy, RTIC, probe-rs, defmt | Trạm đo cảm biến trên Raspberry Pi Pico 2 / ESP32-C3 |
| **Nhân Linux** | Rust-for-Linux, crate `kernel` | Driver ví dụ trong `samples/rust` của nhân |
| **Công cụ dev** | Parser (logos, winnow, chumsky), arena, Salsa (tính toán tăng dần), PyO3, napi-rs | Linter/formatter cho một ngôn ngữ nhỏ |
| **GPU / HPC / ML** | wgpu sâu, rust-gpu, cudarc, Burn, Candle, CubeCL | Kernel nhân ma trận tối ưu; suy luận mô hình nhỏ; mô phỏng hạt |
| **WebAssembly** | wasm-bindgen, Leptos/Dioxus, WASI Component Model | Ứng dụng web xử lý ảnh chạy trong trình duyệt |

**Ba mươi ngày đầu sau cuốn sách.** Nếu chưa biết bắt đầu từ đâu, hãy thử lịch này:

1. *Tuần 1.* Viết lại một script bạn đang dùng hằng ngày bằng Rust. Nhỏ thôi, nhưng phải là thứ bạn *thật sự* dùng.
2. *Tuần 2.* Thêm test, `clippy`, CI, và xử lý lỗi tử tế. Xóa hết `unwrap` ngoài test.
3. *Tuần 3.* Đọc code của một crate bạn đang dùng. Bắt đầu từ `lib.rs`, rồi đi theo một hàm mà bạn hay gọi.
4. *Tuần 4.* Gửi một đóng góp nhỏ cho một dự án mở: sửa tài liệu, thêm một ví dụ, hay nhận một issue gắn nhãn dành cho người mới.

## Viết Rust cùng AI agent: vài lời khuyên thực tế

Cuốn sách này được viết vào thời điểm mà phần lớn lập trình viên đã làm việc cùng AI hằng ngày. Dưới đây là những gì nhóm của Minh — và nhiều đội ngũ thật — rút ra sau một năm.

{{fig:ch32-ai}}

- **Để trình biên dịch làm người review đầu tiên.** Đừng đọc code AI sinh ra trước khi nó biên dịch sạch, không cảnh báo, và qua `cargo clippy -- -D warnings`. Những gì trình biên dịch bắt được, bạn không cần bắt.
- **Chuẩn bị đáp án trước khi nhờ AI viết.** Test với dữ liệu vàng, property test, bản tham chiếu đơn giản. AI giỏi viết code *trông* đúng; test cho biết nó *có* đúng không.
- **Mọi `unsafe` đều qua tay người.** Kèm comment `SAFETY` mà bạn tự kiểm tra được từng bước. Cấm `unsafe` mặc định bằng `#![forbid(unsafe_code)]` ở những crate không cần nó.
- **Cảnh giác với `.clone()` và `.unwrap()` rải khắp nơi.** Đó là dấu hiệu AI "đánh nhau" với borrow checker thay vì hiểu nó. Code biên dịch được, nhưng thiết kế có vấn đề.
- **Hỏi "vì sao", không chỉ "sửa giúp tôi".** Khi trình biên dịch từ chối, đó là cơ hội học. Một lỗi E0502 hiểu được giá trị hơn mười lỗi được AI sửa hộ.
- **Bạn vẫn là người chịu trách nhiệm.** AI không trực ca lúc hai giờ sáng.

Rust và AI bổ sung cho nhau theo một cách đặc biệt: AI làm cho việc *viết* code rẻ đi, còn Rust làm cho việc *kiểm chứng* code rẻ đi. Hai điều đó cộng lại là lý do lớn nhất khiến làn sóng viết lại sang Rust đang tăng tốc.

## Tài liệu tham khảo chính thức

- *The Rust Programming Language* — <https://doc.rust-lang.org/book/>
- *Rust by Example* — <https://doc.rust-lang.org/rust-by-example/>
- *The Rustonomicon* (unsafe) — <https://doc.rust-lang.org/nomicon/>
- *Asynchronous Programming in Rust* — <https://rust-lang.github.io/async-book/>
- *The Embedded Rust Book* — <https://docs.rust-embedded.org/book/>
- Ghi chú phát hành từng phiên bản — <https://blog.rust-lang.org/> và <https://doc.rust-lang.org/stable/releases.html>
- *Learn WGPU* — <https://sotrh.github.io/learn-wgpu/>
- Mara Bos, *Rust Atomics and Locks* (O'Reilly, đọc miễn phí tại <https://marabos.nl/atomics/>)

## Lời kết

Năm 2006, Graydon Hoare leo hai mươi mốt tầng cầu thang vì phần mềm điều khiển thang máy của tòa nhà bị crash, và bắt đầu viết một ngôn ngữ mới như một dự án cá nhân. Gần hai mươi năm sau, ngôn ngữ đó chạy trong nhân Linux và nhân Windows, trong điện thoại Android, trong hạ tầng của AWS và Cloudflare, trong công cụ mà hàng triệu lập trình viên Python và JavaScript dùng mỗi ngày, và trong driver của những GPU đang huấn luyện các mô hình AI.

Rust không phải ngôn ngữ dễ nhất để bắt đầu. Nhưng nó là ngôn ngữ dạy bạn nhiều nhất về cách máy tính thật sự vận hành: bộ nhớ thuộc về ai, dữ liệu được chia sẻ ra sao, lỗi đi đường nào, và vì sao một chương trình đúng thì đúng. Những hiểu biết đó theo bạn sang mọi ngôn ngữ khác — sang cả GPU, và sang cả việc đọc hiểu code mà một AI vừa viết cho bạn.

Cảm ơn bạn đã đọc đến đây. Chúc bạn có nhiều đêm ngủ yên, không có điện thoại rung lúc hai giờ sáng.

Sách được cập nhật theo các phiên bản Rust mới. Bản PDF mới được sinh tự động mỗi lần phát hành; góp ý và sửa lỗi xin gửi qua GitHub Issues của repo.

*Tommy Pham*

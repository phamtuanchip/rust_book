---
chapter: 32
title: "Lộ trình học tiếp và cheat sheet"
part: 6
code: code/chapter-32
---

# Chương 32. Lộ trình học tiếp và cheat sheet

## Mục tiêu
- Ôn lại các ý chính của sách qua một chương trình nhỏ.
- Có cheat sheet tra nhanh cú pháp, kiểu, lệnh Cargo.
- Có lộ trình học tiếp theo hướng nghề nghiệp.

## Một chương trình gói gọn cuốn sách

{{bin:chapter-32/tong_ket}}

{{out:chapter-32/tong_ket}}

Chưa tới 100 dòng: `enum` + `match` phủ hết (chương 6), `let-else` (6), lỗi tự định nghĩa có `Display` (7), `BTreeMap` + entry API (8), struct mượn dữ liệu với lifetime `DongLog<'a>` (10), iterator (11), scoped thread mượn dữ liệu trên stack không cần `Arc` (15).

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
```bash
cargo new | build | run | check | test | bench | doc --open | fmt | clippy
cargo add <crate> [--features x] [--dev] | cargo tree | cargo update
cargo build --release | cargo run --release --bin <ten>
cargo install cargo-expand cargo-flamegraph cargo-audit cargo-semver-checks
rustup update | rustup target add <target> | rustup component add clippy rustfmt
```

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
Rust không phải ngôn ngữ dễ nhất để bắt đầu, nhưng nó là ngôn ngữ dạy bạn nhiều nhất về cách máy tính thật sự vận hành: bộ nhớ thuộc về ai, dữ liệu được chia sẻ ra sao, lỗi đi đường nào. Những hiểu biết đó theo bạn sang mọi ngôn ngữ khác — và sang cả GPU.

Sách được cập nhật theo phiên bản Rust mới. Bản PDF mới được sinh tự động mỗi lần phát hành; góp ý và sửa lỗi xin gửi qua GitHub Issues của repo.

---
chapter: 22
title: "no_std, nhúng và WebAssembly"
part: 3
code: code/chapter-22
---

# Chương 22. no_std, nhúng và WebAssembly

## Mục tiêu
- Hiểu ba tầng thư viện: `core`, `alloc`, `std`.
- Viết thư viện `#![no_std]` chạy được trên vi điều khiển, trong kernel, trong WebAssembly.
- Tính toán lúc biên dịch bằng `const fn`; định dạng số không cần heap (`format_into`, **Rust 1.98**).
- Biết hệ sinh thái nhúng (embedded-hal, Embassy, RTIC) và WebAssembly (wasm-bindgen, WASI).

## Câu chuyện
Cùng một ngôn ngữ đang chạy trong trình điều khiển GPU của Linux, trong firmware bộ điều khiển của máy chủ, trong trình duyệt dưới dạng WebAssembly, và trong dịch vụ đám mây. Điều đó có được vì thư viện chuẩn Rust được chia tầng: phần không cần hệ điều hành (`core`) tách khỏi phần cần (`std`). Code bạn viết bằng `core` đi được đến mọi nơi.

## Kiến thức

### 1. Ba tầng
| Tầng | Có gì | Cần gì |
|---|---|---|
| `core` | Kiểu nguyên thủy, `Option`, `Result`, iterator, slice, `fmt`, atomic, trait cơ bản | Không gì cả |
| `alloc` | `Vec`, `String`, `Box`, `Rc`, `Arc`, `BTreeMap` | Một bộ cấp phát toàn cục (`#[global_allocator]`) |
| `std` | File, mạng, thread, thời gian, `HashMap`, biến môi trường | Hệ điều hành |

`#![no_std]` ở đầu crate nghĩa là chỉ liên kết `core` (thêm `extern crate alloc;` nếu có heap).

### 2. Thư viện no_std

{{code:chapter-22/src/lib.rs}}

- `VongDem<T, N>`: hàng đợi vòng kích thước cố định qua **const generic** `N`. Toàn bộ nằm trên stack/static, không cấp phát. Đầy thì trả lại phần tử (`Err(x)`) — firmware không được "cấp phát thêm" khi hết chỗ.
- `crc8` là `const fn`: gọi được lúc biên dịch.
- `so_thanh_chuoi` dùng `format_into` + `NumBuffer` (**1.98**): đổi số thành chuỗi trong bộ đệm trên stack, không cần `String`.

### 3. Dùng từ chương trình std

{{bin:chapter-22/core_only}}

{{out:chapter-22/core_only}}

`CRC_HELLO` được tính **lúc biên dịch**: binary chỉ chứa hằng `0xf4`. `0xf4` là giá trị kiểm tra chuẩn của CRC-8 (đa thức 0x07) cho chuỗi "123456789" — test nhanh để biết cài đặt đúng.

### 4. Nhúng (embedded)
Một firmware Rust tối thiểu cho vi điều khiển ARM Cortex-M (minh họa, cần target `thumbv7em-none-eabihf` và các crate `cortex-m-rt`, `panic-halt`):
```rust
#![no_std]
#![no_main]

use cortex_m_rt::entry;
use panic_halt as _;           // khi panic: dừng CPU

#[entry]
fn main() -> ! {               // kiểu never: firmware không bao giờ "trả về"
    loop {
        // đọc cảm biến, đẩy vào VongDem, gửi qua UART...
    }
}
```
Hệ sinh thái:
- **embedded-hal**: trait chuẩn cho GPIO, SPI, I2C, UART — driver cảm biến viết một lần, chạy trên mọi chip có HAL.
- **Embassy**: async/await trên vi điều khiển, không cần RTOS; task là state machine (chương 16) nên không cần stack riêng mỗi task.
- **RTIC**: lập lịch theo ngắt, phân tích tĩnh để tránh deadlock.
- **probe-rs**: nạp và gỡ lỗi firmware.

Ferrocene (của Ferrous Systems) là bộ công cụ Rust đạt chứng nhận an toàn chức năng (ISO 26262 cho ô tô, IEC 61508 cho công nghiệp) — mở đường cho Rust vào ô tô và thiết bị y tế.

### 5. WebAssembly
```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
wasm-pack build --target web     # sinh .wasm + glue JavaScript
```
```rust
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn crc8_js(du_lieu: &[u8]) -> u8 {
    chapter_22::crc8(du_lieu)     // dùng lại nguyên thư viện no_std
}
```
- `wasm32-unknown-unknown`: chạy trong trình duyệt/Node qua `wasm-bindgen`.
- `wasm32-wasip2`: WASI — WebAssembly ngoài trình duyệt (máy chủ, edge, plugin) với Component Model.
- Rust là một trong các ngôn ngữ phổ biến nhất để viết WebAssembly vì không có GC/runtime phải nhúng theo: module nhỏ, khởi động nhanh. Figma từng dùng WebAssembly (biên dịch từ C++) để tăng tốc tải trình soạn thảo; nhiều công cụ web hiện đại biên dịch Rust sang wasm để chạy trong trình duyệt.

## Góc chuyên sâu: panic khi không có std
Trong `no_std`, bạn phải tự cung cấp `#[panic_handler]` (dừng CPU, ghi log qua UART, reset). Thông báo panic chứa chuỗi định dạng — kéo theo máy móc `core::fmt` vài KB. Firmware cực nhỏ thường dùng `panic = "abort"` và handler không in gì, hoặc `defmt` (định dạng hoãn: chỉ gửi chỉ số chuỗi, máy tính giải mã) để giảm kích thước.

## Lỗi thường gặp
- Dùng `HashMap` trong `no_std` → không có (cần nguồn ngẫu nhiên của OS); dùng `BTreeMap` (alloc) hoặc crate `heapless`.
- Dependency kéo theo `std` → bật `default-features = false` cho crate đó.
- Quên `#[panic_handler]` trong binary `no_std` → lỗi link.
- Dùng `f64` nặng trên MCU không có FPU → giả lập phần mềm rất chậm; cân nhắc số nguyên/fixed-point.

## Bài tập
1. Thêm phương thức `peek(&self) -> Option<T>` và `iter()` cho `VongDem` (vẫn `no_std`).
2. Viết `const fn` sinh bảng tra CRC-8 256 phần tử lúc biên dịch, dùng bảng để tính nhanh hơn.
3. Biên dịch `chapter-22` cho `wasm32-unknown-unknown` (`cargo build --target ...`) và kiểm tra kích thước file `.rlib`.
4. Viết firmware nháy LED cho một board bạn có (Raspberry Pi Pico 2, STM32, ESP32-C3) bằng Embassy.

## Tóm tắt
- `core` chạy mọi nơi, `alloc` cần bộ cấp phát, `std` cần hệ điều hành.
- `#![no_std]` + const generic + `const fn` cho thư viện không heap, tính trước lúc biên dịch, dùng lại từ firmware tới trình duyệt.
- Hệ sinh thái nhúng (embedded-hal, Embassy, RTIC) và WebAssembly (wasm-bindgen, WASI) đã trưởng thành.

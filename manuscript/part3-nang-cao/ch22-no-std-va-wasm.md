---
chapter: 22
title: "no_std, nhúng và WebAssembly"
part: 3
code: code/chapter-22
summary: "Từ máy POS 64 KB tới trình duyệt web: cùng một thư viện, cùng một bộ test, không cần hệ điều hành."
---

# Chương 22. no_std, nhúng và WebAssembly

## Mục tiêu

Đến đây, mọi chương trình bạn viết đều chạy trên một hệ điều hành đầy đủ: có file, có mạng, có luồng, có bộ cấp phát bộ nhớ. Nhưng phần lớn máy tính trên thế giới không giống vậy. Chúng là những vi điều khiển trong máy giặt, trong ô tô, trong máy POS — với vài trăm kilobyte bộ nhớ và không có hệ điều hành nào cả. Và ở đầu kia của phổ, có trình duyệt web, nơi code chạy trong một hộp cát WebAssembly. Rust chạy được ở cả hai nơi. Đọc xong chương này, bạn sẽ:

- hiểu ba tầng của thư viện chuẩn: `core`, `alloc` và `std`, và vì sao sự phân tầng đó quan trọng;
- viết một thư viện `#![no_std]` chạy được trên vi điều khiển, trong nhân hệ điều hành, và trong WebAssembly;
- tính toán lúc biên dịch bằng `const fn`, và định dạng số không cần heap bằng `format_into` (**Rust 1.98**);
- biết bản đồ hệ sinh thái nhúng (embedded-hal, Embassy, RTIC) và WebAssembly (wasm-bindgen, WASI).

## Câu chuyện: chiếc máy POS và 64 kilobyte

Công ty của Minh không chỉ có phần mềm máy chủ. Họ còn có hai mươi nghìn máy POS đặt ở các cửa hàng khắp cả nước, mỗi máy chạy một firmware viết bằng C trên một vi điều khiển ARM với 256 KB bộ nhớ flash và 64 KB RAM. Không có Linux, không có bộ cấp phát động — mọi biến đều được cấp phát tĩnh lúc biên dịch.

Chị Lan từng viết một phần firmware này, mười năm trước. Chị nhớ rõ nhất một lỗi: một bộ đệm vòng chứa các giao dịch chờ gửi khi mất mạng. Khi mạng mất quá lâu và bộ đệm đầy, code C cũ tiếp tục ghi — đè lên vùng nhớ ngay sau bộ đệm, nơi tình cờ chứa khóa phiên mã hóa. Máy POS tiếp tục hoạt động, nhưng mọi giao dịch sau đó đều bị máy chủ từ chối vì chữ ký sai. Cửa hàng phải gọi kỹ thuật viên đến khởi động lại máy. Lỗi chỉ xảy ra khi mất mạng hơn bốn tiếng — và mất gần một năm mới được tái hiện trong phòng thí nghiệm.

Khi nhà sản xuất chip ra dòng vi điều khiển mới và công ty quyết định viết lại firmware, chị Lan đề xuất Rust. Câu hỏi đầu tiên của nhóm firmware là: "Rust có chạy được không có hệ điều hành không? Không có `Vec`, không có `String`, không có `println!`?"

Câu trả lời là có — và còn hơn thế: **chính thư viện xử lý bộ đệm vòng đó, viết một lần bằng Rust `no_std`, được dùng cả trong firmware, trong dịch vụ máy chủ, và trong trang web quản trị chạy bằng WebAssembly**. Một bộ test, một cài đặt, ba môi trường. Và khi bộ đệm đầy, nó trả về lỗi — không có cách nào để nó ghi đè lên khóa mã hóa.

{{fig:ch22-mot-thu-vien}}

## Kiến thức

### 1. Ba tầng của thư viện chuẩn

Điều làm cho Rust chạy được ở mọi nơi là thiết kế phân tầng của thư viện chuẩn:

| Tầng | Có gì | Cần gì |
|---|---|---|
| `core` | Kiểu nguyên thủy, `Option`, `Result`, iterator, slice, `fmt`, atomic, các trait cơ bản | Không gì cả |
| `alloc` | `Vec`, `String`, `Box`, `Rc`, `Arc`, `BTreeMap` | Một bộ cấp phát toàn cục (`#[global_allocator]`) |
| `std` | File, mạng, luồng, thời gian, `HashMap`, biến môi trường | Hệ điều hành |

**`core`** là trái tim của Rust, và nó không cần gì cả — không hệ điều hành, không bộ cấp phát, không gì ngoài CPU. Nó chứa mọi thứ thuộc về *ngôn ngữ*: kiểu số nguyên và các phép tính trên chúng, `Option` và `Result`, toàn bộ hệ thống iterator của chương 11, slice, trait `Display` và `Debug`. Điều đáng chú ý là bạn đã học được bao nhiêu phần của Rust chỉ nằm trong `core`.

**`alloc`** thêm các kiểu cần heap. Nó không cần hệ điều hành, chỉ cần ai đó cung cấp một bộ cấp phát — trên vi điều khiển, đó có thể là một vùng nhớ tĩnh vài kilobyte được quản lý bởi crate như `embedded-alloc`.

**`std`** thêm mọi thứ cần hệ điều hành. Có một điểm thú vị: `HashMap` nằm trong `std` chứ không phải `alloc`. Lý do là `HashMap` mặc định dùng một hàm băm với khóa ngẫu nhiên để chống tấn công từ chối dịch vụ bằng băm va chạm, và nguồn ngẫu nhiên đó đến từ hệ điều hành.

Đặt `#![no_std]` ở đầu một crate có nghĩa là crate đó chỉ liên kết với `core`. Thêm `extern crate alloc;` nếu bạn có heap.

{{fig:ch22-ba-tang}}

### 2. Thư viện no_std

{{code:chapter-22/src/lib.rs}}

Thư viện chứa ba thứ, mỗi thứ minh họa một kỹ thuật quan trọng.

**`VongDem<T, N>` — bộ đệm vòng kích thước cố định.** Tham số `N` là một **const generic**: một giá trị (không phải một kiểu) được biết lúc biên dịch. `VongDem<u16, 4>` và `VongDem<u16, 64>` là hai kiểu khác nhau, mỗi kiểu có kích thước cố định và nằm trọn trên stack hoặc trong vùng nhớ tĩnh — không có cấp phát động nào. Chính đây là bộ đệm giao dịch chờ gửi trong máy POS mới.

Điểm quan trọng nhất là phương thức `day`: khi bộ đệm đầy, nó trả về `Err(x)` — trả lại phần tử cho người gọi, kèm thông báo rằng không còn chỗ. Không ghi đè, không cấp phát thêm, không panic. Người gọi *buộc phải* quyết định làm gì: bỏ giao dịch cũ nhất, từ chối giao dịch mới, hay hiển thị cảnh báo cho thu ngân. Lỗi đè khóa mã hóa của bản C không thể xảy ra, vì không có đường nào trong code dẫn tới việc ghi ra ngoài mảng.

{{fig:ch22-vong}}

**`crc8` — một `const fn`.** CRC là một phép kiểm tra lỗi đơn giản, dùng để phát hiện dữ liệu bị hỏng khi truyền qua đường dây. Hàm được khai báo là `const fn`, nghĩa là nó có thể được gọi **lúc biên dịch**. Khi bạn viết `const CRC_HELLO: u8 = crc8(b"123456789");`, trình biên dịch chạy hàm và chỉ lưu kết quả vào file nhị phân. Firmware không tốn một chu kỳ CPU nào để tính nó.

`const fn` trong Rust ngày càng mạnh qua mỗi phiên bản: vòng lặp, `match`, `if`, tham chiếu `&mut`, và nhiều hàm của thư viện chuẩn đều đã dùng được trong ngữ cảnh const. Một ứng dụng phổ biến là sinh bảng tra cứu lúc biên dịch — bài tập 2 sẽ yêu cầu bạn làm điều đó.

**`so_thanh_chuoi` — định dạng số không cần heap.** Trong chương trình bình thường, `n.to_string()` tạo ra một `String` trên heap. Trong `no_std` không có heap, vậy làm sao để hiển thị số tiền lên màn hình máy POS? **Rust 1.98** thêm `NumBuffer` và phương thức `format_into`: số được ghi vào một bộ đệm có kích thước cố định trên stack — đủ lớn cho số lớn nhất của kiểu đó — và trả về một `&str` trỏ vào bộ đệm. Trước 1.98, cách thông thường là dùng crate `itoa` hoặc tự viết.

### 3. Dùng từ chương trình std

{{bin:chapter-22/core_only}}

{{out:chapter-22/core_only}}

Chương trình ví dụ là một chương trình `std` bình thường, dùng thư viện `no_std` ở trên — minh họa rằng code `no_std` dùng được ở mọi nơi. Output cho thấy:

- bộ đệm vòng chấp nhận bốn phần tử, rồi **từ chối** phần tử thứ năm thay vì ghi đè;
- `CRC_HELLO` được tính lúc biên dịch và bằng `0xf4`. Đây là *giá trị kiểm tra chuẩn* của CRC-8 với đa thức 0x07 cho chuỗi "123456789" — mọi cài đặt CRC-8 đúng đều phải cho ra con số này. Đó là cách nhanh nhất để biết cài đặt của bạn đúng;
- số `u32` lớn nhất được định dạng mà không cần cấp phát;
- toàn bộ `VongDem<u16, 4>` chỉ chiếm 24 byte trên stack.

### 4. Lập trình nhúng

Một firmware Rust tối thiểu cho vi điều khiển ARM Cortex-M trông như sau (đây là minh họa; để biên dịch, cần thêm target `thumbv7em-none-eabihf` và các crate `cortex-m-rt`, `panic-halt`):

```rust
#![no_std]
#![no_main]

use cortex_m_rt::entry;
use panic_halt as _;           // khi panic: dừng CPU

#[entry]
fn main() -> ! {               // kiểu never: firmware không bao giờ "trả về"
    loop {
        // đọc bàn phím, đọc thẻ, đẩy giao dịch vào VongDem, gửi qua modem...
    }
}
```

`#![no_main]` báo rằng không có hàm `main` thông thường — vì không có hệ điều hành nào để gọi nó. Thay vào đó, thuộc tính `#[entry]` đánh dấu điểm bắt đầu mà mã khởi động của chip sẽ nhảy tới. Kiểu trả về `!` (đọc là "never") nói rằng hàm không bao giờ kết thúc — firmware chạy cho đến khi tắt nguồn.

Hệ sinh thái nhúng của Rust đã trưởng thành đáng kể:

- **embedded-hal** định nghĩa các trait chuẩn cho GPIO, SPI, I2C, UART. Một driver cho cảm biến nhiệt độ được viết một lần dựa trên các trait này, và chạy được trên mọi chip có cài đặt HAL — STM32, nRF, RP2040, ESP32. Đây là sức mạnh của trait (chương 9) áp dụng cho phần cứng.
- **Embassy** mang async/await (chương 16) lên vi điều khiển, không cần hệ điều hành thời gian thực. Vì mỗi task async là một máy trạng thái có kích thước biết trước, Embassy không cần cấp phát một stack riêng cho mỗi task — với 64 KB RAM, đó là khác biệt rất lớn. Firmware POS mới của nhóm dùng Embassy: một task đọc bàn phím, một task đọc thẻ, một task nói chuyện với modem, tất cả chạy đồng thời trên một nhân CPU.
- **RTIC** là một framework lập lịch theo ngắt, dùng phân tích tĩnh lúc biên dịch để đảm bảo không có deadlock giữa các tài nguyên dùng chung.
- **probe-rs** nạp và gỡ lỗi firmware qua debug probe, tích hợp với `cargo run`.

Một cột mốc quan trọng là **Ferrocene** của Ferrous Systems — một bộ công cụ Rust đạt chứng nhận an toàn chức năng theo ISO 26262 (ô tô) và IEC 61508 (công nghiệp). Chứng nhận này là điều kiện bắt buộc để dùng một ngôn ngữ trong hệ thống phanh, túi khí hay thiết bị y tế. Nó mở cánh cửa cho Rust vào những ngành mà trước đây chỉ C và Ada được phép.

:::thuc-te Test trên máy tính, chạy trên máy POS
Vì `VongDem` và `crc8` không biết gì về phần cứng, toàn bộ test của chúng chạy bằng `cargo test` trên laptop, trong chưa tới một giây. Chỉ lớp mỏng nói chuyện với chân chip mới cần bo mạch thật. Nhóm firmware trước đây phải nạp chip cho mỗi lần thử; giờ họ chỉ nạp khi logic đã xanh.
:::

### 5. WebAssembly

WebAssembly (wasm) là một định dạng mã máy ảo chạy trong trình duyệt với tốc độ gần với mã gốc, và ngày càng nhiều bên ngoài trình duyệt. Rust là một trong những ngôn ngữ phổ biến nhất để viết WebAssembly, vì một lý do đơn giản: nó không có bộ thu gom rác hay runtime phải nhúng theo. Một module Go hay C# biên dịch sang wasm phải mang theo cả runtime của ngôn ngữ, thường vài megabyte. Một module Rust chỉ chứa đúng code bạn viết — thường vài chục kilobyte.

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
wasm-pack build --target web     # sinh file .wasm và code JavaScript kết nối
```

```rust
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn crc8_js(du_lieu: &[u8]) -> u8 {
    chapter_22::crc8(du_lieu)     // dùng lại nguyên thư viện no_std
}
```

Thuộc tính `#[wasm_bindgen]` sinh ra code kết nối, để JavaScript có thể gọi `crc8_js(new Uint8Array([...]))` như một hàm bình thường. Trang quản trị máy POS của công ty dùng đúng cách này để kiểm tra tính toàn vẹn của gói cập nhật firmware ngay trong trình duyệt, trước khi tải lên — bằng chính đoạn code CRC chạy trong firmware.

Có hai target WebAssembly chính:

- **`wasm32-unknown-unknown`** cho trình duyệt và Node.js, kết nối qua `wasm-bindgen`.
- **`wasm32-wasip2`** cho WASI — WebAssembly ngoài trình duyệt. WASI cung cấp một giao diện chuẩn để truy cập file, mạng, đồng hồ, và cùng với *Component Model* cho phép các module viết bằng nhiều ngôn ngữ khác nhau kết nối với nhau. WASI đang được dùng cho các nền tảng edge computing và hệ thống plugin an toàn, nơi code của bên thứ ba cần chạy trong một hộp cát.

## Góc chuyên sâu: panic khi không có hệ điều hành

Trong một chương trình bình thường, khi panic xảy ra, `std` in thông báo lỗi ra stderr và kết thúc tiến trình. Nhưng trong `no_std`, không có stderr, và không có tiến trình nào để kết thúc. Vì vậy bạn phải tự cung cấp một hàm `#[panic_handler]` quyết định làm gì: dừng CPU trong một vòng lặp vô hạn, ghi thông báo qua cổng UART, hay khởi động lại chip.

Có một chi tiết ít người để ý: thông báo panic chứa chuỗi định dạng, và để định dạng chúng, firmware phải mang theo toàn bộ máy móc của `core::fmt` — có thể tới vài kilobyte. Với một vi điều khiển có 32 KB flash, đó là một phần đáng kể. Hai giải pháp phổ biến:

- Dùng `panic = "abort"` và một handler không in gì — chỉ khởi động lại chip.
- Dùng **`defmt`** (*deferred formatting*): thay vì gửi chuỗi đã định dạng, firmware chỉ gửi một chỉ số chuỗi cùng các giá trị thô qua debug probe. Máy tính phía bên kia tra cứu chuỗi gốc và định dạng. Kích thước code giảm đáng kể, và log nhanh hơn nhiều.

## Lỗi thường gặp

- **Dùng `HashMap` trong `no_std`.** Không có, vì cần nguồn ngẫu nhiên của hệ điều hành. Dùng `BTreeMap` (từ `alloc`), hoặc crate `heapless` cho các collection kích thước cố định không cần heap.
- **Một dependency kéo theo `std`.** Nhiều crate hỗ trợ `no_std` nhưng bật `std` mặc định. Khai báo `default-features = false` cho crate đó trong `Cargo.toml`.
- **Quên `#[panic_handler]` trong binary `no_std`.** Lỗi liên kết.
- **Dùng `f64` trên vi điều khiển không có FPU.** Mọi phép tính số thực phải giả lập bằng phần mềm, chậm hàng chục lần. Cân nhắc số nguyên hoặc số dấu phẩy cố định — và với tiền, luôn là số nguyên.

## Bài tập

1. Thêm các phương thức `peek(&self) -> Option<&T>` và `iter()` cho `VongDem`, vẫn giữ `no_std`.
2. Viết một `const fn` sinh bảng tra CRC-8 256 phần tử lúc biên dịch, rồi dùng bảng để tính CRC nhanh hơn. So sánh tốc độ.
3. Biên dịch `chapter-22` cho target `wasm32-unknown-unknown` bằng `cargo build --target ...` và kiểm tra kích thước file kết quả.
4. Viết firmware nháy đèn LED bằng Embassy cho một bo mạch bạn có — Raspberry Pi Pico 2, STM32 hay ESP32-C3.
5. Thêm một chính sách "ghi đè phần tử cũ nhất" cho `VongDem` như một phương thức *riêng biệt*, tên rõ ràng, để người gọi phải chủ động chọn hành vi đó.

## Lời giải tham khảo

{{bin:chapter-22/loi_giai_ch22}}

{{out:chapter-22/loi_giai_ch22}}

- **Bài 1.** `peek` trả `(self.so > 0).then(|| &self.du_lieu[self.dau])`. `iter` trả `(0..self.so).map(|i| &self.du_lieu[(self.dau + i) % N])`. Cả hai chỉ dùng `core`.
- **Bài 2.** Bảng được tính *lúc biên dịch* và nằm trong vùng chỉ đọc. Khối `const { assert!(...) }` biến giá trị kiểm tra chuẩn của CRC-8 thành điều kiện biên dịch: sửa hỏng hàm là không build được firmware.
- **Bài 5.** Hàm `day_ghi_de` viết được hoàn toàn từ API công khai, và trả về phần tử bị bỏ để người gọi còn ghi log. Sự mất mát vẫn xảy ra, nhưng không còn âm thầm.

## Tóm tắt

- `core` chạy ở mọi nơi, `alloc` cần một bộ cấp phát, `std` cần hệ điều hành. Phần lớn ngôn ngữ Rust nằm trong `core`.
- `#![no_std]` cùng const generic và `const fn` cho phép viết thư viện không cần heap, tính trước lúc biên dịch, và dùng lại từ firmware tới máy chủ tới trình duyệt.
- `format_into` (1.98) định dạng số không cần cấp phát.
- Hệ sinh thái nhúng (embedded-hal, Embassy, RTIC, probe-rs) và WebAssembly (wasm-bindgen, WASI) đã trưởng thành; Ferrocene mở cửa cho Rust vào ô tô và thiết bị y tế.
- Một thư viện, một bộ test, nhiều môi trường — và lỗi tràn bộ đệm trở thành lỗi biên dịch hoặc một `Err` phải xử lý.

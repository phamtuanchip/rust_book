---
chapter: 25
title: "Hệ điều hành và hạ tầng: Linux, Windows, Android, Firecracker, fish"
part: 4
code: code/chapter-25
---

# Chương 25. Hệ điều hành và hạ tầng: Linux, Windows, Android, Firecracker, fish

## Mục tiêu
- Hiểu vì sao Rust là ngôn ngữ thứ hai (sau C) được chấp nhận trong nhân Linux, và cách Microsoft, Google, AWS đưa Rust vào phần cốt lõi.
- Nắm mẫu **thay thế dần** (strangler fig): giữ nguyên giao diện C, thay bên trong bằng Rust.
- Viết API C-ABI cho đối tượng Rust và bộ phân tích dữ liệu không tin cậy không bao giờ panic.

## Câu chuyện
Trong ba mươi năm, nhân Linux chỉ chấp nhận C (và assembly). Tháng 12/2022, Linux 6.1 phát hành với hạ tầng hỗ trợ Rust — lần đầu tiên một ngôn ngữ thứ hai được đưa vào. Lý do không phải thời thượng: phần lớn lỗi bảo mật nhân nằm ở **driver**, thứ được viết bởi hàng nghìn người, cho hàng nghìn thiết bị, ít được review hơn lõi. Một driver viết bằng Rust dùng API an toàn của nhân thì loại bỏ được cả lớp lỗi use-after-free, double free, race trên cấu trúc chia sẻ.

## Kiến thức

### 1. Linux kernel
- **6.1 (12/2022)**: hạ tầng Rust tối thiểu được merge.
- Các driver Rust đáng chú ý: driver GPU Apple AGX của **Asahi Linux** (viết bằng Rust, chạy trên Mac Apple Silicon — [asahilinux.org](https://asahilinux.org/2022/12/gpu-drivers-now-in-asahi-linux/)); **Nova** — driver mới cho GPU NVIDIA dựa trên GSP firmware, viết bằng Rust, phần `nova-core` được đưa vào mainline từ 2025; **Tyr** — driver Rust cho GPU Arm Mali; driver Android **Binder** viết lại bằng Rust; trình xử lý QR code khi kernel panic (DRM panic QR).
- Cuối năm 2025, tại Kernel Maintainers Summit, các nhà phát triển nhân thống nhất rằng giai đoạn "thử nghiệm" của Rust trong nhân đã kết thúc — Rust trở thành một phần chính thức (theo tường thuật của LWN.net; đọc nguồn trực tiếp để biết chi tiết và phạm vi).
- Thách thức thực tế: tạo **abstraction an toàn** quanh API C của nhân (cấp phát, khóa, tham chiếu đếm, DMA) — đúng mẫu "bọc unsafe trong API an toàn" của chương 19 — và thuyết phục maintainer các hệ con C chấp nhận.

Rất đáng chú ý cho Phần 5: **ba trong số các driver Rust lớn nhất của nhân là driver GPU**. Driver GPU phức tạp (quản lý bộ nhớ thiết bị, hàng đợi lệnh, firmware, đồng thời cao) và lỗi bộ nhớ trong đó là lỗ hổng cấp nhân.

### 2. Windows
- Microsoft (Mark Russinovich, BlueHat IL 2023) công bố đã có code Rust trong **nhân Windows**: một phần của thành phần đồ họa GDI (`win32kbase_rs.sys`) được viết lại bằng Rust, cùng thư viện `DWriteCore`.
- Microsoft phát hành **windows-rs** (bindings chính thức cho toàn bộ Windows API) và **windows-drivers-rs** (viết driver Windows bằng Rust).
- Rust 1.100 bổ sung API Windows trong thư viện chuẩn như `CommandExt::show_window`, `ChildExt::main_thread_handle` — dấu hiệu Windows là nền tảng hạng nhất.

### 3. Android
Google cho phép Rust trong Android Open Source Project từ 2021 (Android 12). Các thành phần Rust gồm stack Bluetooth (Gabeldorsche), Keystore2, hệ thống ảo hóa (pVM), UWB, và phần mềm DNS-over-HTTP. Kết quả về tỉ lệ lỗ hổng xem chương 23.

### 4. AWS Firecracker
**Firecracker** là máy ảo siêu nhẹ (microVM) viết bằng Rust, nền tảng của AWS Lambda và AWS Fargate ([firecracker-microvm.github.io](https://firecracker-microvm.github.io/)). Bài toán: chạy mã của hàng triệu khách hàng không tin cậy lẫn nhau, cách ly ở cấp máy ảo nhưng khởi động trong khoảng thời gian tính bằng mili giây và tốn rất ít bộ nhớ mỗi VM. Phần mềm giám sát máy ảo (VMM) là bề mặt tấn công nằm ngay ranh giới cách ly — nơi một lỗi bộ nhớ có thể cho phép thoát khỏi VM. Firecracker được viết bằng Rust, tối giản thiết bị ảo, và chia sẻ thư viện với cộng đồng **rust-vmm** (cũng được dùng bởi Cloud Hypervisor, crosvm của ChromeOS).

### 5. fish shell: viết lại toàn bộ một dự án C++
**fish** (shell dòng lệnh) phát hành bản **4.0** đầu năm 2025 sau khi chuyển toàn bộ code C++ sang Rust, dần dần qua khoảng hai năm, từng thành phần một, trong khi phần mềm vẫn hoạt động ([fishshell.com/blog/rustport](https://fishshell.com/blog/rustport/)). Bài viết của nhóm nêu thẳng cả lợi ích (đồng thời an toàn hơn, công cụ tốt hơn, thu hút người đóng góp) và khó khăn (giai đoạn lai C++/Rust qua `autocxx`, một số nền tảng cũ không còn hỗ trợ). Đây là một trong những ghi chép trung thực nhất về chi phí của một cuộc viết lại toàn phần.

### 6. Mẫu "thay thế dần": giữ nguyên giao diện C

{{code:chapter-25/src/lib.rs}}

- `BoDemTu` là kiểu "mờ" (opaque) với C: C chỉ thấy `BoDemTu*`, không biết bên trong.
- `bo_dem_tao` trao quyền sở hữu cho C bằng `Box::into_raw`; `bo_dem_huy` lấy lại bằng `Box::from_raw` và drop. Ai tạo thì cung cấp hàm hủy.
- Mọi hàm kiểm tra con trỏ null, kiểm tra UTF-8, và **bắt panic** (`catch_unwind`) để biến thành mã lỗi `-1` — không bao giờ để panic vượt biên C.

{{bin:chapter-25/c_abi_boundary}}

{{out:chapter-25/c_abi_boundary}}

Với chiến lược này, ứng dụng C cũ không cần biết module đếm từ giờ là Rust: chỉ cần relink. Sau đó thay module tiếp theo.

### 7. Phân tích dữ liệu không tin cậy

`phan_tich_tlv` (trong `lib.rs` ở trên) đọc gói tin dạng Type-Length-Value — định dạng phổ biến trong giao thức mạng, file nhị phân, thẻ thông minh. Đây chính là loại code sinh ra Heartbleed khi viết bằng C. Bản Rust dùng slice pattern `[kieu, hi, lo, con @ ..]` và `split_at_checked` nên **không thể** đọc quá biên; mọi dữ liệu sai định dạng thành `Err`.

{{bin:chapter-25/parser_an_toan}}

{{out:chapter-25/parser_an_toan}}

Vòng lặp một triệu gói tin ngẫu nhiên là fuzzing "thủ công". Thực tế dùng `cargo fuzz` (libFuzzer, có hướng dẫn theo độ phủ) — Google OSS-Fuzz chạy liên tục cho hàng trăm crate Rust.

## Góc chuyên sâu: vì sao nhân hệ điều hành cần abstraction riêng
Nhân không có `std`: không có bộ cấp phát mặc định có thể thất bại im lặng, không có thread kiểu POSIX, ngữ cảnh ngắt không được ngủ. Rust-for-Linux xây crate `kernel` với: cấp phát có thể thất bại (`KBox::new(x, GFP_KERNEL)?` trả lỗi thay vì panic), khóa nhân (spinlock, mutex) bọc theo mẫu `Mutex<T>` của Rust, đếm tham chiếu nhân (`ARef`), và macro `pin_init!` cho cấu trúc tự tham chiếu mà C hay dùng (danh sách liên kết xâm nhập). Chương 22 (`no_std`) và chương 19 (`unsafe`, allocator) là nền tảng để đọc code này.

## Lỗi thường gặp
- Trộn bộ cấp phát giữa C và Rust (C gọi `free()` trên con trỏ từ `Box::into_raw`).
- Để panic vượt biên FFI.
- Thiết kế API C nhận/trả kiểu Rust (`String`, `Vec`) — C không biết bố cục. Chỉ dùng kiểu `#[repr(C)]`, con trỏ, độ dài.
- Viết lại lớn một lần thay vì thay dần sau giao diện ổn định.

## Bài tập
1. Thêm hàm C-ABI `bo_dem_lay(p, tu, len) -> i64` trả số lần xuất hiện của một từ (−1 nếu lỗi).
2. Dùng `cbindgen` sinh header cho `chapter-25` và so với header viết tay trong doc comment.
3. Thêm `cargo fuzz` cho `phan_tich_tlv` và chạy 10 phút.
4. Đọc bài "Fish 4.0: The Fish Of Theseus"; liệt kê 3 khó khăn họ gặp và cách xử lý.

## Tóm tắt
- Rust đã vào nhân Linux (driver GPU, Binder...), nhân Windows, Android, và hypervisor của AWS — nơi lỗi bộ nhớ đắt nhất.
- Chiến lược thắng: code mới bằng Rust, thay dần sau giao diện C ổn định.
- Kỹ thuật cốt lõi: API C-ABI an toàn (con trỏ mờ, tạo/hủy, mã lỗi, bắt panic) và parser không bao giờ đọc quá biên.

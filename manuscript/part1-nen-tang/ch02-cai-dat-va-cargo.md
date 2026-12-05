---
chapter: 2
title: "Cài đặt, Cargo và bộ công cụ"
part: 1
code: code/chapter-02
---

# Chương 2. Cài đặt, Cargo và bộ công cụ

## Mục tiêu
- Cài Rust bằng `rustup`, hiểu toolchain, channel (stable/beta/nightly), target.
- Dùng Cargo: tạo dự án, build, chạy, thêm thư viện, workspace.
- Làm quen `rustfmt`, `clippy`, `rust-analyzer`, `cargo doc`.

## Câu chuyện
Trong C/C++, "dự án" thường bắt đầu bằng việc chọn hệ build (Make, CMake, Meson, Bazel...), trình quản lý gói (vcpkg, Conan, hoặc chép tay), công cụ format, công cụ lint — mỗi team một kiểu. Rust đi kèm **một** công cụ chuẩn cho tất cả: Cargo. Mở bất kỳ dự án Rust nào trên GitHub, bạn đều gõ `cargo build` là chạy.

## Kiến thức

### 1. Cài đặt bằng rustup
```bash
# Linux/macOS
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# Windows: tải rustup-init.exe từ https://rustup.rs (cần Visual Studio Build Tools cho linker MSVC)

rustc --version          # rustc 1.100.1 (...)
cargo --version
rustup update            # lên bản stable mới nhất
rustup toolchain install nightly   # cài thêm nightly để thử tính năng chưa ổn định
rustup target add wasm32-unknown-unknown   # thêm target biên dịch chéo
```

`rustup` quản lý nhiều **toolchain** cùng lúc. Một dự án có thể khóa phiên bản bằng file `rust-toolchain.toml` — sách này làm vậy:

{{code:../rust-toolchain.toml}}

Ba **channel**: *stable* (6 tuần/lần), *beta* (bản stable tiếp theo), *nightly* (mỗi đêm, có tính năng thử nghiệm sau `#![feature(...)]`). Code production dùng stable.

### 2. Cargo: một dự án tối thiểu
```bash
cargo new hello        # tạo binary; cargo new --lib ten cho thư viện
cd hello
cargo run              # build (debug) + chạy
cargo build --release  # build tối ưu -> target/release/
cargo check            # chỉ kiểm tra kiểu, không sinh mã: nhanh nhất khi đang code
cargo test             # chạy test
cargo doc --open       # sinh tài liệu HTML cho dự án và mọi dependency
```

`Cargo.toml` mô tả package. Package của chương này dùng chung cấu hình từ workspace:

{{code:chapter-02/Cargo.toml}}

Và workspace gốc của toàn bộ code trong sách:

{{code:Cargo.toml}}

- `edition = "2024"`: phiên bản ngôn ngữ (cú pháp, luật mặc định).
- `rust-version = "1.100"`: phiên bản tối thiểu; Cargo báo lỗi rõ ràng nếu toolchain cũ hơn.
- `resolver = "3"`: thuật toán chọn phiên bản dependency có tính tới `rust-version` (mặc định của edition 2024).

### 3. Thêm thư viện (crate)
```bash
cargo add rayon                       # thêm vào [dependencies]
cargo add tokio --features full
cargo add --dev criterion             # chỉ dùng khi test/bench
cargo tree                            # xem cây phụ thuộc
cargo update                          # cập nhật trong phạm vi semver cho phép
```
Crate được tải từ <https://crates.io>, tài liệu tự động ở <https://docs.rs>. Phiên bản theo **semver**: `rayon = "1"` nghĩa là `>=1.0.0, <2.0.0`. `Cargo.lock` ghi lại phiên bản chính xác — commit nó cho ứng dụng.

### 4. Cargo truyền thông tin vào chương trình

{{bin:chapter-02/cargo_info}}

{{out:chapter-02/cargo_info}}

`env!` đọc biến môi trường **lúc biên dịch** (thiếu thì lỗi biên dịch); `cfg!(debug_assertions)` cho biết đang build debug hay release. Đây là cách nhúng phiên bản vào CLI mà không cần sửa code mỗi lần release.

### 5. Bộ công cụ hằng ngày
| Công cụ | Lệnh | Việc |
|---|---|---|
| rustfmt | `cargo fmt` | Định dạng code theo một chuẩn chung. Không còn tranh luận dấu ngoặc. |
| clippy | `cargo clippy -- -D warnings` | Hơn 700 lint: code chưa idiomatic, lỗi tiềm ẩn, hiệu năng. CI của sách chạy clippy với cảnh báo = lỗi. |
| rust-analyzer | (extension VS Code, Zed, JetBrains RustRover, Neovim...) | Gợi ý, hiển thị kiểu suy luận, nhảy định nghĩa, refactor. |
| cargo doc | `cargo doc --open` | Tài liệu từ comment `///`. |
| miri | `cargo +nightly miri test` | Thông dịch code để phát hiện UB trong `unsafe` (chương 19). |

### 6. Debug và release khác nhau thế nào
| | `cargo build` (dev) | `cargo build --release` |
|---|---|---|
| Tối ưu | `opt-level = 0` | `opt-level = 3` |
| Tràn số nguyên | **panic** | quay vòng (wrapping) |
| `debug_assert!` | chạy | bỏ |
| Tốc độ | chậm hơn có khi 10–50 lần | nhanh |

Đừng bao giờ đo hiệu năng bằng bản debug.

## Góc chuyên sâu: Cargo làm gì khi bạn gõ `cargo build`
1. Đọc `Cargo.toml`, giải quyết phiên bản dependency → `Cargo.lock`.
2. Tải mã nguồn crate về `~/.cargo/registry`.
3. Chạy `build.rs` nếu có (script build, ví dụ biên dịch code C).
4. Gọi `rustc` cho từng crate theo thứ tự phụ thuộc, song song hết mức có thể. Mỗi crate là một **đơn vị biên dịch**.
5. Kết quả trung gian lưu trong `target/` để build lại tăng dần (incremental).

Vì đơn vị biên dịch là crate (không phải file như C), chia dự án lớn thành nhiều crate trong workspace giúp build song song và tăng dần tốt hơn.

## Lỗi thường gặp
- Windows thiếu Visual Studio Build Tools → lỗi `link.exe not found`. Cài "Desktop development with C++" hoặc dùng toolchain `x86_64-pc-windows-gnu`.
- Cài Rust bằng trình quản lý gói của distro (apt) → phiên bản cũ. Dùng rustup.
- Không commit `Cargo.lock` cho ứng dụng → mỗi máy build một bộ phiên bản khác.
- Đo hiệu năng bằng `cargo run` (debug).

## Bài tập
1. Tạo dự án `cargo new dem_tu`, thêm crate `regex` bằng `cargo add`, đếm số từ trong một chuỗi.
2. Chạy `cargo clippy` trên dự án đó và sửa mọi cảnh báo.
3. Thêm `rust-toolchain.toml` khóa phiên bản 1.100.1; chạy `rustup show` để thấy toolchain được chọn.
4. So sánh thời gian chạy một vòng lặp tính tổng 10⁹ số giữa debug và release.

## Tóm tắt
- `rustup` quản lý toolchain; `rust-toolchain.toml` khóa phiên bản cho dự án.
- Cargo là hệ build + trình quản lý gói + test runner + công cụ tài liệu.
- `cargo fmt`, `cargo clippy`, rust-analyzer là bộ ba bắt buộc. Đo hiệu năng bằng `--release`.

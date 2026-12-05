---
chapter: 12
title: "Module, crate và workspace"
part: 2
code: code/chapter-12
---

# Chương 12. Module, crate và workspace

## Mục tiêu
- Tổ chức code bằng module; điều khiển quyền truy cập bằng `pub`, `pub(crate)`, `pub(super)`.
- Phân biệt package, crate, module; dùng re-export để thiết kế API gọn.
- Dùng workspace cho dự án nhiều crate; biết cách publish lên crates.io.

## Câu chuyện
Một codebase sống lâu sẽ lớn lên. Ranh giới module tốt quyết định việc ai được phép phụ thuộc vào cái gì — và vì thế, việc bạn có dám sửa một thứ bên trong mà không làm vỡ thứ khác hay không. Rust mặc định mọi thứ là **riêng tư**; bạn phải chủ động mở ra những gì là API.

## Kiến thức

### 1. Ba khái niệm
- **Package**: thư mục có `Cargo.toml`. Chứa tối đa một thư viện (`src/lib.rs`) và nhiều binary (`src/main.rs`, `src/bin/*.rs`).
- **Crate**: đơn vị biên dịch — một cây module với gốc là `lib.rs` hoặc một file binary.
- **Module**: không gian tên bên trong crate, khai báo bằng `mod ten;`.

### 2. Cây module của ví dụ
```text
chapter-12/src/
├── lib.rs            mod kho; mod noi_bo; pub use ...
├── noi_bo.rs         pub(crate) fn chuan_hoa
├── kho/
│   ├── mod.rs        pub mod san_pham; pub mod ton_kho;
│   ├── san_pham.rs   pub struct SanPham { pub sku, pub ten, gia (riêng) }
│   └── ton_kho.rs    use super::san_pham::SanPham;
└── bin/modules.rs    use chapter_12::...
```

{{code:chapter-12/src/lib.rs}}

{{code:chapter-12/src/kho/san_pham.rs}}

{{code:chapter-12/src/kho/ton_kho.rs}}

{{bin:chapter-12/modules}}

{{out:chapter-12/modules}}

### 3. Quyền truy cập
| Từ khóa | Thấy được từ |
|---|---|
| (không có) | Module hiện tại và module con |
| `pub` | Mọi nơi (nếu module cha cũng `pub`) |
| `pub(crate)` | Toàn crate, không lộ ra ngoài |
| `pub(super)` | Module cha |
| `pub(in crate::a::b)` | Một module cụ thể |

- `SanPham::gia` là trường riêng: bên ngoài không thể tạo `SanPham { gia: 0, .. }` hay sửa giá trực tiếp, chỉ đi qua `SanPham::moi` — nơi kiểm tra bất biến "giá > 0". Đây là **đóng gói** trong Rust: ranh giới là module, không phải class.
- `noi_bo` là module riêng: `chapter_12::noi_bo::chuan_hoa` từ bin là lỗi `E0603`.

### 4. Đường dẫn và `use`
- `crate::` gốc crate hiện tại; `super::` module cha; `self::` module hiện tại.
- `pub use kho::san_pham::SanPham;` là **re-export**: người dùng viết `chapter_12::SanPham`. Cho phép bạn tổ chức lại cấu trúc bên trong mà không đổi API công khai.
- Quy ước: `use` hàm thì dừng ở module cha (`use std::fs; fs::read(...)`) để thấy hàm từ đâu; `use` kiểu thì đến tận tên (`use std::collections::HashMap;`).

### 5. Workspace
Workspace gom nhiều package dùng chung `Cargo.lock` và thư mục `target/`. Toàn bộ code của sách là một workspace 33 package (`code/Cargo.toml`). Package có thể phụ thuộc lẫn nhau bằng đường dẫn — chương 31 dùng lại thư viện GPU của chương 29:
```toml
[dependencies]
chapter-29 = { path = "../chapter-29" }
```
Tên package có `-` được dùng trong code với `_` (`chapter_29`).

### 6. Feature flag
```toml
[features]
default = ["json"]
json = ["dep:serde_json"]
gpu = ["dep:wgpu"]
```
Code dùng `#[cfg(feature = "gpu")]`. Feature là **cộng dồn** (additive): bật thêm không được làm hỏng chức năng có sẵn.

### 7. Publish
```bash
cargo login          # token từ crates.io
cargo publish --dry-run
cargo publish
```
Cần `license`, `description`, `repository` trong `Cargo.toml`. Phiên bản đã publish **không xóa được** (chỉ `yank`). Từ Rust 1.100, Cargo hỗ trợ cấu hình `[registry] global-min-publish-age` để chỉ chọn những phiên bản đã publish đủ lâu (ví dụ "3 days") — một lớp phòng thủ chống tấn công chuỗi cung ứng kiểu "publish bản độc rồi chờ người cài".

## Góc chuyên sâu: semver và trait
Thêm phương thức mới vào một trait công khai, thêm biến thể vào enum công khai, hay thêm trường `pub` vào struct đều có thể là **thay đổi phá vỡ** (breaking change) đối với người dùng crate của bạn. Công cụ: `#[non_exhaustive]` trên enum/struct buộc người dùng có nhánh `_` khi `match` và không tự tạo struct — cho phép bạn thêm sau này mà không phá semver. Công cụ `cargo-semver-checks` tự phát hiện vi phạm trước khi publish.

## Lỗi thường gặp
- Quên `mod ten;` trong module cha → file `.rs` không được biên dịch, `use` báo không tìm thấy.
- Đặt cả `kho.rs` và `kho/mod.rs` → lỗi trùng. Chọn một kiểu (Rust 2018+ cho phép `kho.rs` + thư mục `kho/` chứa module con).
- Làm mọi thứ `pub` "cho tiện" → API khổng lồ, không đổi được gì nữa.
- Vòng phụ thuộc giữa các crate trong workspace → Cargo từ chối; tách phần chung ra crate thứ ba.

## Bài tập
1. Thêm module `kho::bao_cao` với hàm `pub(super) fn tong_hop` và gọi nó từ `TonKho`.
2. Đánh dấu một enum lỗi là `#[non_exhaustive]` và quan sát ảnh hưởng ở bin.
3. Thêm feature `xuat_csv` cho chapter-12, chỉ biên dịch hàm xuất CSV khi bật feature.
4. Tạo workspace riêng gồm `core`, `cli`, `server`; cho `cli` và `server` cùng dùng `core`.

## Tóm tắt
- Mặc định riêng tư; `pub` có chủ đích; re-export để API gọn.
- Đóng gói nằm ở ranh giới module: trường riêng + hàm tạo kiểm tra bất biến.
- Workspace cho dự án nhiều crate; feature flag cộng dồn; semver nghiêm túc khi publish.

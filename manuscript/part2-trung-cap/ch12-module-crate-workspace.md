---
chapter: 12
title: "Module, crate và workspace"
part: 2
code: code/chapter-12
summary: "Mọi thứ là riêng tư cho đến khi có lý do để công khai. Cách chia code để sáu tháng sau vẫn còn dám sửa."
---

# Chương 12. Module, crate và workspace

## Mục tiêu

Một chương trình một nghìn dòng có thể sống trong một file. Một hệ thống mười vạn dòng thì không. Cách bạn chia code thành các phần, và quy định phần nào được nhìn thấy phần nào, quyết định việc sáu tháng sau bạn có còn dám sửa nó hay không. Đọc xong chương này, bạn sẽ:

- tổ chức code bằng module, và kiểm soát quyền truy cập bằng `pub`, `pub(crate)`, `pub(super)`;
- phân biệt ba khái niệm hay bị nhầm lẫn: package, crate và module;
- dùng re-export để thiết kế API công khai gọn gàng, độc lập với cấu trúc bên trong;
- dùng workspace cho dự án nhiều crate, feature flag để bật tắt tính năng, và biết những gì cần chuẩn bị trước khi publish lên crates.io.

## Câu chuyện: "đừng đụng vào hàm đó"

Trong dịch vụ Go cũ, có một hàm tên `normalizeAmount` nằm trong package `utils`. Nó được viết để chuẩn hóa số tiền cho một ngân hàng cụ thể, với một quy tắc làm tròn đặc biệt. Vì Go chỉ có hai mức truy cập — chữ cái đầu viết hoa là công khai, viết thường là riêng tư trong package — và vì `utils` là package mà ai cũng import, hàm này dần được gọi từ mười bảy chỗ khác nhau trong toàn bộ codebase. Đến khi ngân hàng đó đổi quy tắc làm tròn, không ai dám sửa hàm, vì không ai biết mười sáu chỗ còn lại có phụ thuộc vào quy tắc cũ hay không. Kết quả là một hàm `normalizeAmountV2` ra đời bên cạnh, và một bình luận `// DO NOT TOUCH` trên hàm cũ.

Khi thiết kế cấu trúc cho thư viện thẻ bằng Rust, chị Lan đặt ra một nguyên tắc: **mọi thứ là riêng tư cho đến khi có lý do để công khai**. Đó cũng là mặc định của Rust. Bạn không cần nhớ ẩn thứ gì; bạn phải chủ động mở ra những gì là API. Và Rust có nhiều mức truy cập hơn Go — `pub(crate)` để chia sẻ trong nội bộ thư viện mà không lộ ra ngoài, `pub(super)` để chỉ chia sẻ với module cha. Hàm chuẩn hóa số tiền của từng ngân hàng sẽ nằm trong module của ngân hàng đó, và không ai bên ngoài gọi được nó.

## Kiến thức

### 1. Package, crate, module

Ba khái niệm này thường bị dùng lẫn lộn, nhưng chúng khác nhau rõ ràng:

- **Package** là một thư mục có file `Cargo.toml`. Một package chứa tối đa một thư viện (gốc là `src/lib.rs`) và bao nhiêu binary cũng được (`src/main.rs` và các file trong `src/bin/`).
- **Crate** là một **đơn vị biên dịch**: một cây module có gốc là `lib.rs` hoặc một file binary. Một package có thư viện và ba binary sẽ tạo ra bốn crate. Khi nói "thêm crate `serde`", người ta thường nói tới crate thư viện của package `serde`.
- **Module** là một không gian tên bên trong crate, khai báo bằng `mod ten;` (nội dung nằm ở file khác) hoặc `mod ten { ... }` (nội dung ngay tại chỗ).

{{fig:ch12-ba-khai-niem}}

### 2. Một ví dụ có cấu trúc

Chương này dùng một thư viện quản lý kho hàng nhỏ để minh họa:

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

Gốc của thư viện là `lib.rs`. Nó khai báo các module con và quyết định những gì được công khai:

{{code:chapter-12/src/lib.rs}}

Module `san_pham` định nghĩa một sản phẩm, với trường giá **riêng tư**:

{{code:chapter-12/src/kho/san_pham.rs}}

Module `ton_kho` dùng `SanPham` từ module anh em, qua đường dẫn `super::`:

{{code:chapter-12/src/kho/ton_kho.rs}}

Và chương trình dùng thư viện từ bên ngoài:

{{bin:chapter-12/modules}}

{{out:chapter-12/modules}}

### 3. Quyền truy cập

| Từ khóa | Thấy được từ |
|---|---|
| (không có) | Module hiện tại và các module con của nó |
| `pub` | Mọi nơi (nếu các module cha cũng công khai) |
| `pub(crate)` | Toàn bộ crate hiện tại, không lộ ra ngoài |
| `pub(super)` | Module cha |
| `pub(in crate::a::b)` | Một module cụ thể |

**Đóng gói nằm ở ranh giới module, không phải ở class.** Hãy nhìn struct `SanPham`: các trường `sku` và `ten` là `pub`, nhưng trường `gia` thì không. Hệ quả là code bên ngoài module `san_pham` không thể viết `SanPham { sku: ..., ten: ..., gia: 0 }` để tạo một sản phẩm giá 0, cũng không thể sửa `sp.gia = -5`. Cách duy nhất để tạo sản phẩm là đi qua hàm `SanPham::moi`, nơi kiểm tra bất biến "giá phải lớn hơn 0" và trả về `None` nếu vi phạm. Dòng output `gia 0 -> None` cho thấy điều đó.

Đây là cách Rust làm *đóng gói* (*encapsulation*): không có `private` trên từng trường như Java, mà là ranh giới module. Mọi code trong cùng module với `SanPham` đều thấy được trường `gia` — module là đơn vị tin cậy.

**Module riêng tư.** `noi_bo` được khai báo bằng `mod noi_bo;` (không có `pub`), và hàm bên trong là `pub(crate)`. Code trong cùng crate thư viện dùng được nó, nhưng chương trình bên ngoài — kể cả binary trong cùng package — thì không. Viết `chapter_12::noi_bo::chuan_hoa` từ binary sẽ báo lỗi `E0603: module 'noi_bo' is private`.

### 4. Đường dẫn, `use` và re-export

Đường dẫn trong Rust có ba điểm bắt đầu đặc biệt:

- `crate::` — gốc của crate hiện tại.
- `super::` — module cha.
- `self::` — module hiện tại.

`use` đưa một tên vào phạm vi hiện tại để khỏi viết đường dẫn dài mỗi lần.

**Re-export.** Dòng `pub use kho::san_pham::SanPham;` trong `lib.rs` đáng được chú ý đặc biệt. Nó đưa `SanPham` lên gốc của thư viện, nên người dùng có thể viết `chapter_12::SanPham` thay vì `chapter_12::kho::san_pham::SanPham`. Quan trọng hơn: cấu trúc module bên trong giờ là chi tiết cài đặt. Bạn có thể tổ chức lại thư mục, gộp hay tách module, mà API công khai không thay đổi. Nhiều crate lớn có cấu trúc bên trong hàng chục tầng, nhưng người dùng chỉ thấy một API phẳng ở gốc.

**Quy ước khi `use`.** Cộng đồng Rust có một quy ước nhỏ nhưng hữu ích: với **hàm**, `use` dừng ở module cha rồi gọi qua tên module — `use std::fs; fs::read(...)` — để người đọc biết ngay hàm đến từ đâu. Với **kiểu**, `use` đến tận tên kiểu — `use std::collections::HashMap;` — vì tên kiểu thường đã đủ rõ ràng.

### 5. Workspace

Một **workspace** gom nhiều package lại, dùng chung một file `Cargo.lock` và một thư mục `target/`. Mọi package trong workspace dùng cùng phiên bản của mọi thư viện phụ thuộc, và chỉ phải biên dịch mỗi thư viện một lần.

Toàn bộ code của cuốn sách này là một workspace hơn ba mươi package (`code/Cargo.toml`, đã xem ở chương 2). Các package có thể phụ thuộc lẫn nhau bằng đường dẫn — chương 31 dùng lại thư viện GPU viết ở chương 29:

```toml
[dependencies]
chapter-29 = { path = "../chapter-29" }
```

Lưu ý: tên package có dấu gạch ngang (`chapter-29`) được dùng trong code với dấu gạch dưới (`chapter_29`), vì `-` không hợp lệ trong định danh Rust.

Thư viện thẻ của nhóm Minh được tổ chức thành một workspace bốn crate: `the-core` (kiểu dữ liệu và phân tích, không phụ thuộc gì bên ngoài), `the-ngan-hang` (định dạng của từng ngân hàng, phụ thuộc `the-core`), `the-ffi` (giao diện C cho các dịch vụ cũ, chương 20), và `the-cli` (công cụ dòng lệnh để kiểm tra file sao kê). Khi sửa định dạng một ngân hàng, chỉ `the-ngan-hang` và những crate phụ thuộc nó phải biên dịch lại.

{{fig:ch12-the}}

:::thuc-te Quy tắc mũi tên đi xuống
Nhóm treo hình trên lên tường và giữ một luật: mũi tên chỉ được đi xuống. `the-core` không được biết ngân hàng nào tồn tại. Có lần Vy cần một hàm của `the-ngan-hang` ngay trong `the-core`; Cargo từ chối vì vòng phụ thuộc. Hóa ra hàm ấy vốn không thuộc về ngân hàng nào cả, và chỗ đúng của nó là `the-core`. Trình biên dịch vừa làm công việc của một kiến trúc sư.
:::

### 6. Feature flag

Feature cho phép người dùng thư viện bật hoặc tắt những phần chức năng tùy chọn — và những thư viện phụ thuộc đi kèm:

```toml
[features]
default = ["json"]
json = ["dep:serde_json"]
gpu = ["dep:wgpu"]
```

Trong code, phần phụ thuộc vào feature được bọc bởi `#[cfg(feature = "gpu")]`, và chỉ được biên dịch khi feature được bật. Người dùng không cần GPU sẽ không phải tải và biên dịch `wgpu` — một thư viện lớn.

Có một quy tắc quan trọng: feature phải **cộng dồn** (*additive*). Bật thêm một feature không được làm hỏng chức năng đã có. Lý do là trong một cây phụ thuộc lớn, Cargo hợp nhất mọi feature được yêu cầu cho cùng một crate. Nếu crate A cần `serde` với feature `derive`, và crate B cần `serde` không có `derive`, Cargo sẽ biên dịch `serde` với `derive` cho cả hai. Một feature mà "tắt" thứ gì đó sẽ làm hỏng crate B một cách bí ẩn.

{{fig:ch12-feature}}

### 7. Publish lên crates.io

```bash
cargo login          # token từ crates.io
cargo publish --dry-run
cargo publish
```

Trước khi publish, `Cargo.toml` cần có `license`, `description`, `repository`. Hãy nhớ một điều: **phiên bản đã publish không thể xóa**. Bạn chỉ có thể `yank` — đánh dấu để dự án mới không chọn nó nữa, nhưng dự án đã khóa phiên bản đó trong `Cargo.lock` vẫn tải được. Thiết kế này đảm bảo không ai có thể làm hỏng bản build của người khác bằng cách xóa một thư viện — bài học từ sự cố `left-pad` năm 2016 của hệ sinh thái npm, khi việc gỡ một gói mười một dòng làm hỏng bản build của hàng nghìn dự án.

Chuỗi cung ứng phần mềm là một bề mặt tấn công thật. Với dự án nghiêm túc, hãy dùng `cargo audit` để kiểm tra các lỗ hổng đã được công bố trong thư viện phụ thuộc, và cân nhắc `cargo vet` hoặc `cargo deny` để kiểm soát những crate nào được phép vào dự án.

## Góc chuyên sâu: semver và những thay đổi phá vỡ ngầm

Semver nói rằng phiên bản PATCH và MINOR không được phá vỡ API. Nhưng trong Rust, có những thay đổi *trông như* chỉ thêm vào mà thực ra là phá vỡ:

- **Thêm biến thể vào một enum công khai.** Mọi người dùng đang `match` phủ hết enum đó sẽ bị lỗi biên dịch "non-exhaustive patterns".
- **Thêm trường `pub` vào một struct công khai.** Mọi người dùng đang tạo struct bằng cú pháp `Kieu { a, b }` sẽ bị lỗi thiếu trường.
- **Thêm phương thức không có mặc định vào một trait công khai.** Mọi người dùng đã cài trait đó sẽ bị lỗi thiếu phương thức.

Công cụ để phòng tránh là thuộc tính `#[non_exhaustive]`. Đặt trên enum, nó buộc người dùng ngoài crate luôn có nhánh `_` khi `match`. Đặt trên struct, nó cấm người dùng ngoài crate tạo struct trực tiếp. Bạn giữ được quyền thêm biến thể và trường trong tương lai mà không phá semver. Các enum lỗi trong thư viện công khai gần như luôn nên là `#[non_exhaustive]`.

Công cụ `cargo-semver-checks` tự động so sánh API của phiên bản bạn sắp publish với phiên bản trước, và báo nếu có thay đổi phá vỡ mà số phiên bản không phản ánh. Nhiều dự án lớn chạy nó trong CI.

## Lỗi thường gặp

- **Quên khai báo `mod ten;` trong module cha.** File `.rs` tồn tại nhưng không được biên dịch, và `use` báo không tìm thấy. Rust không tự quét thư mục như một số ngôn ngữ khác.
- **Có cả `kho.rs` và `kho/mod.rs`.** Lỗi trùng module. Chọn một kiểu. Từ Rust 2018, bạn có thể dùng `kho.rs` cùng với thư mục `kho/` chứa các module con — nhiều người thích cách này hơn vì tránh được cả chục file cùng tên `mod.rs`.
- **Làm mọi thứ `pub` "cho tiện".** Kết quả là một API khổng lồ mà bạn không thể thay đổi bất cứ thứ gì nữa mà không phá vỡ người dùng. Đây là cách `normalizeAmount` sinh ra.
- **Vòng phụ thuộc giữa các crate trong workspace.** Cargo từ chối. Tách phần dùng chung ra một crate thứ ba mà cả hai cùng phụ thuộc.

## Bài tập

1. Thêm module `kho::bao_cao` với hàm `pub(super) fn tong_hop`, và gọi nó từ `TonKho`. Thử gọi nó từ binary và đọc lỗi.
2. Đánh dấu một enum lỗi là `#[non_exhaustive]` và quan sát điều gì thay đổi ở chỗ `match` trong binary.
3. Thêm feature `xuat_csv` cho chapter-12, chỉ biên dịch hàm xuất CSV khi feature được bật. Biên dịch với và không có `--features xuat_csv`.
4. Tạo một workspace riêng gồm ba crate `core`, `cli`, `server`; cho `cli` và `server` cùng dùng `core`.
5. Thiết kế cây module cho thư viện thẻ của nhóm Minh: module nào công khai, module nào `pub(crate)`, kiểu nào được re-export ở gốc?

## Lời giải tham khảo

**Bài 1.** Thêm `mod bao_cao;` vào `kho/mod.rs` và viết `pub(super) fn tong_hop(...)`. `TonKho` gọi được qua `super::bao_cao::tong_hop`. Từ binary, lỗi bạn nhận được là `E0603`, và nó nói về *module* `bao_cao` trước khi nói tới hàm.

**Bài 2.** Binary phải thêm nhánh `_ => ...`, dù mọi biến thể hiện có đã được liệt kê. Bên trong thư viện thì không cần. Đó chính là mục đích: người ngoài phải sẵn sàng cho những biến thể chưa ra đời.

**Bài 3.** Trong `Cargo.toml`:

```toml
[features]
xuat_csv = []
```

Rồi đặt `#[cfg(feature = "xuat_csv")]` lên hàm. Nếu binary cũng dùng hàm đó, thêm `required-features = ["xuat_csv"]` vào mục `[[bin]]`; nếu không, bản build mặc định sẽ không tìm thấy hàm.

**Bài 5.** Một thiết kế hợp lý:

| Module | Mức truy cập | Lý do |
|---|---|---|
| `giao_dich` (kiểu dữ liệu) | `pub`, re-export `GiaoDich` ở gốc | người dùng cầm nó mọi lúc |
| `loi` | `pub`, re-export `LoiPhanTich`, `#[non_exhaustive]` | người dùng cần `match`, và lỗi mới sẽ xuất hiện |
| `doc_truong` (đọc BCD, ASCII, độ dài) | `pub(crate)` | chi tiết cài đặt, sẽ còn đổi |
| `ngan_hang::bank_a`, … | riêng tư, chỉ lộ qua trait | không ai bên ngoài được gọi quy tắc làm tròn của riêng một ngân hàng |

Dòng cuối là câu trả lời cho `normalizeAmount`: hàm ấy vẫn tồn tại, chỉ là không ai với tới được nó nữa.

## Tóm tắt

- Package chứa crate; crate là đơn vị biên dịch, chứa cây module.
- Mọi thứ mặc định là riêng tư; `pub`, `pub(crate)`, `pub(super)` mở ra một cách có chủ đích. Đóng gói nằm ở ranh giới module: trường riêng tư cộng hàm tạo kiểm tra bất biến.
- Re-export giúp API công khai gọn gàng và độc lập với cấu trúc bên trong.
- Workspace cho dự án nhiều crate; feature flag phải cộng dồn; phiên bản đã publish không xóa được.
- Dùng `#[non_exhaustive]` và `cargo-semver-checks` để giữ semver nghiêm túc.

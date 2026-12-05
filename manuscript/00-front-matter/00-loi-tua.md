---
title: "Lời tựa"
---

# Lời tựa

Cuốn sách này dạy Rust theo một đường thẳng: từ chương trình "Xin chào" đầu tiên, qua ownership và borrow checker — hai khái niệm làm Rust khác mọi ngôn ngữ bạn từng học — đến lập trình đồng thời, `unsafe`, FFI, tối ưu hiệu năng; rồi đi vào **những dự án thật đã chuyển sang Rust** và **lập trình GPU trực tiếp từ Rust**.

Mục tiêu không phải là liệt kê cú pháp. Mục tiêu là để sau khi đọc xong, bạn trả lời được ba câu hỏi:

1. **Vì sao** Rust bắt mình viết như vậy? (Trình biên dịch đang bảo vệ mình khỏi lỗi gì?)
2. **Bên dưới** máy đang làm gì? (Bộ nhớ nằm ở đâu, ai giải phóng, tốn bao nhiêu?)
3. **Khi nào** nên — và không nên — chọn Rust cho một dự án thật?

## Phiên bản

Sách viết cho **Rust 1.100.1** (phát hành 27/11/2026) và **Edition 2024**. Các tính năng mới được ghi rõ "từ Rust 1.xx" để bạn biết khi đọc code cũ. Một số tính năng mới xuất hiện trong sách:

| Phiên bản | Tính năng dùng trong sách |
|-----------|---------------------------|
| 1.85 | Edition 2024, async closure |
| 1.86 | Trait upcasting (`&dyn Sub` → `&dyn Super`) |
| 1.88 | Let chains (`if let ... && let ...`) |
| 1.93 | `<[T]>::as_array`, `VecDeque::pop_front_if` |
| 1.94 | `<[T]>::array_windows` |
| 1.95 | `cfg_select!`, if-let guard trong `match`, `Vec::push_mut`, `Atomic*::update` |
| 1.96 | `assert_matches!`, kiểu range mới trong `core::range` |
| 1.97 | `bit_width`, `isolate_highest_one`; target `nvptx64` nâng mức tối thiểu lên `sm_70` |
| 1.98 | `algebraic_add` và họ hàng, `format_into` + `NumBuffer`, `strip_circumfix` |
| 1.99 | Định nghĩa hàm C-variadic bằng Rust, `Vec::into_parts`/`from_parts` |
| 1.100 | Kiểu never `!` ổn định, trait `Allocator`, `DropGuard`, `Box::map`, `Vec::from_fn`, `trim_prefix` |

Nguồn: các bài "Announcing Rust 1.xx" tại <https://blog.rust-lang.org/>.

## Cấu trúc sách

- **Phần 1 — Nền tảng** (chương 1–6): cài đặt, cú pháp, ownership, borrowing, struct/enum/pattern.
- **Phần 2 — Trung cấp** (chương 7–13): xử lý lỗi, collections, generic & trait, lifetime, closure & iterator, module, kiểm thử.
- **Phần 3 — Nâng cao** (chương 14–22): smart pointer, đồng thời, async, trait nâng cao, macro, unsafe & allocator, FFI, hiệu năng, `no_std`.
- **Phần 4 — Dự án thực tế** (chương 23–27): vì sao các tổ chức chuyển sang Rust; Discord, Cloudflare, Figma, Linux kernel, Windows, Android, Firecracker, fish shell, Ruff, uv...; mỗi chương có ví dụ thu nhỏ chạy được.
- **Phần 5 — Rust và GPU** (chương 28–31): kiến trúc GPU, compute shader với wgpu, CUDA từ Rust, các dự án GPU thật (Zed, Burn, Candle, driver GPU trong Linux).
- **Phần 6 — Phụ lục** (chương 32): lộ trình học tiếp và cheat sheet.

Nếu đã biết Rust cơ bản, bạn có thể nhảy thẳng tới Phần 3. Nếu chỉ quan tâm lý do kinh doanh/kỹ thuật để chuyển sang Rust, đọc chương 1 rồi Phần 4.

## Mỗi chương gồm

**Mục tiêu → Câu chuyện → Kiến thức → Ví dụ chạy được → Góc chuyên sâu → Lỗi thường gặp → Bài tập → Tóm tắt.**

## Code mẫu

Mọi ví dụ nằm trong thư mục `code/` của repo, mỗi chương là một package Cargo (`code/chapter-NN`), mỗi ví dụ là một binary trong `src/bin/`. **Không có ví dụ nào được dán tay vào sách**: công cụ build chèn đúng file nguồn, và phần "Kết quả chạy" là output thật do `tools/verify.js` ghi lại trên máy tác giả (Windows 11, CPU 8 luồng, GPU Intel Iris Xe). Các con số thời gian sẽ khác trên máy bạn — điều quan trọng là tỉ lệ và xu hướng.

```bash
git clone https://github.com/phamtuanchip/rust_book
cd rust_book/code
cargo run --release --bin xin_chao          # chạy một ví dụ
cargo test --workspace                      # chạy toàn bộ test
cd .. && npm install && npm run verify      # build + chạy mọi ví dụ, ghi lại output
```

Thư mục gốc có `rust-toolchain.toml` khóa phiên bản 1.100.1: `rustup` sẽ tự cài đúng bản khi bạn chạy `cargo` lần đầu.

## Quy ước

- Thuật ngữ tiếng Anh được giữ nguyên (ownership, borrow, trait, lifetime...) vì đó là từ bạn sẽ gặp trong tài liệu, thông báo lỗi và khi phỏng vấn. Lần đầu xuất hiện có giải thích tiếng Việt.
- Tên biến, hàm trong ví dụ dùng tiếng Việt không dấu để bạn phân biệt rõ đâu là từ khóa/API của Rust, đâu là tên do chúng ta tự đặt.
- Số liệu về các dự án thực tế đều kèm đường dẫn tới bài viết gốc của tổ chức đó. Đó là số **họ công bố**, trong bối cảnh của họ — không phải lời hứa cho dự án của bạn.

Chúc bạn đọc vui. Khi trình biên dịch từ chối code của bạn, hãy nhớ: nó đang làm việc mà ở ngôn ngữ khác bạn phải tự làm lúc 2 giờ sáng khi production sập.

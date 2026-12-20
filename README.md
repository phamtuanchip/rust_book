# Lập trình Rust — Từ cơ bản đến chuyên sâu

Sách tiếng Việt dạy Rust từ con số không tới lập trình hệ thống, đồng thời, `unsafe`/FFI, hiệu năng; phân tích **các dự án thật đã chuyển sang Rust** (Discord, Cloudflare, Android, Linux kernel, Windows, Firecracker, fish, Ruff, uv...) và **lập trình GPU trực tiếp từ Rust** (wgpu compute shader, rust-gpu, Burn, Candle, Zed; CUDA trình bày ở dạng lý thuyết kèm yêu cầu phần cứng).

Sách viết theo lối kể chuyện: một nhóm kỹ sư (hư cấu) ở một công ty thanh toán Việt Nam đi từ đêm hệ thống sập vì lỗi bộ nhớ trong code C, qua việc dùng AI agent dịch code sang Rust và kiểm chứng bằng trình biên dịch, đến chấm điểm gian lận trên GPU — xuyên suốt cùng lịch sử ngôn ngữ và làn sóng viết lại sang Rust của cả ngành.

**Tác giả**: Tommy Pham.

- **Đọc online**: https://phamtuanchip.github.io/rust_book/
- **Tải PDF** (sinh lại mỗi lần phát hành): https://github.com/phamtuanchip/rust_book/releases/latest/download/lap-trinh-rust.pdf
- **Phiên bản Rust**: 1.100.1 (27/11/2026), Edition 2024 — khóa trong [`rust-toolchain.toml`](rust-toolchain.toml)

## Nội dung (32 chương, 6 phần)

| Phần | Chương |
|------|--------|
| 1. Nền tảng | 1 Rust là gì, từ khóa, hàm, biến · 2 Cài đặt & Cargo · 3 Biến, kiểu, hàm · 4 Ownership · 5 Borrowing & slice · 6 Struct, enum, pattern |
| 2. Trung cấp | 7 Xử lý lỗi & kiểu never `!` · 8 Collections · 9 Generic & trait · 10 Lifetime · 11 Closure & iterator · 12 Module, crate, workspace · 13 Kiểm thử |
| 3. Nâng cao | 14 Smart pointer · 15 Đồng thời · 16 Async/Tokio · 17 Trait nâng cao · 18 Macro · 19 Unsafe & `Allocator` · 20 FFI · 21 Hiệu năng & SIMD · 22 `no_std`, nhúng, WebAssembly |
| 4. Dự án thực tế | 23 Vì sao chuyển sang Rust · 24 Dịch vụ mạng không GC (Discord, Cloudflare Pingora, Figma, npm, Dropbox) · 25 Hệ điều hành & hạ tầng (Linux, Windows, Android, Firecracker, fish) · 26 Công cụ dev (Ruff, uv, SWC, Turbopack, Biome) · 27 Song song trên CPU (Rayon) |
| 5. Rust và GPU | 28 Kiến trúc GPU · 29 Compute shader với wgpu · 30 CUDA và Rust (lý thuyết, yêu cầu phần cứng) · 31 Dự án GPU thực tế (Zed, Burn, Candle, driver GPU) |
| 6. Phụ lục | 32 Lộ trình học tiếp & cheat sheet |

Mỗi chương: **Mục tiêu → Câu chuyện → Kiến thức → Ví dụ chạy được → Góc chuyên sâu → Lỗi thường gặp → Bài tập → Lời giải tham khảo → Tóm tắt**.

Sách có **128 hình minh họa** (sơ đồ kiến trúc, lưu đồ, sơ đồ bộ nhớ, hình bấm xem từng bước), vẽ bằng code nên đổi màu theo nền sáng, giấy, tối và in được vào PDF. Bản online có tìm kiếm không cần gõ dấu, nhớ chỗ đang đọc, chỉnh cỡ chữ và lật chương bằng phím mũi tên.

## Code mẫu

`code/` là một Cargo workspace: mỗi chương một package `code/chapter-NN`, mỗi ví dụ là một binary trong `src/bin/`. **76 ví dụ** (trong đó 27 chương trình là lời giải bài tập), tất cả:
- biên dịch sạch với `-D warnings` và `cargo clippy -- -D warnings`;
- được chèn nguyên văn vào sách (không dán tay);
- có **output thật** trong `code/chapter-NN/out/*.txt` (ghi trên máy tác giả: Windows 11, 8 luồng CPU, GPU Intel Iris Xe).

```bash
cd code
cargo run --release --bin xin_chao        # chạy một ví dụ
cargo run --release --bin gpu_matmul      # nhân ma trận trên GPU (wgpu)
cargo test --workspace                    # unit + integration + doc test
```

Ví dụ GPU dùng wgpu và cần adapter có hỗ trợ compute (Vulkan/Metal/DX12/GL tùy máy), kể cả một số GPU tích hợp trong laptop; CI dùng Vulkan phần mềm (lavapipe). Thiếu adapter sẽ được báo là bỏ qua ở máy đọc sách, còn CI coi đó là lỗi. Chương 30 (CUDA) chỉ có code minh họa, không nằm trong bộ ví dụ chạy tự động; yêu cầu phần cứng ghi ở cuối chương.

## Cấu trúc repo

```
rust_book/
├── manuscript/              # nguồn sách (Markdown + front-matter)
├── code/                    # Cargo workspace (chương 30 không có code) + crate proc-macro chapter-18-derive
├── figures/                 # hình minh họa, vẽ bằng code (mỗi phần một file)
├── metadata.yaml            # tên sách, phiên bản, repo, tên file PDF, tên các phần (publisher đọc file này)
├── publisher/               # bản sao của my_books/publisher — ĐỪNG sửa ở đây, sửa ở my_books rồi sync
│   ├── engine/build.js      # check | html | pdf | all
│   ├── engine/svg.js        # bộ vẽ hình: hộp, mũi tên, ô nhớ, biểu đồ, sơ đồ tuần tự
│   ├── engine/check-figures.js  # mở trang bằng Chrome, tìm chữ tràn/đè trong hình và trang tràn ngang
│   ├── engine/verify-rust.js    # build + chạy mọi ví dụ, ghi output thật
│   └── templates/           # book.css (HTML), print.css (PDF), reader.js (tìm kiếm, bước hình, màu nền)
├── tools/new-chapter.sh     # tạo package chương mới
├── prompts/                 # system prompt + khung chương cho viết cùng AI
├── .claude/                 # agent "tac-gia-sach-lap-trinh" + skill "viet-sach-lap-trinh"
└── .github/workflows/
    ├── ci.yml               # clippy, test, chạy mọi ví dụ (có Vulkan phần mềm cho wgpu)
    ├── pages.yml            # push main -> build HTML -> GitHub Pages
    └── release.yml          # push tag v* -> build PDF -> gắn vào GitHub Release
```

## Build sách

Yêu cầu: Node 18+, Chrome hoặc Edge (hoặc đặt `CHROME_PATH`), Rust (rustup tự cài 1.100.1).

```bash
npm install
npm run verify        # build + chạy mọi ví dụ, cập nhật code/chapter-*/out/
npm run verify -- --no-write   # kiểm tra mà không thay đổi output tham chiếu
npm run check         # kiểm tra nguồn: số chương liên tục, file code tồn tại, fence có ngôn ngữ
npm run build:html    # -> dist/
npm run check:figures # kiểm hình và bề rộng điện thoại trên dist/ (cần Chrome/Edge)
npm run build:pdf     # -> formats/lap-trinh-rust.pdf
```

## Công cụ phát hành dùng chung (my_books/publisher)

Bộ dựng sách (HTML, PDF, kiểm hình, chạy ví dụ) đã chuyển sang repo `my_books`, thư mục `publisher/`, để mọi quyển dùng chung một mẫu. Repo này giữ một bản sao trong `publisher/` để GitHub Actions tự build được. Khi sửa công cụ: sửa ở `my_books/publisher`, rồi trong `my_books` chạy `node publisher/cli.js rust_book sync` và commit thay đổi ở đây.

## Phát hành

```bash
git tag v0.3.0 && git push origin v0.3.0
```
Workflow `release.yml` dựng lại PDF (ghi số phiên bản lên bìa) và gắn vào GitHub Release; link "Tải PDF" trên site luôn trỏ tới bản mới nhất. Muốn sinh lại PDF cho tag cũ: chạy workflow *Release PDF* thủ công với tham số `tag`.

## Viết tiếp cùng AI

Repo có agent Claude Code `tac-gia-sach-lap-trinh` (`.claude/agents/`) và skill `viet-sach-lap-trinh` (`.claude/skills/`) mô tả quy trình: tra phiên bản Rust mới nhất → viết code trước → `npm run verify` → viết chương với placeholder `{{bin:...}}`/`{{out:...}}` → `npm run check && npm run build:html`.

## Tiến độ

- [x] 32 chương + lời tựa + 6 trang mở đầu phần, viết theo lối kể chuyện; HTML + PDF.
- [x] Mọi chương có hình minh họa và lời giải tham khảo cho bài tập.
- [x] 76/76 ví dụ biên dịch sạch, clippy sạch, chạy thật và lưu output; 9 test (unit, integration, doc) đạt.
- [x] Ví dụ GPU (wgpu) chạy thật trên Intel Iris Xe; kết quả GPU khớp CPU.
- [ ] Rà soát lại các mốc thời gian và số liệu case study ở Phần 4–5 với nguồn gốc trước mỗi lần phát hành lớn.
- [ ] EPUB (pandoc) cho bản ebook.

## Giấy phép

Code: MIT (xem [LICENSE](LICENSE)). Nội dung sách: © Tommy Pham, đọc miễn phí online; vui lòng ghi nguồn khi trích dẫn.

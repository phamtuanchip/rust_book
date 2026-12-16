---
name: viet-sach-lap-trinh
description: Viết sách lập trình tiếng Việt (Rust, C, C++, Java, Node, ...) theo pipeline chuẩn của anh Tuân — manuscript Markdown, code mẫu chạy được, HTML GitHub Pages, PDF sinh lại mỗi khi tag release. Dùng khi viết/sửa/duyệt một chương, thêm ví dụ code, dựng repo sách mới, hoặc cập nhật sách theo phiên bản ngôn ngữ mới.
---

# Skill: viết sách lập trình

Áp dụng cho mọi repo `*_book` (c_book, cpp_book, java_book, nodejs_book, rust_book...). Mẫu chuẩn nhất: `cpp_book` và `rust_book`.

## 1. Cấu trúc repo chuẩn

```
<lang>_book/
├── manuscript/00-front-matter/, partN-<ten>/chNN-<slug>.md   # nguồn sách, YAML front-matter
├── code/chapter-NN/...            # ví dụ CHẠY ĐƯỢC, output thật trong out/<ten>.txt (Rust)
├── publisher/                     # bản sao my_books/publisher (sửa ở my_books rồi sync)
│   ├── engine/build.js            # npm run check | build:html | build:pdf
│   ├── engine/verify-rust.js      # npm run verify: biên dịch + chạy mọi ví dụ, ghi output
│   └── templates/                 # book.css, print.css, reader.js
├── prompts/system.md, chapter-template.md
├── metadata.yaml                  # title, subtitle, author, language: vi, version
└── .github/workflows/ ci.yml (code), pages.yml (HTML → Pages), release.yml (tag v* → PDF → Release)
```

Front-matter mỗi chương: `chapter`, `title`, `part`, `code`. Số chương liên tục; `npm run check` bắt lỗi.

## 2. Khung một chương

**Mục tiêu → Câu chuyện/động lực → Kiến thức (mục đánh số) → Ví dụ chạy được → Góc chuyên sâu (bên dưới lớp trừu tượng: bộ nhớ, chi phí, assembly) → Lỗi thường gặp → Bài tập → Tóm tắt.**

- Mỗi khái niệm: *vì sao cần* → *cách dùng* → *điều gì xảy ra bên dưới* → *khi nào không nên dùng*.
- **Lối viết kể chuyện, không phải tài liệu tra cứu**: độ dài theo độ khó (2.000–4.000 từ là gợi ý, không phải quota); phần "Câu chuyện" là một cảnh cụ thể (nhân vật, thời điểm, sự cố, đối thoại ngắn) nối với mạch truyện xuyên suốt của sách; phần Kiến thức giải thích bằng đoạn văn, gạch đầu dòng chỉ cho liệt kê thật sự. Nhân vật hư cấu phải được tuyên bố là hư cấu trong lời tựa; không gán lời nói hư cấu cho người thật.
- Mạch truyện của rust_book: nhóm kỹ sư công ty thanh toán (Minh, chị Lan, anh Khoa, Vy, anh Tùng) — đêm sập vì lỗi C → AI dịch sang Rust + ba cửa kiểm tra (trình biên dịch, test dữ liệu vàng, người review) → chạy song song → GPU chấm điểm gian lận → một năm sau (chương cuối). Giữ con số nhất quán với output thật.
- Chương dự án thực tế: bài toán gốc → điểm nghẽn của triển khai cũ và vì sao nhóm chọn Rust thay cho các phương án khác → kiến trúc giải pháp → số liệu **có nguồn** (link bài gốc) → ví dụ thu nhỏ chạy được → bài học áp dụng.

## 3. Quy tắc nội dung

- Tiếng Việt tự nhiên, xưng "chúng ta", câu ngắn; giữ thuật ngữ tiếng Anh (ownership, borrow checker, trait, lifetime, kernel, warp...) và giải thích lần đầu xuất hiện.
- Không văn sáo rỗng ("trong thế giới công nghệ ngày nay...").
- **Không bịa**: API, tên hàm, phiên bản, số liệu benchmark, tên công ty/dự án. Số liệu phải kèm nguồn (link) và ghi rõ "theo X công bố". Không chắc → ghi "cần kiểm tra" hoặc bỏ.
- Phiên bản ngôn ngữ mới nhất: tra trang chính thức (vd. https://blog.rust-lang.org/releases/latest) trước khi viết; ghi rõ tính năng nào có từ phiên bản nào.
- Mọi code fence khai báo ngôn ngữ (`rust`, `toml`, `bash`, `text`, `wgsl`, `c`).

## 3b. Hình minh họa và ghi chú (rust_book)

- Mỗi chương 2–5 hình: sơ đồ kiến trúc, lưu đồ quyết định, sơ đồ bộ nhớ, biểu đồ từ số đo thật. Không vẽ ASCII trong `text`. Chèn bằng `{{fig:chNN-ten}}` trên một dòng riêng; định nghĩa trong `figures/phanN.js` (`{ cap, draw(d) }`, hoặc `steps: [{ cap, draw }]` cho hình nhiều bước), API vẽ ở `publisher/engine/svg.js`.
- Chú thích hình nói điều người đọc phải rút ra, không lặp lại tên hình. Số trong hình phải khớp output hoặc ghi rõ "minh họa".
- Sau khi build, chạy `npm run check:figures` (thêm tiền tố trang để kiểm riêng, `SHOT=<thư mục>` để chụp) và nhìn ảnh bằng mắt.
- Ghi chú: `:::meo|nho|can-than|thuc-te|hoi Tiêu đề` … `:::`. Dùng ít, mỗi cái một ý.
- Front-matter có thêm `summary:` (một, hai câu dẫn dưới tên chương). Mục `## Lời giải tham khảo` đứng ngay trước `## Tóm tắt` và được gập lại trên web; lời giải có code phải là binary chạy thật `loi_giai_chNN.rs`, có `assert`.
- `npm run verify` ghi đè output có số đo thời gian: nếu bài viết đang trích số cũ, khôi phục file output đó.

## 4. Quy tắc code mẫu

- Không dán lại code/output của package: dùng `{{bin:chapter-NN/<ten>}}`, `{{code:chapter-NN/<duong-dan>}}` và `{{out:chapter-NN/<ten>}}`; build.js chèn file thật. Đặt lệnh chạy hoàn chỉnh cạnh ví dụ đầu tiên (thư mục, package, binary và điều kiện phần cứng).
- Mỗi ví dụ phải biên dịch sạch (không cảnh báo) và chạy được trước khi vào sách; output ghi bằng `npm run verify`.
- Ví dụ cần phần cứng đặc biệt mà tác giả không có để chạy thật (vd. GPU NVIDIA cho CUDA): viết chương ở dạng **lý thuyết**, code chỉ là minh họa (không có trường `code:` trong front-matter), và ghi rõ **yêu cầu phần cứng/phần mềm** (đời GPU, driver, toolkit, hệ điều hành). Không đưa output tự tính tay vào sách như thể là output thật.
- GPU: ưu tiên wgpu với adapter và driver có hỗ trợ compute; không hứa mọi GPU đều chạy. Báo rõ adapter phần cứng/phần mềm, backend, thiết bị và trường hợp phải bỏ qua.
- Code ngắn, một ý; chú thích tiếng Việt không dấu hoặc có dấu đều được nhưng thống nhất trong một repo.

## 5. Quy trình

1. Đọc `prompts/system.md` của repo + chương trước/sau để giữ mạch.
2. Viết code mẫu trước → `npm run verify -- chapter-NN` cho tới khi sạch.
3. Viết chương, chèn code bằng placeholder.
4. Duyệt theo hai lượt: (a) kiểm chứng kỹ thuật bằng tiêu chí ở dưới, (b) đọc bản HTML như độc giả mới, theo chuỗi cài → chạy → gặp lỗi → sửa → bài tập.
5. `npm run check && npm run build:html` → mở `dist/` xem trên desktop và màn hình hẹp; `npm run build:pdf` khi cần.
6. Cập nhật mục Tiến độ trong README. Commit theo chương.
7. Chỉ phát hành khi được tác giả yêu cầu: `git tag vX.Y.Z && git push --tags` → workflow release sinh PDF và gắn vào GitHub Release; Pages tự deploy khi push main.

## 6. Checklist duyệt chương

- [ ] Đúng kỹ thuật với phiên bản đã nêu; mọi API tồn tại.
- [ ] Ví dụ chạy được, output thật.
- [ ] Số liệu có nguồn; không quảng cáo quá đà; có nêu mặt trái/giới hạn.
- [ ] Có bài tập và tóm tắt; liên kết sang chương liên quan.
- [ ] Không lộ thông tin cá nhân ngoài tên tác giả trong metadata.

## 7. Cổng chất lượng trước khi merge

- Phân loại code: **chạy được**, **cố ý lỗi** (kèm lỗi hoặc exit mong đợi), **trích đoạn cần ngữ cảnh**, **minh họa lý thuyết**. Không đưa mã giả hoặc lựa chọn lệnh kiểu `a | b` vào khối Bash có vẻ copy chạy được. Với ví dụ cố ý lỗi, kiểm cả đúng kiểu lỗi; timeout hoặc hỏng dependency không được tính là pass.
- Cài/chạy từ checkout sạch với lệnh hiển thị cho độc giả. Test cả snippet inline quan trọng, các câu trong bảng và chú thích có tuyên bố kỹ thuật, không chỉ các binary. Với Rust, kiểm lại quy tắc ownership, UTF-8 và contract FFI bằng ví dụ ngắn hoặc tài liệu chuẩn đúng phiên bản.
- Rust: chạy kiểm tra workspace (`cargo test --locked --workspace`, `cargo clippy --locked --workspace --all-targets -- -D warnings` trong `code/`) và dùng `npm run verify -- --no-write` ở root để audit không làm thay đổi output tham chiếu. `--require-gpu` khi có adapter phù hợp; báo số chạy đạt, skip, lỗi và compile-only riêng. Bài GPU phải đối chiếu với CPU, fail nếu sai và có ít nhất một ca không chia hết kích thước workgroup nếu có xử lý biên.
- Benchmark ghi kích thước dữ liệu, máy/backend, release build, phần đo (kernel hay cả đọc kết quả), số lần chạy và mức dao động; con số trên máy tác giả không là cam kết cho độc giả. Nếu chỉ đo một lần, ghi rõ là minh họa, không suy rộng.
- Đọc HTML với mắt độc giả: câu chuyện phải dẫn đến quyết định kỹ thuật cụ thể; cho snippet tối thiểu trước listing dài; mỗi bài khó nên có checklist hoặc ví dụ tự kiểm có đầu ra kỳ vọng. Kiểm lối vào nội dung, mục lục, code block và điều hướng trên màn hình hẹp.
- Ghi commit/toolchain, lệnh và kết quả thực tế ở handoff; đánh dấu phần chưa được xác minh. Không suy từ CI xanh rằng giáo trình, thuật ngữ hoặc mọi tuyên bố trong văn bản đều đúng.

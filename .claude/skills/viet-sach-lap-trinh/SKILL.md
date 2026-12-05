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
├── code/chapter-NN/...            # ví dụ CHẠY ĐƯỢC, output thật trong *.runout.txt
├── templates/book.css, print.css  # CSS dùng chung HTML + riêng PDF
├── tools/build.js                 # node tools/build.js check|html|pdf|all
├── tools/verify.js                # biên dịch + chạy mọi ví dụ, ghi *.runout.txt
├── prompts/system.md, chapter-template.md
├── metadata.yaml                  # title, subtitle, author, language: vi, version
└── .github/workflows/ ci.yml (code), pages.yml (HTML → Pages), release.yml (tag v* → PDF → Release)
```

Front-matter mỗi chương: `chapter`, `title`, `part`, `code`. Số chương liên tục; `npm run check` bắt lỗi.

## 2. Khung một chương

**Mục tiêu → Câu chuyện/động lực → Kiến thức (mục đánh số) → Ví dụ chạy được → Góc chuyên sâu (bên dưới lớp trừu tượng: bộ nhớ, chi phí, assembly) → Lỗi thường gặp → Bài tập → Tóm tắt.**

- Mỗi khái niệm: *vì sao cần* → *cách dùng* → *điều gì xảy ra bên dưới* → *khi nào không nên dùng*.
- Chương dự án thực tế: bài toán gốc → vì sao ngôn ngữ cũ không giải được → kiến trúc giải pháp → số liệu **có nguồn** (link bài gốc) → ví dụ thu nhỏ chạy được → bài học áp dụng.

## 3. Quy tắc nội dung

- Tiếng Việt tự nhiên, xưng "chúng ta", câu ngắn; giữ thuật ngữ tiếng Anh (ownership, borrow checker, trait, lifetime, kernel, warp...) và giải thích lần đầu xuất hiện.
- Không văn sáo rỗng ("trong thế giới công nghệ ngày nay...").
- **Không bịa**: API, tên hàm, phiên bản, số liệu benchmark, tên công ty/dự án. Số liệu phải kèm nguồn (link) và ghi rõ "theo X công bố". Không chắc → ghi "cần kiểm tra" hoặc bỏ.
- Phiên bản ngôn ngữ mới nhất: tra trang chính thức (vd. https://blog.rust-lang.org/releases/latest) trước khi viết; ghi rõ tính năng nào có từ phiên bản nào.
- Mọi code fence khai báo ngôn ngữ (`rust`, `toml`, `bash`, `text`, `wgsl`, `c`).

## 4. Quy tắc code mẫu

- Không dán code/output bằng tay: dùng `{{code:chapter-NN/<duong-dan>}}` và `{{out:chapter-NN/<ten>}}`; build.js chèn file thật.
- Mỗi ví dụ phải biên dịch sạch (không cảnh báo) và chạy được trước khi vào sách; output ghi bằng `npm run verify`.
- Ví dụ cần phần cứng đặc biệt (GPU NVIDIA, MCU): vẫn phải **biên dịch** được trong CI; khi chạy thiếu phần cứng thì in thông báo rõ ràng thay vì panic.
- Code ngắn, một ý; chú thích tiếng Việt không dấu hoặc có dấu đều được nhưng thống nhất trong một repo.

## 5. Quy trình

1. Đọc `prompts/system.md` của repo + chương trước/sau để giữ mạch.
2. Viết code mẫu trước → `npm run verify -- chapter-NN` cho tới khi sạch.
3. Viết chương, chèn code bằng placeholder.
4. `npm run check && npm run build:html` → mở `dist/` xem; `npm run build:pdf` khi cần.
5. Cập nhật mục Tiến độ trong README. Commit theo chương.
6. Phát hành: `git tag vX.Y.Z && git push --tags` → workflow release sinh PDF và gắn vào GitHub Release; Pages tự deploy khi push main.

## 6. Checklist duyệt chương

- [ ] Đúng kỹ thuật với phiên bản đã nêu; mọi API tồn tại.
- [ ] Ví dụ chạy được, output thật.
- [ ] Số liệu có nguồn; không quảng cáo quá đà; có nêu mặt trái/giới hạn.
- [ ] Có bài tập và tóm tắt; liên kết sang chương liên quan.
- [ ] Không lộ thông tin cá nhân ngoài tên tác giả trong metadata.

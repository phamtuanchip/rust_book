---
chapter: 26
title: "Công cụ cho lập trình viên: Ruff, uv, SWC, Turbopack, Biome, Zed"
part: 4
code: code/chapter-26
---

# Chương 26. Công cụ cho lập trình viên: Ruff, uv, SWC, Turbopack, Biome, Zed

## Mục tiêu
- Hiểu vì sao làn sóng công cụ cho Python và JavaScript được viết lại bằng Rust.
- Phân tích nguồn gốc tốc độ: biên dịch ra mã máy, song song hóa an toàn, cấu trúc dữ liệu tốt, cache thông minh.
- Viết một linter tối giản song song trên mọi nhân CPU.

## Câu chuyện
Công cụ của một ngôn ngữ thường được viết bằng chính ngôn ngữ đó: linter Python viết bằng Python, bundler JavaScript viết bằng JavaScript. Hợp lý về cộng đồng, nhưng giới hạn về tốc độ: trình thông dịch, GC, khó song song (GIL của Python, mô hình một luồng của Node). Khi codebase lên hàng triệu dòng, lint mất phút, cài dependency mất phút, build mất phút — nhân với hàng nghìn lập trình viên và hàng chục nghìn lượt CI mỗi ngày.

Từ khoảng 2020, một làn sóng công cụ mới xuất hiện, phần lớn viết bằng Rust, với lời hứa nhanh hơn một đến hai bậc độ lớn:

| Công cụ | Thay cho | Ngôn ngữ phục vụ | Ghi chú công bố |
|---|---|---|---|
| **Ruff** (Astral) | Flake8, isort, Black... | Python | Nhanh hơn 10–100 lần so với linter hiện có, theo README dự án |
| **uv** (Astral) | pip, pip-tools, virtualenv, pyenv | Python | Nhanh hơn 10–100 lần so với pip, theo README dự án |
| **Polars** | pandas (một phần) | Python/Rust | DataFrame đa luồng, thực thi lười |
| **SWC** | Babel | JS/TS | Được Next.js dùng làm trình biên dịch |
| **Turbopack** | Webpack | JS/TS | Bundler tăng dần của Vercel |
| **Rspack** | Webpack | JS/TS | Tương thích API Webpack (ByteDance) |
| **Biome** | ESLint + Prettier | JS/TS/JSON/CSS | Một công cụ cho format + lint |
| **oxc**, **Rolldown** | ESLint, Rollup | JS/TS | Rolldown hướng tới làm bundler cho Vite |
| **Deno** | Node.js | JS/TS | Runtime viết bằng Rust quanh V8 |
| **Zed** | — | Mọi ngôn ngữ | Trình soạn thảo vẽ giao diện bằng GPU (chương 31) |

(Số liệu tốc độ là của chính các dự án công bố, trên benchmark của họ. Hãy đo trên codebase của bạn.)

## Kiến thức

### 1. Tốc độ đến từ đâu
1. **Mã máy thay vì thông dịch**: cùng thuật toán, thường nhanh hơn 10–50 lần chỉ nhờ biên dịch.
2. **Song song hóa thật**: Python có GIL, Node chủ yếu một luồng; Rust + Rayon dùng mọi nhân, và borrow checker đảm bảo không data race (chương 15). Lint 10.000 file là bài toán "song song ngượng ngùng" (embarrassingly parallel).
3. **Cấu trúc dữ liệu chặt**: token, AST nằm liên tục trong arena (`Vec` + chỉ số), chuỗi được mượn từ nguồn gốc (zero-copy, chương 10), cấp phát tối thiểu.
4. **Thiết kế mới**: Ruff gộp hàng chục plugin vào một lần duyệt AST; uv dùng cache toàn cục và hard-link thay vì sao chép file; Turbopack tính toán tăng dần ở cấp hàm.
5. **Phân phối dễ**: một binary tĩnh, không cần runtime — `pip install ruff` thực chất tải về binary Rust đã biên dịch (đóng gói bằng maturin).

### 2. Ví dụ: linter song song tối giản

{{bin:chapter-26/mini_linter}}

{{out:chapter-26/mini_linter}}

- `kiem_tra` là hàm **thuần**: nhận `&str`, trả `Vec<Loi>`. Không trạng thái chung → song song hóa không cần khóa.
- Chuyển từ tuần tự sang song song chỉ là đổi `iter()` → `par_iter()` và `flat_map` → `flat_map_iter`. Nếu `kiem_tra` vô tình sửa trạng thái chung không đồng bộ, đoạn code **không biên dịch** (closure phải `Fn + Send + Sync`).
- Kết quả `assert_eq!` khẳng định hai cách cho cùng số lỗi; Rayon giữ thứ tự khi `collect` từ iterator có chỉ số.
- Mã luật (E501, W291, W191, T201) lấy cảm hứng từ cách Ruff đặt tên theo luật của Flake8/pycodestyle.

Tỉ lệ tăng tốc không đạt bằng số luồng vì phần sinh dữ liệu, cấp phát `Vec` kết quả và băng thông bộ nhớ. Linter thật còn phải đọc file (I/O) và phân tích cú pháp đầy đủ — phần phân tích cú pháp mới là phần nặng và hưởng lợi nhiều nhất.

### 3. Kiến trúc của một linter thật kiểu Ruff
```text
file .py ──► lexer (token, zero-copy) ──► parser (AST trong arena)
         ──► một lần duyệt AST, chạy mọi luật đã bật ──► chẩn đoán + bản sửa tự động
song song theo file (Rayon) + cache kết quả theo hash nội dung file
```
Chạy trong vài trăm mili giây cho codebase lớn nghĩa là có thể chạy **mỗi lần lưu file** trong editor — thay đổi cách lập trình viên làm việc, không chỉ CI nhanh hơn.

### 4. Bài học khi xây công cụ cho ngôn ngữ khác bằng Rust
- **Giữ tương thích** với công cụ cũ (cấu hình, mã luật, định dạng output) để người dùng chuyển không đau — Ruff đọc `pyproject.toml`, Rspack tương thích cấu hình Webpack.
- **Phân phối qua kênh của hệ sinh thái đích** (PyPI, npm) bằng maturin, napi-rs.
- **Plugin là thách thức**: hệ plugin viết bằng ngôn ngữ đích (JS, Python) làm mất lợi thế tốc độ hoặc phức tạp hóa kiến trúc; nhiều dự án chọn tích hợp sẵn luật hoặc dùng WebAssembly cho plugin.

## Góc chuyên sâu: arena và chỉ số cho AST
Cây cú pháp với `Box<Node>` cấp phát hàng triệu khối nhỏ rải rác → chậm, kém cache. Các parser hiệu năng cao (oxc, rustc, Ruff) cấp phát node trong **arena** (chương 19) hoặc lưu node trong `Vec<Node>` và tham chiếu bằng chỉ số `u32`. Lợi ích: cấp phát gần như miễn phí, duyệt liên tục trong bộ nhớ, giải phóng cả cây một lần, chỉ số `u32` nhỏ hơn con trỏ 64-bit. Trait `Allocator` ổn định ở 1.100 giúp mẫu này dùng thẳng với `Vec`/`Box` chuẩn.

## Lỗi thường gặp
- Song song hóa ở mức quá mịn (mỗi dòng một task) → chi phí lập lịch lớn hơn công việc. Song song theo file hoặc theo khối.
- Giữ `Mutex<Vec<Loi>>` chung để các luồng đẩy kết quả → tranh chấp; để mỗi luồng tự gom rồi gộp (như `flat_map_iter` + `collect`).
- Bỏ qua I/O: đọc 100.000 file nhỏ có thể chậm hơn phần phân tích; dùng song song cả phần đọc và cache.

## Bài tập
1. Thêm luật `E711` (so sánh với `None` bằng `==`) và `F401` đơn giản (import không dùng — chỉ kiểm tra tên xuất hiện lại trong file).
2. Đọc file thật từ một thư mục bằng crate `walkdir` hoặc `ignore` (bộ duyệt thư mục của ripgrep), song song bằng Rayon.
3. Thêm cache: bỏ qua file có hash nội dung không đổi so với lần chạy trước.
4. Đóng gói linter thành module Python bằng PyO3 + maturin; gọi từ Python.

## Tóm tắt
- Ruff, uv, SWC, Turbopack, Biome, Deno... cho thấy công cụ viết bằng Rust có thể nhanh hơn một đến hai bậc độ lớn so với công cụ viết bằng ngôn ngữ đích.
- Tốc độ đến từ mã máy, song song an toàn, cấu trúc dữ liệu chặt (arena, zero-copy) và thiết kế lại kiến trúc.
- Hàm thuần + Rayon = song song hóa một dòng code, được trình biên dịch bảo đảm an toàn.

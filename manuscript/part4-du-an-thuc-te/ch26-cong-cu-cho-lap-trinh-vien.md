---
chapter: 26
title: "Công cụ cho lập trình viên: Ruff, uv, SWC, Turbopack, Biome, Zed"
part: 4
code: code/chapter-26
summary: "Một công cụ chạy bốn phút tạo ra một thói quen; chạy một giây, nó tạo ra thói quen khác hẳn. Tốc độ của Ruff và uv đến từ đâu."
---

# Chương 26. Công cụ cho lập trình viên: Ruff, uv, SWC, Turbopack, Biome, Zed

## Mục tiêu

Nếu bạn là lập trình viên Python hoặc JavaScript, rất có thể bạn đã dùng Rust mà không biết. Linter bạn chạy mỗi lần lưu file, công cụ cài gói, trình biên dịch của framework web — ngày càng nhiều trong số chúng được viết bằng Rust. Chương này tìm hiểu vì sao. Đọc xong, bạn sẽ:

- hiểu vì sao cả một làn sóng công cụ cho Python và JavaScript đang được viết lại bằng Rust;
- phân tích nguồn gốc của tốc độ: biên dịch ra mã máy, song song hóa an toàn, cấu trúc dữ liệu chặt chẽ, và thiết kế lại kiến trúc;
- viết một linter tối giản chạy song song trên mọi nhân CPU, và thấy vì sao Rust làm cho việc song song hóa trở nên an toàn đến mức nhàm chán.

## Câu chuyện: bốn phút và một ly cà phê

Vy — kỹ sư trẻ nhất nhóm — có một thói quen mà ai cũng biết: mỗi lần đẩy code lên, cô đi pha cà phê. Không phải vì cô nghiện cà phê, mà vì pipeline CI của repo Python chính của công ty mất trung bình bốn phút để chạy xong bước kiểm tra: hai phút để cài dependency bằng `pip`, một phút rưỡi để chạy Flake8, isort và Black, và nửa phút cho những thứ còn lại. Nhân với khoảng hai trăm lượt đẩy code mỗi ngày của cả công ty, đó là hơn mười ba giờ CI mỗi ngày — và rất nhiều ly cà phê.

Một ngày, anh Tùng ở nhóm dữ liệu gửi vào kênh chat chung một đường link tới một công cụ tên là **Ruff**, kèm một dòng: "Thử cái này đi". Vy thử. Trên toàn bộ repo — khoảng bốn trăm nghìn dòng Python — Ruff chạy xong trong chưa đầy một giây. Cô chạy lại, vì nghĩ mình đã gõ nhầm lệnh. Vẫn chưa đầy một giây.

Tuần sau, nhóm thay `pip` bằng **uv** — một công cụ cài gói Python cũng của cùng công ty Astral, cũng viết bằng Rust. Bước cài dependency giảm từ hai phút xuống còn khoảng mười giây khi có cache. Pipeline CI giảm từ bốn phút xuống dưới một phút.

{{fig:ch26-ci}}

Vy không còn đi pha cà phê sau mỗi lần đẩy code nữa. Quan trọng hơn: vì Ruff đủ nhanh, cô cấu hình nó chạy **mỗi lần lưu file** trong editor. Lỗi được bắt trước khi cô kịp chuyển sang dòng tiếp theo. Đó không chỉ là CI nhanh hơn — đó là một cách làm việc khác.

Vy tò mò: vì sao một công cụ viết bằng Rust lại có thể nhanh hơn công cụ Python làm cùng việc đến cả trăm lần? Chương này trả lời câu hỏi đó.

## Kiến thức

### 1. Làn sóng công cụ mới

Công cụ của một ngôn ngữ thường được viết bằng chính ngôn ngữ đó: linter Python viết bằng Python, bundler JavaScript viết bằng JavaScript. Điều này hợp lý về mặt cộng đồng — người dùng công cụ cũng có thể đóng góp cho công cụ. Nhưng nó đặt ra một giới hạn về tốc độ: trình thông dịch, bộ thu gom rác, và khó khăn trong song song hóa (GIL của Python, mô hình một luồng của Node.js). Khi codebase lớn lên hàng triệu dòng, lint mất vài phút, cài dependency mất vài phút, build mất vài phút — nhân với hàng nghìn lập trình viên và hàng chục nghìn lượt CI mỗi ngày.

Từ khoảng năm 2020, một làn sóng công cụ mới xuất hiện, phần lớn viết bằng Rust, với lời hứa nhanh hơn một đến hai bậc độ lớn:

| Công cụ | Thay cho | Ngôn ngữ phục vụ | Ghi chú công bố |
|---|---|---|---|
| **Ruff** (Astral) | Flake8, isort, Black... | Python | Nhanh hơn 10–100 lần so với linter hiện có, theo README dự án |
| **uv** (Astral) | pip, pip-tools, virtualenv, pyenv | Python | Nhanh hơn 10–100 lần so với pip, theo README dự án |
| **Polars** | pandas (một phần) | Python/Rust | DataFrame đa luồng, thực thi lười |
| **SWC** | Babel | JS/TS | Được Next.js dùng làm trình biên dịch |
| **Turbopack** | Webpack | JS/TS | Bundler tăng dần của Vercel |
| **Rspack** | Webpack | JS/TS | Tương thích API Webpack (ByteDance) |
| **Biome** | ESLint + Prettier | JS/TS/JSON/CSS | Một công cụ cho cả format và lint |
| **oxc**, **Rolldown** | ESLint, Rollup | JS/TS | Rolldown hướng tới làm bundler cho Vite |
| **Deno** | Node.js | JS/TS | Runtime viết bằng Rust quanh V8 |
| **Zed** | — | Mọi ngôn ngữ | Trình soạn thảo vẽ giao diện bằng GPU (chương 31) |

Số liệu tốc độ trong bảng là của chính các dự án công bố, trên benchmark của họ. Hãy đo trên codebase của bạn — nhưng đừng ngạc nhiên nếu con số tương tự.

Có một điểm đáng chú ý: phần lớn những công cụ này được phân phối qua kênh của chính hệ sinh thái đích. Bạn cài Ruff bằng `pip install ruff`, cài Biome bằng `npm install`. Người dùng không cần biết, và thường không biết, rằng thứ họ vừa tải về là một file nhị phân Rust đã biên dịch.

### 2. Tốc độ đến từ đâu

Không có phép màu nào ở đây. Tốc độ đến từ năm nguồn cụ thể, và chúng cộng dồn với nhau.

**Một: mã máy thay vì thông dịch.** Cùng một thuật toán, viết bằng Rust và biên dịch ra mã máy, thường nhanh hơn bản Python từ mười đến năm mươi lần — chỉ nhờ không phải thông dịch từng lệnh, không phải kiểm tra kiểu động ở mỗi phép tính, và không phải đóng hộp mỗi số nguyên thành một đối tượng trên heap.

**Hai: song song hóa thật sự.** Python có GIL (*Global Interpreter Lock*), chỉ cho phép một luồng chạy code Python tại một thời điểm. Node.js chủ yếu chạy trên một luồng. Rust cùng Rayon dùng mọi nhân CPU — và borrow checker đảm bảo không có data race (chương 15). Lint mười nghìn file là một bài toán "song song ngượng ngùng" (*embarrassingly parallel*): mỗi file độc lập với file khác. Trên máy tám nhân, đó là thêm khoảng sáu đến tám lần nữa.

**Ba: cấu trúc dữ liệu chặt chẽ.** Token và cây cú pháp nằm liên tục trong bộ nhớ, trong arena (`Vec` cộng chỉ số), thay vì rải rác thành hàng triệu đối tượng nhỏ trên heap. Chuỗi được *mượn* từ nội dung file gốc thay vì sao chép (zero-copy, chương 10). Cấp phát ở mức tối thiểu. Tất cả những điều này làm cho cache CPU làm việc hiệu quả (chương 21).

**Bốn: thiết kế lại kiến trúc.** Đây là điểm thường bị bỏ qua. Ruff không chỉ là "Flake8 viết bằng Rust". Flake8 chạy mỗi plugin như một lượt duyệt riêng qua mã nguồn; Ruff gộp hàng trăm luật vào **một lần duyệt** cây cú pháp duy nhất. uv dùng một cache toàn cục và *hard-link* file từ cache vào môi trường ảo thay vì sao chép. Turbopack tính toán tăng dần ở cấp từng hàm. Viết lại từ đầu cho phép sửa những quyết định kiến trúc mà công cụ cũ không thể thay đổi vì lý do tương thích.

{{fig:ch26-mot-luot}}

**Năm: phân phối dễ dàng.** Một file nhị phân tĩnh, không cần runtime. Không có "phiên bản Python nào?" hay "phiên bản Node nào?". `pip install ruff` tải về một file nhị phân Rust đã biên dịch sẵn, được đóng gói thành wheel bằng **maturin** (chương 20).

### 3. Ví dụ: linter song song tối giản

{{bin:chapter-26/mini_linter}}

{{out:chapter-26/mini_linter}}

Ví dụ sinh ra bốn nghìn file Python giả lập, rồi chạy bốn luật kiểm tra đơn giản trên mỗi file — dòng quá dài, khoảng trắng cuối dòng, dùng tab, và còn sót lệnh `print` — theo hai cách: tuần tự và song song.

**Hàm thuần là chìa khóa.** Hàm `kiem_tra` nhận một `&str` và trả về một `Vec<Loi>`. Nó không đọc hay sửa bất kỳ trạng thái chung nào. Đó là một **hàm thuần** — kết quả chỉ phụ thuộc vào đầu vào. Hàm thuần có thể được gọi song song trên bao nhiêu luồng cũng được, mà không cần khóa, không cần đồng bộ, không có gì để tranh chấp.

**Chuyển sang song song chỉ là đổi tên hàm.** Bản tuần tự dùng `files.iter().flat_map(...)`. Bản song song dùng `files.par_iter().flat_map_iter(...)`. Đó là toàn bộ sự khác biệt. Và đây là phần kỳ diệu: nếu một ngày nào đó ai đó sửa `kiem_tra` để nó vô tình ghi vào một biến chung không đồng bộ — ví dụ một bộ đếm toàn cục — đoạn code song song sẽ **không biên dịch được**, vì closure truyền cho Rayon phải thỏa mãn `Fn + Send + Sync`. Trong Python hay JavaScript, lỗi đó sẽ chỉ lộ ra như một con số đếm sai thỉnh thoảng, rất khó tái hiện.

**Kiểm chứng kết quả.** Câu lệnh `assert_eq!` trong ví dụ khẳng định rằng hai cách cho cùng số lỗi. Rayon còn giữ nguyên thứ tự kết quả khi `collect` từ một iterator có chỉ số — nên báo cáo lỗi song song có cùng thứ tự với báo cáo tuần tự.

**Tên luật quen thuộc.** Các mã luật E501, W291, W191, T201 lấy cảm hứng từ cách Ruff đặt tên theo mã luật của Flake8 và pycodestyle — để người dùng chuyển từ công cụ cũ không phải học lại.

**Vì sao chỉ nhanh hơn 3,5 lần trên 8 luồng?** Tỷ lệ tăng tốc không đạt bằng số luồng, vì một phần thời gian dành cho sinh dữ liệu, cấp phát các `Vec` kết quả, và băng thông bộ nhớ dùng chung. Một linter thật còn phải đọc file từ đĩa và phân tích cú pháp đầy đủ — và phần phân tích cú pháp mới là phần nặng nhất, cũng là phần được hưởng lợi nhiều nhất từ song song hóa.

### 4. Kiến trúc của một linter thật kiểu Ruff

{{fig:ch26-kien-truc}}

Lexer chia mã nguồn thành token, mỗi token chỉ là một cặp vị trí bắt đầu và kết thúc trong chuỗi gốc — không sao chép. Parser xây cây cú pháp trong một arena. Một lần duyệt cây chạy mọi luật đã bật, mỗi luật nhìn vào những nút mà nó quan tâm. Kết quả là danh sách chẩn đoán, nhiều cái kèm theo bản sửa tự động. Toàn bộ chạy song song theo file, và kết quả được cache theo hash nội dung — file không đổi thì không phải kiểm tra lại.

Khi tất cả những điều này cộng lại, một codebase lớn được kiểm tra trong vài trăm mili giây. Và khi một công cụ chạy trong vài trăm mili giây, nó có thể chạy **mỗi lần lưu file**. Đó là sự thay đổi về chất, không chỉ về lượng: lỗi được bắt trong vài giây sau khi viết, thay vì vài phút sau khi đẩy code — như Vy đã trải nghiệm.

### 5. Bài học khi xây công cụ cho ngôn ngữ khác bằng Rust

- **Giữ tương thích với công cụ cũ.** Cấu hình, mã luật, định dạng output — mọi thứ người dùng đã quen. Ruff đọc cấu hình từ `pyproject.toml` và dùng cùng mã luật với Flake8; Rspack tương thích với cấu hình Webpack. Người dùng có thể chuyển trong một buổi chiều.
- **Phân phối qua kênh của hệ sinh thái đích** — PyPI, npm — bằng maturin và napi-rs. Không ai muốn cài Rust chỉ để dùng một linter Python.
- **Plugin là thách thức lớn nhất.** Người dùng ESLint đã quen viết luật bằng JavaScript. Nhưng một hệ plugin viết bằng ngôn ngữ đích sẽ phải gọi qua lại giữa Rust và JavaScript cho mỗi nút cây cú pháp — làm mất phần lớn lợi thế tốc độ. Nhiều dự án chọn tích hợp sẵn luật vào công cụ, hoặc dùng WebAssembly cho plugin.

### 6. Còn AI thì sao?

Có một sự giao thoa thú vị giữa chương này và câu chuyện AI của cả cuốn sách. AI agent viết code nhanh hơn con người nhiều lần — và chúng chạy linter, formatter, test, type checker sau *mỗi* thay đổi để tự kiểm tra. Một agent có thể chạy linter hàng trăm lần trong một phiên làm việc. Khi mỗi lần mất một phút, agent bị chậm lại đáng kể; khi mỗi lần mất một phần mười giây, vòng lặp "viết – kiểm tra – sửa" của agent nhanh như suy nghĩ.

Nói cách khác: công cụ nhanh không chỉ phục vụ con người. Chúng là hạ tầng cho thế hệ lập trình viên mới — cả người lẫn máy.

## Góc chuyên sâu: arena và chỉ số cho cây cú pháp

Cách "sách giáo khoa" để biểu diễn cây cú pháp trong Rust là dùng `Box<Node>` cho mỗi con — giống như cây biểu thức ở chương 14. Nhưng với một file mười nghìn dòng, đó là hàng trăm nghìn lần cấp phát nhỏ, rải rác khắp heap. Chậm khi cấp phát, chậm khi duyệt (vì cache miss), chậm khi giải phóng.

Các parser hiệu năng cao — oxc, rustc, Ruff — đều dùng một trong hai cách thay thế. Cách thứ nhất: cấp phát mọi nút trong một **arena** (chương 19). Cách thứ hai: lưu mọi nút trong một `Vec<Node>` duy nhất, và tham chiếu tới nút con bằng chỉ số `u32` thay vì con trỏ.

Lợi ích cộng dồn:

- cấp phát gần như miễn phí — chỉ là tăng một con trỏ, hoặc `push` vào vector;
- các nút nằm liên tục trong bộ nhớ, nên duyệt cây thân thiện với cache;
- giải phóng cả cây bằng một thao tác duy nhất;
- chỉ số `u32` chiếm 4 byte, một nửa so với con trỏ 64 bit — cây nhỏ hơn, vừa cache hơn.

Trait `Allocator` ổn định ở Rust 1.100 giúp mẫu arena dùng trực tiếp được với `Vec` và `Box` chuẩn, không cần collection tự viết.

## Lỗi thường gặp

- **Song song hóa ở mức quá mịn.** Mỗi dòng code một task, và chi phí lập lịch lớn hơn chính công việc. Song song theo file hoặc theo khối lớn.
- **Dùng `Mutex<Vec<Loi>>` chung để các luồng đẩy kết quả vào.** Mọi luồng tranh nhau một khóa. Để mỗi luồng tự gom kết quả của mình, rồi gộp lại ở cuối — chính là điều `flat_map_iter` cùng `collect` làm.
- **Bỏ qua I/O.** Đọc một trăm nghìn file nhỏ có thể chậm hơn cả phần phân tích. Song song hóa cả phần đọc, và dùng cache.

## Bài tập

1. Thêm luật `E711` (so sánh với `None` bằng `==`) và một phiên bản đơn giản của `F401` (import không dùng — chỉ cần kiểm tra tên được import có xuất hiện lại trong file không).
2. Đọc file thật từ một thư mục bằng crate `walkdir` hoặc `ignore` (bộ duyệt thư mục của ripgrep, tự bỏ qua file trong `.gitignore`), và song song hóa bằng Rayon.
3. Thêm cache: bỏ qua những file có hash nội dung không đổi so với lần chạy trước.
4. Đóng gói linter thành module Python bằng PyO3 và maturin, rồi gọi nó từ Python.
5. Chạy Ruff trên một repo Python mà bạn có, và so sánh thời gian với Flake8.

## Lời giải tham khảo

Lời giải ghép ba bài đầu thành một linter nhỏ nhưng trọn vẹn: duyệt thư mục thật, chạy song song, và nhớ kết quả theo nội dung file.

{{bin:chapter-26/loi_giai_ch26}}

{{out:chapter-26/loi_giai_ch26}}

- **Bài 1.** Cách đếm tên này đơn giản và sẽ sai khi tên nằm trong chuỗi hay chú thích. Linter thật dựng cây cú pháp và bảng phạm vi.
- **Bài 2.** Lời giải tự duyệt thư mục bằng `std::fs`. Crate `ignore` đáng dùng hơn cho dự án thật, vì nó hiểu `.gitignore` và duyệt song song.
- **Bài 3.** Lần hai không phải kiểm tra file nào; sửa một file thì chỉ file đó được làm lại. Khi lưu cache xuống đĩa, khóa phải gồm cả *phiên bản của công cụ và cấu hình*, nếu không bạn sẽ nhận kết quả của bộ luật cũ. Ngoài ra `DefaultHasher` không hứa giữ nguyên giá trị giữa các phiên bản Rust, nên cache trên đĩa cần một hàm băm cố định.

## Tóm tắt

- Ruff, uv, SWC, Turbopack, Biome, Deno cho thấy công cụ viết bằng Rust có thể nhanh hơn một đến hai bậc độ lớn so với công cụ viết bằng chính ngôn ngữ đích.
- Tốc độ đến từ năm nguồn cộng dồn: mã máy, song song hóa an toàn, cấu trúc dữ liệu chặt chẽ (arena, zero-copy), thiết kế lại kiến trúc, và phân phối dạng nhị phân.
- Hàm thuần cùng Rayon biến song song hóa thành việc đổi một dòng code, được trình biên dịch đảm bảo an toàn.
- Công cụ đủ nhanh để chạy mỗi lần lưu file thay đổi cách lập trình viên làm việc — và là hạ tầng cho cả AI agent viết code.

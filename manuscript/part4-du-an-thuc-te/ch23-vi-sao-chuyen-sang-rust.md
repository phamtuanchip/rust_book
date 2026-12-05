---
chapter: 23
title: "Vì sao các tổ chức chuyển sang Rust"
part: 4
code: code/chapter-23
---

# Chương 23. Vì sao các tổ chức chuyển sang Rust

## Mục tiêu
- Nắm bằng chứng công khai về chi phí của lỗi bộ nhớ và tác động của ngôn ngữ an toàn bộ nhớ.
- Phân loại các lý do chuyển sang Rust: an toàn, độ trễ không GC, hiệu năng/chi phí hạ tầng, tính đúng đắn đồng thời, phân phối dễ.
- Có khung đánh giá để quyết định *có nên* và *chuyển thế nào* cho dự án của bạn.

## Câu chuyện
Phần 4 không nhằm thuyết phục bạn viết lại mọi thứ bằng Rust. Nó trả lời câu hỏi cụ thể hơn: **những bài toán nào mà các tổ chức lớn thấy ngôn ngữ cũ không giải được (hoặc giải quá đắt), và Rust giải chúng thế nào?** Mỗi chương có một ví dụ thu nhỏ chạy được để bạn chạm vào cơ chế cốt lõi.

## Kiến thức

### 1. Bằng chứng: lỗi bộ nhớ là gốc của phần lớn lỗ hổng
| Nguồn | Số liệu công bố |
|---|---|
| Microsoft MSRC (2019) | ~70% CVE mỗi năm là lỗi an toàn bộ nhớ ([MSRC](https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/)) |
| Chromium | ~70% lỗi bảo mật nghiêm trọng là lỗi an toàn bộ nhớ ([chromium.org](https://www.chromium.org/Home/chromium-security/memory-safety/)) |
| Google Android (2024) | Tỉ lệ lỗ hổng an toàn bộ nhớ trong Android giảm từ 76% (2019) xuống 24% (2024), chủ yếu nhờ viết **code mới** bằng ngôn ngữ an toàn bộ nhớ thay vì viết lại code cũ ([Google Security Blog, 9/2024](https://security.googleblog.com/2024/09/eliminating-memory-safety-vulnerabilities-Android.html)) |

Phát hiện quan trọng của nhóm Android: lỗ hổng tập trung ở **code mới**; code cũ "già" dần và ít lỗi đi. Vì vậy chiến lược hiệu quả nhất không phải viết lại tất cả, mà là **viết code mới bằng Rust** và để code C/C++ cũ ổn định dần. Chiến lược này lặp lại trong hầu hết các case study ở các chương sau.

Các cơ quan chính phủ cũng lên tiếng: NSA (11/2022) và CISA cùng đối tác quốc tế ("The Case for Memory Safe Roadmaps", 12/2023 — [cisa.gov](https://www.cisa.gov/resources-tools/resources/case-memory-safe-roadmaps)) khuyến nghị nhà sản xuất phần mềm lập lộ trình chuyển sang ngôn ngữ an toàn bộ nhớ.

### 2. Năm lớp lỗi và cách Rust xử lý

{{bin:chapter-23/loi_bo_nho_kinh_dien}}

{{out:chapter-23/loi_bo_nho_kinh_dien}}

Ví dụ minh họa: lỗi tràn bộ đệm kiểu Heartbleed (2014, OpenSSL tin vào độ dài do kẻ tấn công khai báo và đọc lộ bộ nhớ) trong Rust hoặc trả `None` (`get`) hoặc panic có kiểm soát (`[]`) — **không bao giờ đọc lộ bộ nhớ**. Use-after-free và data race không biên dịch được. Null phải xử lý qua `Option`. Tràn số khi tính kích thước cấp phát được phát hiện thay vì cấp phát thiếu.

### 3. Năm động lực chuyển sang Rust
| Động lực | Ngôn ngữ cũ gặp gì | Ví dụ (chương) |
|---|---|---|
| **An toàn bộ nhớ** | C/C++: lỗ hổng, chi phí vá, sanitizer chậm | Android, Windows, Linux kernel, Chromium (25) |
| **Độ trễ dự đoán được** | GC (Go, Java): dừng/đột biến độ trễ | Discord (24) |
| **Chi phí hạ tầng** | CPU/RAM cao ở quy mô lớn | Cloudflare Pingora (24) |
| **Tốc độ cho người dùng** | Công cụ Python/JS viết bằng chính Python/JS chậm | Ruff, uv, SWC, Turbopack, Biome (26) |
| **Song song hóa an toàn** | Data race, khóa sai | Firefox Stylo, Rayon (26–27), GPU (Phần 5) |

### 4. Khi nào **không** nên chuyển
- **Đội không có thời gian học**: thường mất vài tuần để quen borrow checker, vài tháng để thành thạo. Một dự án gấp với đội chưa biết Rust là rủi ro.
- **Code cũ ổn định, ít thay đổi, ít bề mặt tấn công**: viết lại tốn kém và có thể *thêm* lỗi logic. Dữ liệu Android ủng hộ việc để code cũ yên.
- **Bài toán hợp hơn với ngôn ngữ khác**: Microsoft chọn **Go** (không phải Rust) cho bản port trình biên dịch TypeScript năm 2025, vì cấu trúc code Go gần với code TypeScript gốc nhất và bài toán là chuyển đổi cơ học một codebase lớn dựa nhiều vào GC ([TypeScript blog, 3/2025](https://devblogs.microsoft.com/typescript/typescript-native-port/)). Lựa chọn đúng phụ thuộc vào bài toán, không phải vào xu hướng.
- **Thời gian biên dịch** là vấn đề thật với codebase Rust lớn; cần đầu tư chia crate, cache CI (sccache), máy build mạnh.

### 5. Khung đánh giá cho dự án của bạn
1. **Đo nỗi đau hiện tại**: bao nhiêu lỗi/sự cố đến từ bộ nhớ, đồng thời, độ trễ GC, chi phí máy chủ?
2. **Chọn ranh giới nhỏ có giá trị cao**: một module phân tích đầu vào không tin cậy, một dịch vụ nóng, một thư viện dùng chung.
3. **Chọn cơ chế tích hợp**: dịch vụ riêng qua mạng (dễ nhất), thư viện qua FFI (chương 20, 25), module Python/Node (PyO3, napi-rs).
4. **Chạy song song và so sánh**: shadow traffic, A/B, đo p99 độ trễ, CPU, bộ nhớ, tỉ lệ lỗi.
5. **Quy tắc cho code mới**: một khi đã có nền tảng, code mới ở vùng đó viết bằng Rust.

## Góc chuyên sâu: "an toàn bộ nhớ" có phải chỉ là chuyện bảo mật?
Không. Lỗi bộ nhớ còn là nguồn của các sự cố khó tái hiện nhất: crash ngẫu nhiên, dữ liệu hỏng âm thầm, "heisenbug" biến mất khi bật log. Các nhóm chuyển sang Rust thường báo cáo lợi ích về **năng suất bảo trì** — refactor tự tin hơn vì trình biên dịch bắt lỗi — chứ không chỉ về bảo mật. Một số bài viết của Google về Rust trong Android cũng nhấn mạnh tỉ lệ thay đổi bị rollback thấp hơn với code Rust; hãy đọc trực tiếp các bài trên Google Security Blog để có số liệu chính xác, cập nhật.

## Lỗi thường gặp (khi thuyết phục tổ chức)
- Dùng số liệu của Google/Microsoft như lời hứa cho dự án của mình. Đo trên bài toán của bạn.
- Đề xuất "viết lại toàn bộ" → gần như luôn bị từ chối (và nên bị từ chối). Đề xuất một lát cắt nhỏ, có số đo trước/sau.
- Bỏ qua chi phí đào tạo, công cụ, tuyển dụng.

## Bài tập
1. Đọc bài viết Android 9/2024; tóm tắt trong 5 câu vì sao "code mới bằng Rust" hiệu quả hơn "viết lại code cũ".
2. Liệt kê 3 module trong một hệ thống bạn biết có xử lý đầu vào không tin cậy; đánh giá mức rủi ro bộ nhớ của từng module.
3. Viết một trang "đề xuất thử nghiệm Rust" cho đội của bạn theo khung 5 bước ở trên.

## Tóm tắt
- ~70% lỗ hổng nghiêm trọng ở các sản phẩm C/C++ lớn là lỗi bộ nhớ; Android giảm từ 76% xuống 24% nhờ viết code mới bằng ngôn ngữ an toàn.
- Năm động lực: an toàn, độ trễ không GC, chi phí hạ tầng, tốc độ công cụ, song song an toàn.
- Chuyển dần, đo lường, và biết khi nào ngôn ngữ khác là lựa chọn tốt hơn.

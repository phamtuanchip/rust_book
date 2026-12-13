---
title: "Phần 2 — Trung cấp: thư viện thẻ đầu tiên"
intro: true
summary: "Viết lại thư viện thẻ từ C sang Rust, với 143 lỗi biên dịch và ba cửa kiểm duyệt."
---

# Phần 2 — Trung cấp: thư viện thẻ đầu tiên

Sau ba tuần, nhóm của Minh đã vượt qua giai đoạn "cãi nhau với borrow checker" — ít nhất là phần lớn thời gian. Anh Khoa đồng ý cho một thử nghiệm có giới hạn: viết lại **thư viện phân tích dữ liệu thẻ** bằng Rust, giữ nguyên giao diện C để các dịch vụ cũ không phải sửa gì, chạy song song với bản C trong một tháng và so sánh kết quả từng giao dịch.

Vy đề xuất cách làm mà nửa năm trước không ai nghĩ tới: để AI agent đọc mã C cũ và viết bản Rust đầu tiên, sau đó cả nhóm review. Chị Lan đồng ý với một điều kiện: "AI viết gì cũng được, nhưng phải qua ba cửa — trình biên dịch Rust, bộ test chạy trên dữ liệu giao dịch thật đã ẩn danh, và mắt người."

Bản nháp đầu tiên của AI biên dịch không qua: 143 lỗi. Phần lớn là lỗi lifetime và lỗi kiểu. Vy hơi nản, nhưng chị Lan lại cười: "143 lỗi này, nếu là C, thì sẽ không có lỗi nào — và cả 143 sẽ nằm im chờ đến đêm thứ Bảy."

Phần 2 là những công cụ mà nhóm dùng mỗi ngày trong công việc đó: xử lý lỗi bằng `Result` thay vì mã lỗi hay exception, collections, generic và trait để mô hình hóa nhiều ngân hàng đối tác, lifetime để phân tích dữ liệu mà không sao chép, iterator để viết báo cáo, module để tổ chức codebase, và kiểm thử — thứ biến code do AI viết thành code đáng tin.

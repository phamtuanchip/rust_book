---
title: "Phần 3 — Nâng cao: khi Rust gặp hệ thống thật"
intro: true
summary: "Dịch vụ thật với hàng chục nghìn kết nối: đồng thời, async, unsafe, FFI, hiệu năng và máy POS 64 KB."
---

# Phần 3 — Nâng cao: khi Rust gặp hệ thống thật

Thư viện thẻ bằng Rust chạy song song với bản C suốt một tháng. Ba mươi mốt ngày, hơn bốn mươi triệu giao dịch, kết quả khớp tuyệt đối — trừ đúng 12 trường hợp. Khi điều tra, nhóm phát hiện cả 12 đều là **lỗi của bản C**: đọc lố hai byte rác ở cuối bộ đệm, cho kết quả "đúng" một cách tình cờ. Bản Rust từ chối những gói tin đó với thông báo lỗi rõ ràng.

Anh Khoa nhìn báo cáo rất lâu, rồi nói: "Được. Bước tiếp theo là dịch vụ trạng thái giao dịch. Cái đang giật mỗi vài phút ấy."

Dịch vụ đó khác hẳn một thư viện phân tích dữ liệu. Nó phục vụ hàng chục nghìn kết nối đồng thời, giữ hàng triệu bản ghi trong bộ nhớ, nói chuyện với module mã hóa phần cứng (HSM) qua thư viện C của nhà cung cấp, và mỗi mili giây độ trễ đều được đối tác ngân hàng đo đếm. Để làm được, nhóm cần những phần "khó" của Rust: smart pointer khi dữ liệu có nhiều chủ, lập trình đồng thời không có data race, async để phục vụ hàng chục nghìn kết nối, trait object cho hệ thống plugin, macro để sinh code, `unsafe` khi phải nói chuyện với phần cứng, FFI để gọi thư viện C, kỹ thuật đo và tối ưu hiệu năng — và cả `no_std`, khi chị Lan nảy ra ý tưởng đưa chính thư viện thẻ ấy vào firmware máy POS.

Đây là phần dày nhất của sách, và cũng là nơi bạn sẽ hiểu vì sao người ta nói Rust cho phép bạn viết code cấp thấp như C mà không phải *sợ* như khi viết C.

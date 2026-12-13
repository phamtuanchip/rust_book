---
title: "Phần 4 — Dự án thực tế: cả ngành đang chuyển dịch"
intro: true
summary: "Discord, Cloudflare, Linux, Windows, Ruff: hồ sơ từng cuộc chuyển dịch, với số liệu công bố và ví dụ chạy được."
---

# Phần 4 — Dự án thực tế: cả ngành đang chuyển dịch

Một năm sau đêm hệ thống sập, anh Khoa được mời nói chuyện tại một hội thảo công nghệ về câu chuyện "chuyển sang Rust" của công ty. Trong lúc chuẩn bị slide, anh nhận ra nhóm mình không hề đơn độc. Những gì họ trải qua — sự cố bộ nhớ trong code C cũ, độ trễ giật cục vì bộ thu gom rác, công cụ nội bộ chậm đến mức lập trình viên bỏ không dùng — chính là những gì Discord, Cloudflare, Google, Microsoft, Amazon đã trải qua trước họ, ở quy mô lớn hơn hàng nghìn lần. Và những tổ chức đó đã công bố khá chi tiết họ làm gì, vì sao, và kết quả ra sao.

Có một điều anh Khoa nhấn mạnh trong bài nói: **làn sóng này đang tăng tốc vì AI**. Trước đây, viết lại một hệ thống là dự án hàng năm trời, và lý do phổ biến nhất để từ chối là "không đủ người, không đủ thời gian". Bây giờ, AI agent có thể tạo bản dịch đầu tiên của hàng nghìn dòng code trong một buổi chiều. Phần khó còn lại — kiểm chứng bản dịch đúng — lại là thứ Rust làm tốt nhất: trình biên dịch nghiêm khắc, hệ kiểu biểu đạt, và bộ test của hệ thống cũ đóng vai trò "đáp án". Cơ quan nghiên cứu quốc phòng Mỹ DARPA thậm chí đã khởi động chương trình TRACTOR (*Translating All C to Rust*) năm 2024 để nghiên cứu chính hướng đi này.

Nhưng anh Khoa cũng nói thẳng mặt trái: không phải thứ gì cũng nên viết lại, AI không thay được người hiểu hệ thống, và có những bài toán mà ngôn ngữ khác hợp hơn.

Phần 4 mở từng hồ sơ một. Mỗi chương là một nhóm dự án thật — dịch vụ mạng, hệ điều hành và hạ tầng, công cụ cho lập trình viên, tính toán song song — với bài toán gốc, lý do ngôn ngữ cũ không giải được, cách Rust giải, số liệu do chính tổ chức đó công bố, và một ví dụ thu nhỏ chạy được để bạn chạm tay vào cơ chế cốt lõi.

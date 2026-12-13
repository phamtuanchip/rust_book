---
title: "Phần 5 — Rust và GPU: phát hiện gian lận trong mười mili giây"
intro: true
summary: "Từ kiến trúc GPU tới compute shader tự viết, lý thuyết CUDA, và những dự án Rust đang khai thác GPU trực tiếp."
---

# Phần 5 — Rust và GPU: phát hiện gian lận trong mười mili giây

Nhóm phân tích rủi ro của công ty có một mô hình học máy phát hiện giao dịch gian lận khá tốt. Vấn đề là nó chạy trong một dịch vụ Python, mỗi lần chấm điểm mất vài chục mili giây, và vào giờ cao điểm thì xếp hàng dài đến mức phải tắt bớt để không làm chậm thanh toán. "Mô hình tốt mà không dám bật thì cũng như không có," anh Khoa nói.

Trong phòng máy của công ty có hai máy chủ gắn GPU NVIDIA, mua cho việc huấn luyện mô hình, phần lớn thời gian ngồi không. Minh đặt câu hỏi: nếu dịch vụ thanh toán bằng Rust có thể gom giao dịch thành từng lô và gửi thẳng lên GPU để chấm điểm, không qua Python, không qua một tầng dịch vụ trung gian nào, thì độ trễ sẽ là bao nhiêu?

Câu hỏi đó dẫn nhóm vào một thế giới mới: thế giới mà một chip có hàng nghìn làn tính toán chạy cùng một lệnh, nơi bộ nhớ được chia thành nhiều tầng với tốc độ chênh nhau hàng trăm lần, và nơi một sai lầm nhỏ trong cách chép dữ liệu có thể khiến GPU chậm hơn cả CPU.

Phần 5 đi từ kiến trúc GPU, đến việc tự viết chương trình chạy trên GPU bằng wgpu — chạy trên mọi card đồ họa, kể cả GPU tích hợp trong laptop — đến lý thuyết CUDA cùng yêu cầu phần cứng cho những máy chủ NVIDIA, và cuối cùng là những dự án thật đã dùng Rust để khai thác GPU trực tiếp: trình soạn thảo vẽ giao diện ở 120 khung hình mỗi giây, framework học máy, và cả driver GPU trong nhân Linux.

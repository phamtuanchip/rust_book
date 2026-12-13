---
title: "Phần 1 — Nền tảng: đêm hệ thống sập"
intro: true
summary: "Một đêm thứ Bảy, hai byte thừa, và cuộc họp khiến cả nhóm phải nghĩ lại về ngôn ngữ họ đang dùng."
---

# Phần 1 — Nền tảng: đêm hệ thống sập

Hai giờ mười bảy phút sáng thứ Bảy, điện thoại của Minh rung liên tục. Hệ thống cảnh báo báo đỏ: cổng thanh toán của công ty trả lỗi cho gần một phần ba giao dịch. Minh mở laptop, mắt còn nhắm một nửa, và nhìn thấy dòng log quen thuộc mà không ai muốn thấy:

```text
card_parser: double free or corruption (fasttop)
SIGABRT, worker 7 restarted
```

Thư viện phân tích dữ liệu thẻ — viết bằng C từ tám năm trước bởi một người đã nghỉ việc từ lâu — lại sập. Lần này, một ngân hàng đối tác vừa đổi định dạng một trường dữ liệu, dài hơn hai byte so với trước. Hai byte. Đủ để một vòng lặp ghi tràn bộ đệm, đủ để bộ cấp phát bộ nhớ phát hiện heap bị hỏng và giết cả tiến trình.

Cùng lúc đó, trên một màn hình khác, biểu đồ độ trễ của dịch vụ "trạng thái giao dịch" viết bằng Go vẫn giữ nhịp tăng vọt đều đặn mà cả nhóm đã quen đến mức chẳng ai còn để ý: cứ vài phút một lần, độ trễ phân vị 99 nhảy lên gấp mười.

Sáng thứ Hai, trong buổi họp rút kinh nghiệm, chị Lan — trưởng nhóm hạ tầng, người từng viết C cho thiết bị nhúng mười năm — nói một câu mà Minh nhớ mãi: *"Lỗi này không phải do người viết code kém. Lỗi này là do ngôn ngữ cho phép nó xảy ra."*

Anh Khoa, CTO, hỏi câu mà mọi CTO đều hỏi: "Vậy giải pháp là gì, và nó tốn bao nhiêu?"

Vy, kỹ sư trẻ nhất nhóm, rụt rè giơ tay: "Em đọc thấy Google, Microsoft, Cloudflare đều đang chuyển code quan trọng sang Rust. Và bây giờ AI agent có thể dịch code C sang Rust khá tốt... Mình có thể thử với thư viện thẻ không anh?"

Phần 1 của cuốn sách bắt đầu từ cuộc họp đó. Chúng ta sẽ cùng nhóm của Minh đi từ câu hỏi "Rust là gì, sao ai cũng nhắc tới nó?" — một câu hỏi đòi phải nhìn lại cả lịch sử các ngôn ngữ lập trình — đến khái niệm làm nên sự khác biệt của Rust: **ownership** và **borrowing**. Đó là những chương khó nhất cuốn sách, nhưng cũng là những chương thay đổi cách bạn nghĩ về chương trình — kể cả khi bạn quay lại viết Go, Java hay Python.

---
chapter: 1
title: "Rust là gì và vì sao nên học"
part: 1
code: code/chapter-01
---

# Chương 1. Rust là gì và vì sao nên học

## Mục tiêu
- Hiểu vấn đề Rust sinh ra để giải quyết: **an toàn bộ nhớ mà không cần bộ thu gom rác (GC)**.
- Đặt Rust cạnh C, C++, Go, Java, Python để biết nó mạnh và yếu ở đâu.
- Chạy chương trình Rust đầu tiên và thấy trình biên dịch chặn một lỗi bộ nhớ kinh điển.

## Câu chuyện: 70%
Năm 2019, Microsoft Security Response Center công bố khoảng **70%** các lỗ hổng bảo mật mà họ gán CVE mỗi năm là lỗi an toàn bộ nhớ ([MSRC, 2019](https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/)). Nhóm Chromium đưa ra con số tương tự cho các lỗi bảo mật nghiêm trọng của trình duyệt ([Chromium Memory Safety](https://www.chromium.org/Home/chromium-security/memory-safety/)). Tràn bộ đệm, dùng con trỏ sau khi giải phóng (use-after-free), giải phóng hai lần, đọc bộ nhớ chưa khởi tạo, data race — tất cả đều là lỗi mà C và C++ *cho phép biên dịch*.

Có hai cách truyền thống để tránh chúng:

1. **Dùng GC** (Java, Go, C#, Python, JavaScript): runtime tự quản lý bộ nhớ. An toàn, nhưng trả giá bằng bộ nhớ dư, các lần dừng để thu gom, và khó nhúng vào kernel, firmware, thư viện cho ngôn ngữ khác.
2. **Kỷ luật + công cụ** (C/C++ với code review, sanitizer, fuzzing, chuẩn MISRA): hiệu năng tối đa, nhưng an toàn phụ thuộc vào việc *con người không bao giờ sai*.

Rust chọn con đường thứ ba: **kiểm tra quyền sở hữu bộ nhớ ngay lúc biên dịch**. Không có GC, không có chi phí lúc chạy cho việc kiểm tra này, và phần lớn các lớp lỗi trên trở thành *lỗi biên dịch*.

## Kiến thức

### 1. Lịch sử ngắn
- 2006: Graydon Hoare bắt đầu Rust như dự án cá nhân; Mozilla tài trợ từ 2009.
- 2015: Rust 1.0 — cam kết **ổn định**: code viết cho 1.0 vẫn biên dịch với các bản 1.x sau.
- 2018, 2021, 2024: các **edition** — cách Rust thay đổi cú pháp mà không phá code cũ (mỗi crate chọn edition riêng, các crate khác edition vẫn dùng chung được).
- 2021: Rust Foundation thành lập (thành viên sáng lập gồm AWS, Google, Huawei, Microsoft, Mozilla).
- Rust phát hành bản mới **mỗi 6 tuần**. Sách dùng 1.100.1.

### 2. Rust ở đâu trên bản đồ ngôn ngữ

| | C/C++ | Go | Java/C# | Python | **Rust** |
|---|---|---|---|---|---|
| Quản lý bộ nhớ | Thủ công | GC | GC | GC + đếm tham chiếu | **Ownership, lúc biên dịch** |
| An toàn bộ nhớ | Không đảm bảo | Có | Có | Có | **Có (ngoài `unsafe`)** |
| Data race | Không chặn | Phát hiện lúc chạy (race detector) | Không chặn | GIL che giấu | **Chặn lúc biên dịch** |
| Hiệu năng | Cao nhất | Cao | Cao (sau JIT) | Thấp | **Ngang C/C++** |
| Runtime đi kèm | Gần như không | Có (GC, scheduler) | JVM/CLR | Interpreter | **Gần như không** |
| Chạy trong kernel/firmware | Có | Khó | Khó | Không | **Có (`no_std`)** |
| Tốc độ học | Trung bình/khó | Dễ | Trung bình | Dễ | **Khó lúc đầu** |
| Thời gian biên dịch | Trung bình | Rất nhanh | Nhanh | — | **Chậm** |

Hai dòng cuối là cái giá thật của Rust. Sách sẽ không giấu điều đó.

### 3. Ba trụ cột
1. **Ownership & borrowing** (chương 4–5): mỗi giá trị có đúng một chủ; mượn để đọc thì nhiều người được, mượn để ghi thì chỉ một.
2. **Hệ kiểu giàu biểu đạt** (chương 6–9): `enum` mang dữ liệu, `Option` thay cho null, `Result` thay cho exception, trait thay cho kế thừa.
3. **Zero-cost abstractions**: iterator, closure, generic biên dịch thành mã máy tương đương vòng lặp viết tay (chương 11, 21).

### 4. Chương trình đầu tiên

{{bin:chapter-01/xin_chao}}

{{out:chapter-01/xin_chao}}

- `fn main()` là điểm bắt đầu. `println!` có dấu `!` vì là **macro**, không phải hàm: nó kiểm tra chuỗi định dạng lúc biên dịch — viết `{ten}` mà không có biến `ten` là lỗi biên dịch, không phải lỗi lúc chạy.
- `let` tạo biến **bất biến**. Muốn thay đổi phải nói rõ `let mut`. Mặc định an toàn, ngoại lệ phải viết ra.
- `1..=10` là range bao gồm cả 10; `iter().enumerate()` cho cặp (chỉ số, phần tử).

### 5. Trình biên dịch như người review code

{{bin:chapter-01/an_toan_bo_nho}}

{{out:chapter-01/an_toan_bo_nho}}

Nếu bỏ comment hai dòng `drop(ban_ghi)` và `println!("{dau_tien}")`, `cargo build` báo:

```text
error[E0505]: cannot move out of `ban_ghi` because it is borrowed
  |     let dau_tien = &ban_ghi[0];
  |                    ------- borrow of `ban_ghi` occurs here
  |     drop(ban_ghi);
  |          ^^^^^^^ move out of `ban_ghi` occurs here
  |     println!("{dau_tien}");
  |               ---------- borrow later used here
```

Trong C++, đoạn tương đương (`std::vector<std::string>`, lấy `const std::string&` rồi để vector bị hủy) biên dịch bình thường và tạo ra con trỏ treo — có thể in đúng, in rác, hoặc làm sập chương trình tùy hôm. Rust biến nó thành lỗi có mã số (`E0505`), có chỉ chỗ, có giải thích (`rustc --explain E0505`).

## Góc chuyên sâu: "an toàn" nghĩa chính xác là gì?
Rust đảm bảo: code **không dùng `unsafe`** không thể gây *hành vi không xác định* (undefined behavior — UB): không đọc/ghi ngoài vùng nhớ hợp lệ, không dùng bộ nhớ đã giải phóng, không data race. Rust **không** đảm bảo:
- Không panic (truy cập `v[100]` khi `v` có 3 phần tử sẽ panic — dừng có kiểm soát, không phải UB).
- Không rò rỉ bộ nhớ (`Box::leak`, vòng `Rc` là hợp lệ, xem chương 14).
- Không deadlock, không lỗi logic.

Bên trong thư viện chuẩn có `unsafe` — ví dụ `Vec` phải thao tác con trỏ thô. Ý tưởng của Rust là **gói `unsafe` trong một API an toàn đã được kiểm chứng kỹ**, để 99% code còn lại không cần đụng tới (chương 19).

## Lỗi thường gặp
- Học Rust như học "C++ có thêm luật": cố viết danh sách liên kết đôi bằng con trỏ ngay tuần đầu. Hãy đi theo thứ tự chương; cấu trúc dữ liệu kiểu đó để sau chương 14 và 19.
- Đánh nhau với borrow checker bằng `.clone()` khắp nơi. Clone không sai, nhưng nếu bạn clone để "cho qua", hãy đọc lại chương 4–5.
- Đọc lướt thông báo lỗi. Thông báo lỗi Rust thường đã chứa cách sửa (`help: ...`).

## Bài tập
1. Sửa `xin_chao.rs` để in tổng các số chẵn từ 1 đến 100.
2. Bỏ comment hai dòng trong `an_toan_bo_nho.rs`, đọc lỗi, rồi chạy `rustc --explain E0505`.
3. Viết lại `an_toan_bo_nho.rs` bằng C++ (`std::vector<std::string>`), biên dịch với `-fsanitize=address` và quan sát. So sánh thời điểm phát hiện lỗi.
4. Liệt kê ba phần mềm bạn dùng hằng ngày, đoán xem chúng viết bằng ngôn ngữ gì và nếu viết lại bằng Rust thì được/mất gì.

## Tóm tắt
- Rust giải bài toán an toàn bộ nhớ **lúc biên dịch**, không cần GC, hiệu năng ngang C/C++.
- Giá phải trả: đường cong học tập dốc lúc đầu, thời gian biên dịch dài hơn.
- Trình biên dịch Rust là đồng nghiệp khó tính nhưng có ích: lỗi có mã số, có chỉ chỗ, thường có gợi ý sửa.

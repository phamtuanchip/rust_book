---
chapter: 27
title: "Song song dữ liệu trên CPU với Rayon"
part: 4
code: code/chapter-27
---

# Chương 27. Song song dữ liệu trên CPU với Rayon

## Mục tiêu
- Dùng Rayon: `par_iter`, `into_par_iter`, `join`, `par_sort_unstable`.
- Hiểu work stealing và vì sao Rayon cân bằng tải tốt với công việc không đều.
- Nhận biết giới hạn của song song trên CPU (định luật Amdahl, băng thông bộ nhớ) — động lực để chuyển sang GPU ở Phần 5.

## Câu chuyện
Năm 2017, Firefox Quantum đưa vào **Stylo** — bộ máy tính toán CSS viết bằng Rust, song song hóa việc tính style cho cây DOM trên mọi nhân CPU. Mozilla từng thử song song hóa phần này trong C++ và không thành công vì độ phức tạp của đồng thời an toàn trong codebase lớn. Stylo dùng **Rayon** — cũng do người trong cộng đồng Rust/Mozilla viết — và hệ kiểu Rust để đảm bảo các luồng không đua dữ liệu. Câu chuyện này thường được nhắc như minh chứng đầu tiên cho *fearless concurrency* ở quy mô sản phẩm.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-27/rayon_demo}}

{{out:chapter-27/rayon_demo}}

- **Mandelbrot**: mỗi điểm ảnh độc lập, nhưng chi phí rất không đều (điểm trong tập lặp đủ 500 lần, điểm ngoài thoát sớm). Đổi `.map(diem)` trên range tuần tự thành `into_par_iter().map(diem)` là đủ. Tăng tốc gần bằng số nhân vật lý (máy tác giả 8 luồng logic).
- **`rayon::join(a, b)`**: chạy hai closure *có thể* song song. Nếu có luồng rảnh, nó "trộm" `b`; nếu không, chạy tuần tự — không tạo thread mới. Đây là nền tảng fork-join cho thuật toán chia để trị (quicksort, merge sort, duyệt cây).
- **`par_sort_unstable`**: sắp xếp song song 5 triệu số.

### 2. Work stealing
Rayon có một thread pool cố định (mặc định = số luồng CPU). Mỗi luồng có một hàng đợi hai đầu (deque) công việc riêng: tự lấy việc từ một đầu; khi hết việc thì **trộm** từ đầu kia của luồng khác. Với công việc không đều như Mandelbrot, luồng làm xong phần dễ sẽ trộm bớt phần khó của luồng khác → cân bằng tự động, không cần bạn chia khối thủ công.

### 3. Vì sao an toàn
`par_iter().map(f)` yêu cầu `f: Fn + Send + Sync`. Nếu `f` sửa một biến bắt từ bên ngoài (`FnMut`) → lỗi biên dịch. Muốn tích lũy, dùng `reduce`, `sum`, `collect`, hoặc atomic. Đây là khác biệt cốt lõi với OpenMP trong C/C++: `#pragma omp parallel for` trên vòng lặp có ghi chung biến vẫn biên dịch được và cho kết quả sai ngẫu nhiên.

### 4. Giới hạn của CPU
- **Định luật Amdahl**: nếu 10% chương trình là tuần tự, tăng tốc tối đa là 10 lần dù có bao nhiêu nhân.
- **Băng thông bộ nhớ**: phép tính nhẹ trên dữ liệu lớn (cộng hai mảng) nhanh chóng bị giới hạn bởi tốc độ RAM, không phải số nhân.
- **Số nhân**: CPU máy bàn có vài đến vài chục nhân; mỗi nhân xử lý SIMD 8–16 số thực một lệnh (chương 21).

Khi bài toán là **cùng một phép tính trên hàng triệu phần tử độc lập** — xử lý ảnh, ma trận, mô phỏng hạt, mạng nơ-ron — một thiết bị khác có hàng nghìn làn tính toán và băng thông bộ nhớ cao hơn nhiều lần: GPU. Phần 5 bắt đầu từ đây.

| | CPU (máy tác giả) | GPU tích hợp (máy tác giả) | GPU rời cao cấp |
|---|---|---|---|
| Luồng phần cứng | 8 | hàng trăm làn SIMD | hàng chục nghìn luồng đồng thời |
| Tối ưu cho | Độ trễ, nhánh phức tạp | Thông lượng | Thông lượng |
| Băng thông bộ nhớ | Dùng chung RAM hệ thống | Dùng chung RAM hệ thống | Bộ nhớ GDDR/HBM riêng, cao hơn nhiều |

## Góc chuyên sâu: false sharing
Hai luồng ghi vào hai biến *khác nhau* nhưng nằm trên cùng một cache line 64 byte → các nhân liên tục giành quyền sở hữu cache line → chậm như dùng chung một biến. Ví dụ: `Vec<AtomicU64>` làm bộ đếm cho mỗi luồng. Cách sửa: đệm mỗi phần tử ra 64 hoặc 128 byte (`#[repr(align(128))]`, hoặc `crossbeam_utils::CachePadded`), hoặc để mỗi luồng tích lũy cục bộ rồi gộp cuối (cách Rayon `reduce` làm).

## Lỗi thường gặp
- `par_iter` trên tập nhỏ (vài nghìn phần tử, phép tính nhẹ) → chậm hơn tuần tự do chi phí lập lịch. Đo trước; dùng `with_min_len` để gom khối.
- Gọi Rayon bên trong task async → chặn worker Tokio; dùng `spawn_blocking` hoặc `rayon::spawn` + channel.
- Kỳ vọng tăng tốc tuyến tính khi bài toán bị giới hạn băng thông bộ nhớ.

## Bài tập
1. Viết quicksort song song bằng `rayon::join`, so sánh với `par_sort_unstable`.
2. Lưu ảnh Mandelbrot ra file PPM (định dạng văn bản đơn giản) với màu theo số vòng lặp.
3. Đo `par_iter().map(|x| x + 1).sum()` trên 100 triệu phần tử với 1, 2, 4, 8 luồng (`RAYON_NUM_THREADS`), vẽ biểu đồ và giải thích vì sao không tuyến tính.
4. Tạo false sharing có chủ ý với `Vec<AtomicU64>` và sửa bằng `CachePadded`; đo chênh lệch.

## Tóm tắt
- Rayon biến vòng lặp tuần tự thành song song bằng một dòng, với work stealing tự cân bằng tải.
- Hệ kiểu bảo đảm closure song song không đua dữ liệu — khác OpenMP.
- Song song trên CPU bị giới hạn bởi số nhân, Amdahl và băng thông bộ nhớ — mở đường cho GPU.

---
chapter: 31
title: "Dự án GPU thực tế: Zed, Burn, Candle, driver GPU trong Linux"
part: 5
code: code/chapter-31
---

# Chương 31. Dự án GPU thực tế: Zed, Burn, Candle, driver GPU trong Linux

## Mục tiêu
- Phân tích các dự án Rust dùng GPU trực tiếp để giải bài toán mà cách làm cũ không đáp ứng: giao diện 120 FPS, ML đa backend, suy luận gọn nhẹ, driver GPU an toàn.
- Chạy suy luận mạng nơ-ron (MLP) trên GPU với dữ liệu trung gian **nằm yên trên GPU**.
- Rút ra các nguyên tắc thiết kế chung cho phần mềm GPU bằng Rust.

## Câu chuyện
Năm 2023, nhóm phát triển trình soạn thảo **Zed** (những người từng làm Atom và tạo ra Electron) viết bài "Leveraging Rust and the GPU to render user interfaces at 120 FPS" ([zed.dev/blog/videogame](https://zed.dev/blog/videogame)). Atom chạy trên Electron — HTML/CSS/JS trong trình duyệt — và họ đã chạm trần hiệu năng mà kiến trúc đó cho phép. Với Zed, họ viết framework giao diện riêng **GPUI** bằng Rust, vẽ toàn bộ giao diện như một trò chơi điện tử: mỗi khung hình, giao diện được chuyển thành danh sách các hình cơ bản (hình chữ nhật bo góc, bóng, glyph chữ, đường) và vẽ hàng loạt bằng shader trên GPU (Metal trên macOS; các backend khác cho Linux và Windows).

Bài toán không phải "tính nhanh hơn" mà là **độ trễ hiển thị**: mỗi phím gõ phải thành pixel trong một khung hình (8,3 ms ở 120 Hz). Rust cho phép xây pipeline đó mà không có GC chen ngang khung hình.

## Kiến thức

### 1. Bốn nhóm dự án
| Dự án | Bài toán | GPU dùng thế nào |
|---|---|---|
| **Zed / GPUI** | Giao diện trình soạn thảo mượt ở 120 FPS | Vẽ mọi phần tử giao diện bằng shader, theo lô (instancing) |
| **Burn** ([burn.dev](https://burn.dev)) | Framework deep learning viết bằng Rust, huấn luyện + suy luận | Backend wgpu, CUDA, ROCm, Metal...; kernel viết bằng CubeCL (chương 30) |
| **Candle** ([github.com/huggingface/candle](https://github.com/huggingface/candle)) | Framework ML tối giản của Hugging Face, ưu tiên suy luận | Backend CUDA và Metal; binary nhỏ, triển khai không cần Python |
| **Driver GPU trong nhân Linux** | Driver an toàn bộ nhớ | Asahi (Apple AGX), Nova (NVIDIA), Tyr (Arm Mali) — chương 25 |

Thêm: **wgpu** là nền WebGPU của Firefox; **Bevy** (engine game) dựng trên wgpu; **Vello** (thư viện đồ họa 2D của nhóm Linebender) thực hiện các bước rasterize vector 2D bằng *compute shader* thay vì CPU.

### 2. Vì sao những dự án này chọn Rust
- **Không GC trong vòng lặp khung hình/suy luận**: độ trễ ổn định (Zed, game).
- **Triển khai gọn**: Candle nhắm tới suy luận không cần môi trường Python — một binary Rust, chạy được cả trong WebAssembly cho mô hình nhỏ.
- **Một ngôn ngữ cho host + kernel**: Burn/CubeCL viết kernel bằng Rust, dùng chung kiểu và generic với phía host.
- **An toàn ở chỗ đắt nhất**: driver GPU chạy trong nhân, xử lý dữ liệu từ ứng dụng không tin cậy.

### 3. Ví dụ: suy luận MLP trên GPU

{{code:chapter-31/src/shaders/dense.wgsl}}

{{bin:chapter-31/gpu_mlp}}

{{out:chapter-31/gpu_mlp}}

Cấu trúc giống hệt điều các framework ML làm bên trong khi chạy một mô hình:
- **Nạp trọng số một lần** (`w1`, `b1`, `w2`, `b2`) — như nạp file model vào bộ nhớ GPU.
- **Một kernel dùng lại cho nhiều lớp** (`dense`), cấu hình qua uniform `Dims`.
- **Hai dispatch trong một compute pass**: lớp 2 đọc buffer `hidden` do lớp 1 ghi — **không** chép về CPU giữa hai lớp. wgpu tự chèn rào bộ nhớ giữa hai dispatch vì `hidden` được ghi rồi đọc. Với mạng thật có hàng chục lớp, việc giữ dữ liệu trên GPU là khác biệt giữa nhanh và chậm.
- **Batch 8192 mẫu**: GPU cần đủ việc để lấp hàng nghìn làn tính. Suy luận một mẫu đơn lẻ thường không đáng đưa lên GPU.
- **Kiểm chứng với CPU**: sai lệch ~10⁻⁶ (thứ tự cộng số thực khác nhau giữa CPU và GPU — xem chương 21) nhưng **8192/8192 mẫu cho cùng lớp dự đoán**. Kiểm chứng theo *ý nghĩa nghiệp vụ* (lớp dự đoán) chứ không chỉ theo từng bit là thực hành chuẩn khi so sánh tính toán số thực giữa các thiết bị.
- Trên GPU tích hợp của máy tác giả, GPU nhanh hơn CPU một luồng hơn một bậc độ lớn cho phép suy luận này.

### 4. Kiến trúc chung của phần mềm GPU bằng Rust
```text
┌──────────── Host (Rust, an toàn) ────────────┐
│ ownership của buffer, pipeline, stream        │
│ lập lịch: batch, gộp dispatch, giữ dữ liệu    │──► hàng đợi lệnh ──► GPU
│ kiểm chứng kết quả với bản CPU tham chiếu     │
└───────────────────────────────────────────────┘
Kernel: WGSL / CUDA C++ / Rust (rust-gpu, Rust-CUDA, CubeCL)
```
Nguyên tắc:
1. **Có bản CPU tham chiếu** cho mọi kernel và test so sánh tự động.
2. **Dữ liệu sống trên GPU** càng lâu càng tốt; chép về CPU chỉ ở cuối.
3. **Gộp việc** (batch, nhiều dispatch mỗi submit) để giảm chi phí cố định.
4. **Trừu tượng hóa backend** (wgpu/CubeCL) nếu cần chạy trên nhiều nhà sản xuất GPU.
5. **Đo bằng timestamp query của GPU**, không chỉ đồng hồ CPU.

## Góc chuyên sâu: GPUI vẽ chữ thế nào
Chữ là phần khó nhất của giao diện GPU. Cách GPUI (và nhiều engine) làm: rasterize mỗi glyph một lần trên CPU bằng thư viện font của hệ điều hành, lưu vào một **texture atlas** trên GPU; mỗi khung hình chỉ gửi danh sách (vị trí, glyph id, màu) và một shader vẽ hàng nghìn hình chữ nhật có texture trong **một lần gọi vẽ** (instancing). CPU chỉ làm việc bố cục; GPU làm việc pixel. Đây là cùng tư duy với ví dụ MLP: chuẩn bị dữ liệu gọn trên CPU, giao khối việc lớn cho GPU.

## Lỗi thường gặp
- Đọc kết quả trung gian về CPU "để debug" rồi quên bỏ → chậm hàng chục lần.
- Batch quá nhỏ → GPU rảnh phần lớn thời gian.
- So sánh kết quả GPU và CPU bằng `==` cho số thực → test thất bại ngẫu nhiên; so sánh có sai số hoặc theo kết quả nghiệp vụ.
- Viết framework riêng khi Burn/Candle đã đủ — chỉ tự viết kernel cho phép tính đặc thù mà framework chưa có.

## Bài tập
1. Thêm lớp thứ ba và hàm kích hoạt softmax (tính trên GPU bằng kernel riêng) cho `gpu_mlp`.
2. Đo thời gian khi chép `hidden` về CPU rồi đẩy lại lên GPU giữa hai lớp; so sánh với bản giữ trên GPU.
3. Viết lại ví dụ bằng Burn (backend wgpu) hoặc Candle; so sánh số dòng code và tốc độ.
4. Đọc bài "Leveraging Rust and the GPU to render user interfaces at 120 FPS" và vẽ lại sơ đồ pipeline vẽ của GPUI.

## Tóm tắt
- Zed (giao diện 120 FPS), Burn/Candle (ML), Asahi/Nova/Tyr (driver) dùng GPU trực tiếp từ Rust để giải bài toán mà kiến trúc cũ không đáp ứng.
- Mẫu cốt lõi: nạp một lần, giữ dữ liệu trên GPU, gộp việc, kiểm chứng với CPU.
- Rust làm phía host an toàn và tất định; kernel viết bằng WGSL, CUDA hoặc chính Rust.

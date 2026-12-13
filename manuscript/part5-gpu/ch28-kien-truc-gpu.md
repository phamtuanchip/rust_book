---
chapter: 28
title: "Kiến trúc GPU và mô hình lập trình"
part: 5
code: code/chapter-28
summary: "Hàng nghìn làn tính toán chạy cùng một lệnh. GPU khác CPU ở đâu, và Rust nói chuyện với nó bằng những con đường nào."
---

# Chương 28. Kiến trúc GPU và mô hình lập trình

## Mục tiêu

GPU ban đầu được thiết kế cho một việc duy nhất: tô màu hàng triệu điểm ảnh trên màn hình, sáu mươi lần mỗi giây. Hóa ra kiến trúc được thiết kế cho việc đó lại hoàn hảo cho một loạt bài toán khác — và đặc biệt là học máy. Chương này giải thích GPU hoạt động thế nào, và những con đường để Rust nói chuyện trực tiếp với nó. Đọc xong, bạn sẽ:

- hiểu GPU khác CPU thế nào: tối ưu thông lượng thay vì độ trễ, mô hình SIMT, warp và wavefront, phân cấp bộ nhớ;
- nắm bản đồ các con đường từ Rust tới GPU: wgpu (Vulkan, Metal, DirectX 12, WebGPU), CUDA, và viết kernel bằng chính Rust với rust-gpu và Rust-CUDA;
- liệt kê GPU trên máy của bạn bằng wgpu, và đọc những giới hạn quan trọng cho compute shader.

## Câu chuyện: mục tiêu mười mili giây

Anh Khoa đặt ra mục tiêu cho hệ thống chống gian lận thời gian thực: chấm điểm mỗi lô giao dịch bằng mô hình mạng nơ-ron trong **dưới 10 mili giây**. Chương 27 đã cho thấy CPU tám nhân không đủ: với mô hình lớn hơn, ngay cả bản Rust song song tốt nhất cũng mất hơn một trăm mili giây cho một lô tám nghìn giao dịch.

Trong phòng máy, có hai máy chủ gắn GPU NVIDIA, mua năm ngoái để huấn luyện mô hình. Phần lớn thời gian chúng ngồi không — huấn luyện chỉ chạy vài giờ mỗi tuần. Nhưng chẳng ai trong nhóm backend từng lập trình GPU. Với họ, GPU là thứ mà PyTorch dùng, một hộp đen.

Đó là tình trạng của phần lớn lập trình viên: dùng GPU một cách *gián tiếp*, qua thư viện. Khi thư viện có sẵn đúng thứ bạn cần, đó là lựa chọn tốt. Nhưng khi bạn cần đưa *thuật toán của chính mình* lên GPU — hoặc khi bạn cần gọi GPU thẳng từ một dịch vụ Rust mà không qua Python — bạn phải hiểu GPU hoạt động thế nào, và tự viết chương trình chạy trên nó: một *kernel*, hay trong thuật ngữ đồ họa, một *compute shader*.

Minh bắt đầu bằng một câu hỏi đơn giản: máy tính của tôi có những GPU nào, và chúng làm được gì?

Rust có một vị trí đặc biệt trong thế giới này. Cùng một ngôn ngữ có thể viết phần điều khiển GPU phía CPU (*host*) — quản lý bộ nhớ, hàng đợi lệnh, đồng bộ — một cách an toàn; viết được driver GPU trong nhân hệ điều hành (chương 25); và, với rust-gpu và Rust-CUDA, viết được cả code chạy *trên* GPU.

## Kiến thức

### 1. CPU tối ưu độ trễ, GPU tối ưu thông lượng

Cách dễ nhất để hiểu sự khác biệt là một phép so sánh.

**CPU giống một nhóm nhỏ các giáo sư toán.** Mỗi người cực kỳ giỏi, có thể giải những bài toán phức tạp với nhiều nhánh rẽ, và giải rất nhanh. Mỗi nhân CPU có bộ nhớ đệm lớn, bộ dự đoán nhánh tinh vi, khả năng thực thi lệnh không theo thứ tự để tận dụng mọi chu kỳ. Mục tiêu: hoàn thành *một* chuỗi lệnh nhanh nhất có thể. Đó là tối ưu **độ trễ**.

**GPU giống một sân vận động đầy học sinh tiểu học.** Mỗi em chỉ biết làm phép tính đơn giản, và làm khá chậm. Nhưng có hàng nghìn em, và nếu bạn cần cộng một triệu cặp số, cả sân vận động cùng làm sẽ xong nhanh hơn nhiều so với vài vị giáo sư. GPU có rất nhiều đơn vị tính toán đơn giản, ít bộ đệm cho mỗi đơn vị, gần như không có dự đoán nhánh. Mục tiêu: hoàn thành *rất nhiều* phép tính giống nhau, chấp nhận mỗi phép tính riêng lẻ chậm. Đó là tối ưu **thông lượng**.

{{fig:ch28-cpu-gpu}}

Một điểm khéo léo trong thiết kế GPU: khi một nhóm luồng phải chờ dữ liệu từ bộ nhớ — mất hàng trăm chu kỳ — phần cứng không ngồi chờ, mà chuyển ngay sang chạy một nhóm luồng khác đã sẵn sàng. Có đủ nhiều nhóm luồng, độ trễ bộ nhớ bị "che" hoàn toàn. Đó là lý do GPU cần *rất nhiều* công việc song song để chạy hiệu quả — vài trăm phần tử là không đủ.

{{fig:ch28-che-do-tre}}

### 2. SIMT: một lệnh, nhiều luồng

GPU gom các luồng thành nhóm, và mọi luồng trong một nhóm **chạy cùng một lệnh tại cùng một thời điểm**, mỗi luồng trên dữ liệu riêng của nó. NVIDIA gọi nhóm này là *warp* (32 luồng); AMD gọi là *wavefront* (32 hoặc 64 luồng); Intel gọi là *subgroup* hay độ rộng SIMD (8 đến 32). Mô hình này gọi là **SIMT** — *Single Instruction, Multiple Threads*.

Điều gì xảy ra khi các luồng trong cùng một warp gặp một câu lệnh `if`, và một số luồng đi nhánh `then` còn số khác đi nhánh `else`? Vì phần cứng chỉ chạy được một lệnh tại một thời điểm cho cả nhóm, nó chạy **cả hai nhánh lần lượt**: trước hết chạy nhánh `then` với những luồng đi nhánh `else` bị "tắt", rồi chạy nhánh `else` với những luồng còn lại bị tắt. Hiện tượng này gọi là **divergence** (phân kỳ), và nó có thể làm hiệu năng giảm một nửa hoặc tệ hơn.

Quy tắc thực tế: trong code GPU, tránh những nhánh rẽ phụ thuộc vào dữ liệu khi có thể. Thay `if` bằng phép tính số học (`max`, `select`, nhân với 0 hoặc 1) thường nhanh hơn.

{{fig:ch28-phan-ky}}

Trong WGSL, việc đó thường trông như sau:

```wgsl
// Hai nhánh: cả nhóm có thể phải đi cả hai
if (x > 0.0) { y = x; } else { y = 0.0; }

// Một phép tính, không nhánh nào
y = max(x, 0.0);
```

Đừng lo về mọi câu `if`. Nhánh mà *cả nhóm cùng đi một hướng*, chẳng hạn kiểm tra một cờ trong uniform, gần như không tốn gì. Chỉ nhánh phụ thuộc vào dữ liệu riêng của từng luồng mới gây phân kỳ.

### 3. Phân cấp công việc

Khi bạn chạy một kernel trên GPU, bạn không gọi nó một lần — bạn yêu cầu GPU chạy nó *hàng triệu lần*, mỗi lần cho một phần tử. Những lần chạy này được tổ chức theo ba cấp, và mỗi hệ sinh thái lại đặt tên khác nhau:

| WebGPU / WGSL | CUDA | Ý nghĩa |
|---|---|---|
| invocation | thread | Một lần chạy shader cho một phần tử |
| workgroup | block | Nhóm invocation chia sẻ bộ nhớ nhanh và đồng bộ được với nhau |
| dispatch (lưới workgroup) | grid | Toàn bộ công việc |
| `var<workgroup>` | `__shared__` | Bộ nhớ chia sẻ trong nhóm (trên chip, rất nhanh) |
| `workgroupBarrier()` | `__syncthreads()` | Rào đồng bộ trong nhóm |
| `global_invocation_id` | `blockIdx * blockDim + threadIdx` | Chỉ số toàn cục của luồng |

Bảng này đáng được đánh dấu trang — bạn sẽ quay lại nó nhiều lần khi đọc tài liệu GPU, vì mỗi nguồn dùng một bộ thuật ngữ khác nhau. Sách này dùng thuật ngữ WebGPU (vì ví dụ dùng wgpu), nhưng nhắc thuật ngữ CUDA khi cần.

Cấp quan trọng nhất là **workgroup**: các invocation trong cùng một workgroup chạy trên cùng một đơn vị tính toán của GPU (NVIDIA gọi là SM — *Streaming Multiprocessor*; AMD gọi là CU — *Compute Unit*), chia sẻ được một vùng bộ nhớ nhanh, và có thể chờ nhau tại một rào đồng bộ. Các invocation ở workgroup khác nhau thì không thể chia sẻ hay đồng bộ trực tiếp.

{{fig:ch28-phan-cap}}

### 4. Phân cấp bộ nhớ

| Bộ nhớ | Phạm vi | Tốc độ |
|---|---|---|
| Thanh ghi | một luồng | nhanh nhất |
| Shared / workgroup | một workgroup | rất nhanh, nhỏ (thường 32–228 KB mỗi SM/CU) |
| Global / storage buffer | mọi luồng | chậm (độ trễ hàng trăm chu kỳ) nhưng băng thông cao |
| Bộ nhớ host (RAM) | CPU | phải chép qua PCIe (GPU rời) — thường là nút thắt |

Chênh lệch tốc độ giữa các tầng là hàng chục đến hàng trăm lần. Viết code GPU nhanh, về cơ bản, là nghệ thuật đặt dữ liệu ở đúng tầng. Ba quy tắc vàng:

1. **Giảm số lượt chép dữ liệu giữa CPU và GPU.** Với GPU rời, mọi dữ liệu phải đi qua bus PCIe — nhanh hơn mạng rất nhiều, nhưng chậm hơn bộ nhớ của GPU rất nhiều. Một chương trình chép dữ liệu qua lại sau mỗi bước tính toán có thể chậm hơn cả khi chạy trên CPU. Chương 31 sẽ minh họa cách giữ dữ liệu trên GPU qua nhiều bước.
2. **Đọc bộ nhớ global theo khối liên tục** (*coalesced access*). Khi 32 luồng của một warp đọc 32 phần tử liền nhau, phần cứng gộp thành một lần đọc lớn. Khi chúng đọc 32 phần tử rải rác, đó là 32 lần đọc riêng lẻ. Đây chính là bài học về cache trong chương 21, nhưng ở quy mô GPU.
3. **Dùng lại dữ liệu trong shared memory.** Nếu nhiều luồng cần cùng một dữ liệu, hãy để chúng hợp tác nạp nó vào shared memory một lần, rồi cùng đọc từ đó. Chương 29 minh họa kỹ thuật này với phép nhân ma trận chia khối.

{{fig:ch28-bo-nho}}

### 5. Các con đường từ Rust tới GPU

| Con đường | Chạy trên | Ngôn ngữ kernel | Khi nào dùng |
|---|---|---|---|
| **wgpu** | Vulkan, Metal, DirectX 12, OpenGL, WebGPU (trình duyệt) | WGSL (hoặc SPIR-V) | Mọi GPU (NVIDIA, AMD, Intel, Apple, di động), kể cả trên web |
| **CUDA** qua `cudarc` | GPU NVIDIA | CUDA C++ (biên dịch lúc chạy bằng NVRTC) hoặc PTX | Hiệu năng tối đa trên NVIDIA, dùng cuBLAS/cuDNN |
| **Rust-CUDA**, target `nvptx64-nvidia-cuda` | GPU NVIDIA | **Rust** | Viết kernel bằng Rust |
| **rust-gpu** | Vulkan (SPIR-V) | **Rust** | Viết shader bằng Rust |
| **CubeCL** (của Burn) | CUDA, ROCm, wgpu, Metal | Rust (macro sinh kernel) | Kernel tính toán đa nền tảng |
| Vulkan trực tiếp (`ash`), Metal (`objc2-metal`) | API gốc | GLSL/SPIR-V/MSL | Kiểm soát tối đa, đổi lại rất nhiều code |

Có hai câu hỏi cần trả lời khi chọn con đường: **phía host** — code Rust trên CPU nói chuyện với GPU qua API nào? — và **phía kernel** — code chạy trên GPU được viết bằng ngôn ngữ gì?

{{fig:ch28-duong-di}}

**wgpu** là lựa chọn mặc định của sách này, vì một lý do thực tế: nó chạy trên *mọi* GPU. Cùng một chương trình chạy trên card NVIDIA của máy chủ, GPU Intel tích hợp trong laptop của bạn, chip Apple Silicon, và cả trong trình duyệt qua WebGPU. Kernel viết bằng WGSL — ngôn ngữ shader của WebGPU, cú pháp hơi giống Rust. Chương 29 và 31 dùng wgpu.

**CUDA** là hệ sinh thái mạnh nhất và lâu đời nhất, nhưng chỉ chạy trên GPU NVIDIA. Nó có những thư viện cực kỳ tối ưu — cuBLAS cho đại số tuyến tính, cuDNN cho mạng nơ-ron — mà không nơi nào khác sánh được. Chương 30 trình bày CUDA từ góc độ lý thuyết, cùng yêu cầu phần cứng chi tiết, vì nó đòi hỏi một card NVIDIA mà không phải ai cũng có.

**rust-gpu, Rust-CUDA và CubeCL** cho phép viết chính kernel bằng Rust — một ngôn ngữ, cả hai phía. Đây là những dự án đang phát triển nhanh, và là tương lai mà nhiều người trong cộng đồng hướng tới.

### 6. Liệt kê GPU trên máy

{{bin:chapter-28/gpu_info}}

{{out:chapter-28/gpu_info}}

Máy của tác giả chỉ có một GPU — Intel Iris Xe tích hợp trong chip — nhưng wgpu thấy **bốn adapter**. Ba trong số đó là cùng một GPU, nhìn qua ba API khác nhau: Vulkan, DirectX 12 và OpenGL. Adapter thứ tư là *Microsoft Basic Render Driver* — gọi tắt là WARP — một GPU giả lập bằng phần mềm, chạy trên CPU, mà Windows luôn cung cấp sẵn.

Trên máy chủ CI của GitHub, vốn không có GPU nào, sách cài gói `mesa-vulkan-drivers` để có một adapter phần mềm tương tự tên là *llvmpipe* (lavapipe). Nhờ vậy, mọi ví dụ GPU trong sách đều chạy được ở mọi nơi — chậm hơn trên GPU giả lập, nhưng cho cùng kết quả.

Hãy chú ý những giới hạn được in ra, vì chúng quyết định cách bạn thiết kế kernel: tối đa **1024 invocation mỗi workgroup**, và **32 KiB bộ nhớ workgroup**. GPU của bạn có thể có giới hạn khác. WebGPU chỉ đảm bảo tối thiểu 256 invocation và 16 KiB trên mọi thiết bị — nếu bạn muốn code chạy ở mọi nơi, hãy thiết kế trong giới hạn đó.

## Góc chuyên sâu: vì sao Rust hợp với phía host của GPU

Code điều khiển GPU đầy những vòng đời phức tạp. Một buffer không được giải phóng trong khi GPU vẫn đang đọc nó — và GPU chạy bất đồng bộ, nên "đang đọc" có thể kéo dài sau khi hàm của bạn đã trả về. Một buffer không được ghi khi đang được *map* để CPU đọc. Một bind group — tập hợp tài nguyên truyền cho kernel — phải khớp chính xác với layout mà pipeline mong đợi. Lệnh phải được gửi đi theo đúng thứ tự.

Trong C hay C++ với Vulkan thô, đó là hàng trăm dòng code cho một chương trình đơn giản, và hàng chục cách để gây crash driver hoặc hành vi không xác định. Những lỗi này đặc biệt khó gỡ, vì chúng thường biểu hiện như một màn hình đen, một kết quả rác, hay một máy bị treo — không có thông báo lỗi nào.

wgpu dùng ownership, lifetime và một lớp kiểm tra lúc chạy (*validation*) để biến phần lớn những lỗi đó thành lỗi Rust có thông báo rõ ràng. Bạn không thể giải phóng một buffer khi GPU còn dùng nó — wgpu tự đếm tham chiếu và chờ. Bạn không thể truyền sai loại tài nguyên — validation báo lỗi ngay với tên của tài nguyên sai.

Đó là lý do wgpu được tin dùng rộng rãi: Firefox dùng nó để cài đặt WebGPU; Deno dùng nó để cung cấp WebGPU ngoài trình duyệt; engine game Bevy xây toàn bộ phần đồ họa trên nó.

## Ước lượng trước khi viết: có đáng đưa lên GPU không?

Trước khi viết một dòng shader, Minh tập được thói quen làm một phép chia trên giấy. Câu hỏi là: *thời gian chép dữ liệu so với thời gian tính là bao nhiêu?*

Lấy một GPU rời giả định, nối qua PCIe với tốc độ thực tế khoảng 20 GB mỗi giây, và tính được khoảng 5 nghìn tỷ phép tính mỗi giây (5 TFLOPS) trên thực tế. Hai con số này chỉ để minh họa; hãy thay bằng số đo của máy bạn.

| Bài toán | Dữ liệu phải chép | Chép | Tính | Đáng không? |
|---|---|---|---|---|
| Cộng hai vector 1 triệu số | 12 MB | 0,6 ms | 0,0002 ms | Không. Chép lâu hơn tính ba nghìn lần |
| Nhân ma trận 1024 × 1024 | 12 MB | 0,6 ms | 0,4 ms | Tùy. Hai bên ngang nhau |
| Nhân ma trận 8192 × 8192 | 805 MB | 40 ms | 220 ms | Có. Tính chiếm phần lớn |
| Mạng 100 lớp, dữ liệu nằm sẵn trên GPU | chỉ đầu vào | nhỏ | lớn | Có, và càng nhiều lớp càng đáng |

Hai dòng đầu cùng chép 12 MB, nhưng dòng thứ hai làm nhiều phép tính hơn hai nghìn lần. Tỉ lệ *phép tính trên mỗi byte* đó là con số quan trọng nhất khi quyết định, và bạn tính được nó trước khi viết code.

:::hoi GPU tích hợp có phải chép không?
GPU tích hợp dùng chung RAM với CPU nên không đi qua PCIe. Tuy vậy, wgpu vẫn chép dữ liệu sang vùng nhớ dành cho GPU, rồi chép về qua một buffer staging. Rẻ hơn nhiều so với GPU rời, nhưng không miễn phí. Chương 31 đo được điều này ngay trên laptop của tác giả.
:::

## Lỗi thường gặp

- **Mang bài toán nhỏ lên GPU.** Chi phí khởi tạo, chép dữ liệu và gửi lệnh lớn hơn lợi ích. GPU chỉ thắng khi dữ liệu lớn và phép tính đủ dày.
- **Nhánh rẽ phụ thuộc dữ liệu trong shader.** Divergence làm giảm hiệu năng một nửa hoặc hơn.
- **Chép dữ liệu qua lại giữa CPU và GPU sau mỗi bước.** Nút thắt PCIe. Giữ dữ liệu trên GPU càng lâu càng tốt.
- **Giả định mọi GPU có cùng giới hạn.** Luôn đọc `limits()` của adapter.

## Bài tập

1. Chạy `gpu_info` trên máy của bạn. So sánh giới hạn của GPU thật với adapter phần mềm.
2. Ép wgpu dùng một backend cụ thể bằng biến môi trường `WGPU_BACKEND=vulkan` (hoặc `dx12`, `metal`, `gl`), và quan sát danh sách adapter thay đổi thế nào.
3. Tra thông số GPU của bạn — số SM hoặc CU, tần số, băng thông bộ nhớ — và tính số phép cộng `f32` tối đa mỗi giây theo lý thuyết. So sánh với CPU của bạn.

## Lời giải tham khảo

**Bài 1.** Trên máy tác giả, adapter phần mềm báo giới hạn *giống hệt* GPU thật: 1024 invocation, 32 KiB. Bài học: `limits()` cho biết cái gì *chạy được*, không cho biết chạy *nhanh tới đâu*. Muốn chọn adapter, hãy nhìn `device_type` trước.

**Bài 2.** Với `WGPU_BACKEND=vulkan`, máy tác giả chỉ còn một adapter. Một chi tiết dễ vấp: trong wgpu 31, `Instance::default()` *không* đọc biến môi trường. Vì vậy `gpu_info` tạo instance bằng `new_without_display_handle_from_env()`.

**Bài 3.** Công thức là *số đơn vị × số làn mỗi đơn vị × tần số*. Ví dụ, một GPU tích hợp có 96 đơn vị, mỗi đơn vị 8 làn `f32`, chạy ở 1,3 GHz: 96 × 8 × 1,3 tỷ, khoảng **1 nghìn tỷ** phép cộng mỗi giây. Một CPU tám nhân, mỗi nhân làm được hai phép cộng vector 8 làn mỗi chu kỳ ở 4 GHz: 8 × 2 × 8 × 4 tỷ, khoảng **0,5 nghìn tỷ**.

Chỉ gấp đôi, trên giấy. Con số đó nhắc ta hai điều. Một là so sánh "GPU nhanh gấp một trăm lần" thường là so với *một luồng CPU không dùng SIMD*. Hai là khoảng cách thật sự chỉ mở ra với GPU rời, có nhiều nghìn làn và bộ nhớ riêng băng thông rất cao.

## Tóm tắt

- CPU tối ưu độ trễ cho một chuỗi lệnh; GPU tối ưu thông lượng bằng hàng nghìn làn tính toán chạy cùng một lệnh (SIMT), và che độ trễ bộ nhớ bằng cách chuyển giữa các nhóm luồng.
- Công việc được tổ chức theo ba cấp: invocation, workgroup, dispatch. Workgroup chia sẻ bộ nhớ nhanh và đồng bộ được với nhau.
- Bộ nhớ có bốn tầng — thanh ghi, shared, global, host — chênh nhau hàng trăm lần. Giảm chép dữ liệu và dùng lại dữ liệu trong shared memory là chìa khóa.
- Rust có nhiều con đường tới GPU: wgpu cho mọi nền tảng, CUDA cho NVIDIA, và rust-gpu, Rust-CUDA, CubeCL để viết kernel bằng chính Rust.

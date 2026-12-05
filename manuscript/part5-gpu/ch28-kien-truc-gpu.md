---
chapter: 28
title: "Kiến trúc GPU và mô hình lập trình"
part: 5
code: code/chapter-28
---

# Chương 28. Kiến trúc GPU và mô hình lập trình

## Mục tiêu
- Hiểu GPU khác CPU thế nào: thông lượng thay vì độ trễ, SIMT, warp/wavefront, phân cấp bộ nhớ.
- Nắm các con đường để Rust "nói chuyện" trực tiếp với GPU: wgpu (Vulkan/Metal/DX12/WebGPU), CUDA, rust-gpu/Rust-CUDA.
- Liệt kê GPU trên máy bằng wgpu và đọc các giới hạn quan trọng cho compute shader.

## Câu chuyện
Phần lớn lập trình viên dùng GPU *gián tiếp*: gọi PyTorch, gọi thư viện đồ họa, và GPU là một hộp đen. Khi CPU không còn đủ (chương 27), hai lựa chọn hiện ra: dùng thư viện có sẵn (tiện nhưng giới hạn ở những gì thư viện cung cấp), hoặc **tự viết chương trình chạy trên GPU** — kernel / compute shader — để đưa đúng thuật toán của bạn lên hàng nghìn làn tính toán.

Rust có vị trí đặc biệt ở đây: cùng một ngôn ngữ viết được phần điều khiển GPU phía host (quản lý buffer, hàng đợi lệnh, đồng bộ) một cách an toàn, viết được driver GPU trong nhân (chương 25), và — với rust-gpu/Rust-CUDA — viết được cả code chạy *trên* GPU.

## Kiến thức

### 1. CPU tối ưu độ trễ, GPU tối ưu thông lượng
- **CPU**: ít nhân, mỗi nhân rất mạnh — bộ nhớ đệm lớn, dự đoán nhánh, thực thi không theo thứ tự. Mục tiêu: hoàn thành *một* chuỗi lệnh nhanh nhất có thể.
- **GPU**: rất nhiều đơn vị tính đơn giản, ít bộ đệm mỗi đơn vị, gần như không dự đoán nhánh. Mục tiêu: hoàn thành *rất nhiều* phép tính giống nhau, chấp nhận mỗi phép chậm. Khi một nhóm luồng chờ bộ nhớ, phần cứng chuyển ngay sang nhóm khác (che độ trễ bằng song song).

### 2. SIMT: một lệnh, nhiều luồng
GPU gom luồng thành nhóm chạy **cùng một lệnh cùng lúc**: NVIDIA gọi là *warp* (32 luồng), AMD gọi là *wavefront* (32 hoặc 64), Intel gọi là *subgroup*/SIMD (8–32). Nếu các luồng trong nhóm rẽ nhánh khác nhau (`if` phụ thuộc dữ liệu), phần cứng chạy **cả hai nhánh** lần lượt, tắt bớt luồng không thuộc nhánh → *divergence* làm chậm.

### 3. Phân cấp công việc (thuật ngữ WebGPU/WGSL ↔ CUDA)
| WebGPU / WGSL | CUDA | Ý nghĩa |
|---|---|---|
| invocation | thread | Một lần chạy shader cho một phần tử |
| workgroup | block | Nhóm invocation chia sẻ bộ nhớ nhanh và đồng bộ được với nhau |
| dispatch (lưới workgroup) | grid | Toàn bộ công việc |
| `var<workgroup>` | `__shared__` | Bộ nhớ chia sẻ trong nhóm (on-chip, nhanh) |
| `workgroupBarrier()` | `__syncthreads()` | Rào đồng bộ trong nhóm |
| `global_invocation_id` | `blockIdx * blockDim + threadIdx` | Chỉ số toàn cục của luồng |

### 4. Phân cấp bộ nhớ
| Bộ nhớ | Phạm vi | Tốc độ |
|---|---|---|
| Thanh ghi | một luồng | nhanh nhất |
| Shared / workgroup | một workgroup | rất nhanh, nhỏ (thường 32–228 KB mỗi SM/CU) |
| Global / storage buffer | mọi luồng | chậm (độ trễ hàng trăm chu kỳ) nhưng băng thông cao |
| Bộ nhớ host (RAM) | CPU | phải chép qua PCIe (GPU rời) — thường là nút thắt |

Quy tắc vàng: **giảm lượt chép giữa CPU và GPU**, **đọc bộ nhớ global theo khối liên tục** (coalesced), **dùng lại dữ liệu trong shared memory** (chương 29: nhân ma trận tiled).

### 5. Các con đường từ Rust tới GPU
| Con đường | Chạy trên | Ngôn ngữ kernel | Khi nào dùng |
|---|---|---|---|
| **wgpu** | Vulkan, Metal, DirectX 12, OpenGL, WebGPU (trình duyệt) | WGSL (hoặc SPIR-V) | Mọi GPU (NVIDIA, AMD, Intel, Apple, di động), kể cả web |
| **CUDA** qua `cudarc` | GPU NVIDIA | CUDA C++ (biên dịch lúc chạy bằng NVRTC) hoặc PTX | Hiệu năng tối đa trên NVIDIA, dùng cuBLAS/cuDNN |
| **Rust-CUDA**, target `nvptx64-nvidia-cuda` | GPU NVIDIA | **Rust** | Viết kernel bằng Rust |
| **rust-gpu** | Vulkan (SPIR-V) | **Rust** | Viết shader bằng Rust |
| **CubeCL** (của Burn) | CUDA, ROCm, wgpu, Metal | Rust (macro sinh kernel) | Kernel tính toán đa nền tảng |
| Vulkan trực tiếp (`ash`), Metal (`objc2-metal`) | API gốc | GLSL/SPIR-V/MSL | Kiểm soát tối đa, nhiều code |

### 6. Liệt kê GPU trên máy

{{bin:chapter-28/gpu_info}}

{{out:chapter-28/gpu_info}}

Máy tác giả có một GPU tích hợp Intel Iris Xe nhưng wgpu thấy **4 adapter**: cùng GPU qua ba API (Vulkan, DirectX 12, OpenGL) và một adapter phần mềm của Windows (*Microsoft Basic Render Driver* — WARP, chạy trên CPU). Trên CI Linux không có GPU, sách cài `mesa-vulkan-drivers` để có adapter phần mềm *llvmpipe* (lavapipe) — cùng code chạy được ở mọi nơi.

Giới hạn quan trọng: tối đa 1024 invocation mỗi workgroup, 32 KiB bộ nhớ workgroup — shader phải thiết kế nằm trong giới hạn này (WebGPU bảo đảm tối thiểu 256 invocation và 16 KiB trên mọi thiết bị).

## Góc chuyên sâu: vì sao Rust hợp với phía host của GPU
Code điều khiển GPU đầy vòng đời phức tạp: buffer không được giải phóng khi GPU còn đọc, không được ghi khi đang map để CPU đọc, bind group phải khớp layout của pipeline, lệnh phải submit đúng thứ tự. Trong C/C++ với Vulkan thô, đó là hàng trăm dòng và hàng chục cách gây crash driver hoặc UB. wgpu dùng ownership, lifetime và kiểm tra lúc chạy (validation) để biến phần lớn lỗi đó thành lỗi Rust có thông báo rõ ràng. Firefox dùng wgpu để cài WebGPU; Deno và engine game Bevy cũng xây trên wgpu.

## Lỗi thường gặp
- Mang bài toán nhỏ lên GPU: chi phí khởi tạo, chép dữ liệu, dispatch lớn hơn lợi ích. GPU thắng khi dữ liệu lớn và phép tính đủ dày.
- Nhánh rẽ phụ thuộc dữ liệu trong shader → divergence.
- Chép dữ liệu qua lại CPU ↔ GPU giữa mỗi bước → nút thắt PCIe (chương 31 giữ dữ liệu trên GPU).
- Giả định mọi GPU có cùng giới hạn — luôn đọc `limits()`.

## Bài tập
1. Chạy `gpu_info` trên máy bạn; so sánh giới hạn của GPU thật và adapter phần mềm.
2. Ép wgpu dùng một backend cụ thể bằng biến môi trường `WGPU_BACKEND=vulkan` (hoặc `dx12`, `metal`, `gl`) và quan sát.
3. Tra thông số GPU của bạn (số SM/CU, băng thông bộ nhớ) và tính số phép cộng `f32` tối đa mỗi giây theo lý thuyết.

## Tóm tắt
- GPU tối ưu thông lượng bằng hàng nghìn làn chạy cùng lệnh (SIMT); phân cấp invocation → workgroup → dispatch.
- Bộ nhớ: thanh ghi → shared → global → host; giảm chép và dùng lại dữ liệu là chìa khóa.
- Rust có nhiều con đường tới GPU: wgpu (mọi nền tảng), CUDA (NVIDIA), và viết kernel bằng chính Rust.

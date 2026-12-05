---
chapter: 30
title: "CUDA từ Rust và viết kernel bằng chính Rust"
part: 5
code: code/chapter-30
---

# Chương 30. CUDA từ Rust và viết kernel bằng chính Rust

## Mục tiêu
- Gọi CUDA Driver API từ Rust bằng `cudarc`: biên dịch kernel lúc chạy (NVRTC), cấp phát, chép, launch.
- Hiểu target `nvptx64-nvidia-cuda` của rustc và mức tối thiểu `sm_70` từ **Rust 1.97**.
- Biết các dự án viết kernel GPU bằng Rust: Rust-CUDA, rust-gpu, CubeCL; và thử nghiệm `std::offload`/`autodiff` trên nightly.

## Câu chuyện
Hệ sinh thái AI hiện đại xoay quanh GPU NVIDIA và CUDA: cuBLAS cho đại số tuyến tính, cuDNN cho mạng nơ-ron, NCCL cho truyền thông nhiều GPU. Muốn hiệu năng tối đa trên phần cứng này, bạn cần nói chuyện với CUDA. Rust làm được theo hai hướng: **điều khiển** CUDA từ phía host (giống như C++ gọi CUDA runtime), và **viết kernel** — code chạy trên GPU — bằng chính Rust.

## Kiến thức

### 1. `cudarc`: CUDA Driver API an toàn
`cudarc` bọc CUDA Driver API, NVRTC, cuBLAS, cuDNN, cuRAND, NCCL... theo ba tầng: `sys` (FFI thô, sinh bởi bindgen), `result` (trả `Result`), `safe` (API an toàn — nên dùng). Với feature `dynamic-loading`, thư viện CUDA được nạp lúc chạy: **biên dịch được trên máy không có CUDA**, chỉ cần driver NVIDIA khi chạy.

{{code:chapter-30/Cargo.toml}}

{{bin:chapter-30/cuda_saxpy}}

{{out:chapter-30/cuda_saxpy}}

Máy tác giả dùng GPU Intel nên chương trình phát hiện không có driver CUDA và thoát êm — đúng thiết kế. CI của sách **biên dịch** ví dụ này trên mỗi lần push; phần chạy thật trên GPU NVIDIA được để làm bài tập (bản sách này chưa ghi output trên GPU NVIDIA — bạn chạy và so sánh với dòng in dự kiến `y[0..4] = [1.0, 3.0, 5.0, 7.0], so phan tu sai: 0`).

Đọc từng bước:
- `CudaContext::new(0)` mở GPU số 0; `default_stream()` lấy stream — hàng đợi lệnh tuần tự trên GPU (tương đương `Queue` của wgpu).
- `compile_ptx(KERNEL)` gọi **NVRTC** biên dịch CUDA C++ thành **PTX** — "assembly ảo" của NVIDIA; driver dịch tiếp PTX sang mã máy SASS cho đúng đời GPU.
- `clone_htod` chép host → device, trả `CudaSlice<f32>` — **sở hữu** vùng nhớ GPU, drop thì `cuMemFree`. RAII như chương 4, nhưng cho bộ nhớ GPU.
- `launch_builder(...).arg(...)`: truyền tham số; `launch` là `unsafe` vì Rust không kiểm tra được chữ ký kernel CUDA C++ khớp với tham số — đúng tinh thần chương 19: phần không kiểm chứng được phải được đánh dấu.
- `LaunchConfig::for_num_elems(n)` chọn số block × số thread mỗi block để phủ `n` phần tử.
- `clone_dtoh` chép về và đồng bộ stream.

### 2. Target `nvptx64-nvidia-cuda`: biên dịch Rust thành PTX
rustc (qua LLVM) có backend PTX. Một kernel `no_std` viết bằng Rust có thể biên dịch thành `.ptx` rồi nạp bằng `cudarc` như trên. Từ **Rust 1.97**, target này nâng mức tối thiểu lên **PTX ISA 7.0** (cần driver CUDA 11 trở lên) và kiến trúc **`sm_70`** (Volta) — GPU có compute capability dưới 7.0 không còn được hỗ trợ; giá trị `-C target-cpu` dưới `sm_70` phải sửa hoặc bỏ ([Rust blog, 5/2026](https://blog.rust-lang.org/2026/05/01/nvptx-baseline-update/)). Việc dùng trực tiếp target này còn thô (nhiều tính năng là `unsafe`, cần nightly cho một số intrinsic), nên phần lớn người dùng đi qua các dự án dưới đây.

### 3. Viết kernel bằng Rust
- **Rust-CUDA** ([github.com/Rust-GPU/Rust-CUDA](https://github.com/Rust-GPU/Rust-CUDA)): backend rustc riêng (`rustc_codegen_nvvm`) sinh PTX qua NVVM của NVIDIA, kèm crate `cuda_std` (intrinsic: chỉ số luồng, shared memory, warp). Dự án được khởi động lại năm 2025 dưới tổ chức Rust-GPU. Kernel trông như sau (minh họa):
  ```rust
  use cuda_std::prelude::*;

  #[kernel]
  pub unsafe fn saxpy(a: f32, x: &[f32], y: *mut f32) {
      let i = thread::index_1d() as usize;
      if i < x.len() {
          let yi = unsafe { &mut *y.add(i) };
          *yi = a * x[i] + *yi;
      }
  }
  ```
- **rust-gpu** ([github.com/Rust-GPU/rust-gpu](https://github.com/Rust-GPU/rust-gpu)): backend `rustc_codegen_spirv` biên dịch Rust thành **SPIR-V** cho Vulkan — viết shader đồ họa và compute bằng Rust, dùng chung struct/hàm giữa CPU và GPU. Nạp được vào wgpu (`ShaderSource::SpirV`).
- **CubeCL** (của dự án Burn): viết kernel bằng tập con Rust qua macro `#[cube]`, sinh mã cho CUDA, ROCm (AMD), wgpu/Vulkan, Metal từ cùng một nguồn. Đây là cách Burn có nhiều backend GPU (chương 31).
- **`std::offload` và `std::autodiff`** (nightly, thử nghiệm): các mục tiêu dự án của Rust (project goals) thử nghiệm đưa offload GPU dựa trên LLVM và tự động đạo hàm (Enzyme) vào trình biên dịch. Chưa ổn định; theo dõi qua blog Rust và trang project goals.

### 4. Chọn con đường nào
| Nhu cầu | Gợi ý |
|---|---|
| Chạy trên mọi GPU, cả web | wgpu + WGSL (chương 29), hoặc rust-gpu |
| Hiệu năng tối đa NVIDIA, dùng cuBLAS/cuDNN | `cudarc` + kernel CUDA C++ hoặc PTX |
| Một nguồn kernel cho nhiều nhà sản xuất | CubeCL |
| Toàn bộ codebase Rust kể cả kernel, chỉ NVIDIA | Rust-CUDA |
| Chỉ cần ML ở mức mô hình | Burn hoặc Candle (chương 31) |

## Góc chuyên sâu: an toàn bộ nhớ dừng ở đâu
Rust bảo vệ phía host: buffer GPU không bị giải phóng khi còn dùng (lifetime/ownership), không chép sai kích thước (kiểu `CudaSlice<T>`), không đua khi nhiều thread CPU cùng ghi lệnh. Nhưng **bên trong kernel**, hàng nghìn luồng ghi vào cùng một buffer qua con trỏ — mô hình mượn của Rust không diễn đạt trực tiếp được "luồng i chỉ ghi phần tử i". Vì vậy kernel Rust-CUDA nhận `*mut f32` và cần `unsafe`. Nghiên cứu về kernel GPU an toàn (ví dụ "mỗi luồng nhận `&mut` tới phần tử riêng") là một hướng đang phát triển trong cộng đồng Rust-GPU.

## Lỗi thường gặp
- Biên dịch PTX cho kiến trúc mới hơn GPU thật (`sm_90` cho GPU `sm_75`) → lỗi nạp module.
- Dùng `cudarc` với feature CUDA version không khớp driver — chọn `cuda-version-from-build-system` khi có `nvcc`, hoặc chỉ định đúng phiên bản.
- Launch kernel với tham số sai kiểu (truyền `usize` cho `unsigned int`) — không có kiểm tra, kết quả sai hoặc crash: lý do `launch` là `unsafe`.
- Quên đồng bộ stream trước khi đọc kết quả bằng API cấp thấp.

## Bài tập
1. Trên máy có GPU NVIDIA: chạy `cuda_saxpy`, ghi lại output và so sánh tốc độ với bản wgpu tương đương.
2. Viết kernel CUDA nhân ma trận tiled (`__shared__`, `__syncthreads()`) và chạy qua `cudarc`.
3. Dùng `cudarc::cublas` gọi `sgemm` cho ma trận 1024×1024 và so sánh với kernel tự viết.
4. Cài rust-gpu theo hướng dẫn dự án, viết lại `vector_add.wgsl` bằng Rust và nạp SPIR-V vào thư viện chương 29.

## Tóm tắt
- `cudarc` điều khiển CUDA từ Rust an toàn: bộ nhớ GPU có chủ sở hữu, NVRTC biên dịch kernel lúc chạy, `launch` đánh dấu `unsafe`.
- rustc có target PTX (từ 1.97 tối thiểu `sm_70`); Rust-CUDA, rust-gpu, CubeCL cho phép viết kernel bằng Rust.
- Rust bảo vệ phía host; bên trong kernel vẫn cần kỷ luật `unsafe`.

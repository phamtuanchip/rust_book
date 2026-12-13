---
chapter: 30
title: "CUDA và Rust: lý thuyết, hệ sinh thái và yêu cầu phần cứng"
part: 5
summary: "Gần hai mươi năm phần mềm làm nên vị thế của CUDA. Ba cách Rust bước vào hệ sinh thái đó, và chính xác cần phần cứng gì."
---

# Chương 30. CUDA và Rust: lý thuyết, hệ sinh thái và yêu cầu phần cứng

> *Chương này là chương lý thuyết.* Các đoạn code là **minh họa** để bạn hiểu cách mọi thứ khớp với nhau; chúng không nằm trong bộ ví dụ được biên dịch và chạy tự động của sách, vì chạy CUDA đòi hỏi phần cứng NVIDIA mà không phải độc giả nào cũng có. Mục "Yêu cầu phần cứng và phần mềm" ở cuối chương cho bạn biết chính xác cần gì nếu muốn tự thử.

## Mục tiêu

Đọc xong chương này, bạn sẽ:

- hiểu CUDA là gì, vì sao nó thống trị điện toán GPU suốt gần hai mươi năm, và vì sao điều đó vừa là sức mạnh vừa là cái bẫy;
- hình dung được đường đi của một chương trình CUDA: từ mã nguồn kernel, qua PTX, đến mã máy của từng thế hệ GPU;
- biết ba cách Rust làm việc với CUDA — điều khiển từ phía host bằng `cudarc`, biên dịch Rust thành PTX, và viết kernel bằng Rust với Rust-CUDA — cùng điểm mạnh, điểm yếu của mỗi cách;
- biết chính xác cần phần cứng và phần mềm gì để chạy CUDA từ Rust, để không mất một buổi chiều vì cài sai phiên bản driver.

## Câu chuyện: hai máy chủ ngồi không

Hai máy chủ GPU trong phòng máy công ty của Minh — những chiếc máy chương 28 đã nhắc — được mua từ hai năm trước, mỗi máy bốn card NVIDIA, phục vụ nhóm khoa học dữ liệu huấn luyện mô hình. Huấn luyện chỉ chạy vài đêm mỗi tuần. Phần lớn thời gian, tám card GPU đắt tiền ấy chỉ tỏa nhiệt.

Ở chương 29, Minh đã viết được chương trình nhân ma trận chạy trên GPU tích hợp của chiếc laptop, bằng wgpu. Câu hỏi tự nhiên tiếp theo: *chương trình đó có chạy trên máy chủ NVIDIA không?* Câu trả lời là có — wgpu dùng Vulkan, và driver NVIDIA hỗ trợ Vulkan đầy đủ. Nhưng khi Minh khoe kết quả với anh Tùng bên nhóm dữ liệu, anh Tùng nhún vai:

— Trên card NVIDIA, bọn anh chẳng ai tự viết nhân ma trận. Bọn anh gọi cuBLAS. Nó được chính NVIDIA tối ưu cho từng thế hệ chip, dùng cả Tensor Core — thứ mà Vulkan compute shader bình thường khó chạm tới. Tự viết thì may ra được một nửa tốc độ của nó.

Đó là lúc Minh hiểu: trên phần cứng NVIDIA, "gọi GPU trực tiếp" không chỉ có nghĩa là tự viết kernel. Nó còn có nghĩa là **nói chuyện được với cả một hệ sinh thái** — CUDA, cuBLAS, cuDNN, NCCL — mà NVIDIA đã xây dựng từ năm 2007. Và câu hỏi trở thành: Rust nói chuyện với hệ sinh thái đó như thế nào?

## Kiến thức

### 1. CUDA: một nước đi chiến lược từ năm 2007

Trước năm 2006, muốn dùng GPU để tính toán, người ta phải "giả vờ" vẽ hình: mã hóa dữ liệu thành texture, viết phép tính dưới dạng pixel shader, rồi đọc kết quả từ ảnh được vẽ ra. Kỹ thuật này có tên GPGPU (*General-Purpose computing on GPUs*), và chỉ một nhóm nhỏ nhà nghiên cứu đủ kiên nhẫn để dùng nó.

NVIDIA công bố CUDA (*Compute Unified Device Architecture*) cuối năm 2006 và phát hành công khai năm 2007, cùng dòng chip G80. Ý tưởng rất đơn giản nhưng mang tính cách mạng: cho phép lập trình viên viết code chạy trên GPU bằng một phương ngữ của C, với từ khóa `__global__` để đánh dấu hàm chạy trên GPU, và cú pháp `<<<grid, block>>>` để khởi chạy hàng nghìn luồng.

```c
// CUDA C++ — minh họa
__global__ void saxpy(float a, const float* x, float* y, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) y[i] = a * x[i] + y[i];
}

// phía host
saxpy<<<(n + 255) / 256, 256>>>(2.0f, d_x, d_y, n);
```

Trong mười năm tiếp theo, NVIDIA đầu tư không ngừng vào phần mềm quanh CUDA: thư viện đại số tuyến tính cuBLAS, thư viện mạng nơ-ron cuDNN, thư viện truyền thông nhiều GPU NCCL, công cụ đo hiệu năng Nsight, và hàng trăm khóa học đại học. Khi cuộc cách mạng học sâu bùng nổ năm 2012 — mạng AlexNet được huấn luyện trên hai card NVIDIA GTX 580 — CUDA đã có sẵn ở đó. TensorFlow, PyTorch và gần như mọi framework AI sau này đều được xây trên CUDA trước tiên.

Đó là lý do người ta hay nói *"hào nước của NVIDIA là phần mềm, không phải phần cứng"*. Và đó cũng là cái bẫy: code CUDA chỉ chạy trên GPU NVIDIA. AMD có ROCm/HIP, Intel có oneAPI/SYCL, Apple có Metal — mỗi bên một thế giới.

### 2. Mô hình lập trình CUDA trong năm phút

Bạn đã gặp các khái niệm này ở chương 28 dưới tên gọi của WebGPU. Đây là bảng đối chiếu, kèm vài thứ CUDA có mà WGSL thông thường không có:

| Khái niệm CUDA | Tương đương WGSL | Ghi chú |
|---|---|---|
| thread | invocation | Một lần chạy kernel |
| block (tối đa 1024 thread) | workgroup | Chia sẻ `__shared__` memory, đồng bộ bằng `__syncthreads()` |
| grid | dispatch | Toàn bộ block của một lần khởi chạy |
| warp (32 thread) | subgroup | Chạy cùng lệnh; CUDA cho thao tác trực tiếp trên warp (`__shfl_sync`) |
| stream | queue | Hàng đợi lệnh; nhiều stream chạy chồng lên nhau được |
| `cudaMalloc` / `cudaMemcpy` | `create_buffer` / `write_buffer` | Cấp phát và chép bộ nhớ |
| unified memory | (không có) | Một con trỏ dùng chung CPU–GPU, driver tự chép |
| Tensor Core (`wmma`, `mma`) | (hạn chế) | Đơn vị nhân ma trận chuyên dụng, nhanh gấp nhiều lần lõi thường |

Hai dòng cuối giải thích vì sao trên phần cứng NVIDIA, CUDA vẫn thắng các API đa nền tảng ở những bài toán nặng nhất: nó mở ra những tính năng phần cứng mà API chung phải "chờ" chuẩn hóa.

### 3. Từ mã nguồn đến mã máy: PTX và SASS

Một điều thú vị về CUDA là nó có **hai tầng** mã máy:

{{fig:ch30-ptx}}

- **PTX** (*Parallel Thread Execution*) là một "assembly ảo", giống như bytecode của Java. Nó ổn định qua các thế hệ GPU: PTX viết cho Volta vẫn chạy được trên Blackwell, vì driver sẽ dịch nó tại chỗ.
- **SASS** là mã máy thật, khác nhau giữa từng thế hệ chip.
- Mỗi GPU có một **compute capability** — một số dạng `X.Y` cho biết thế hệ và tính năng: 7.0 là Volta (V100), 7.5 là Turing (RTX 20xx, T4), 8.0/8.6 là Ampere (A100, RTX 30xx), 8.9 là Ada (RTX 40xx, L4), 9.0 là Hopper (H100), 10.x và 12.x là Blackwell. Khi biên dịch, bạn chọn mục tiêu bằng ký hiệu `sm_XY` (ví dụ `sm_86`).

Chính tầng PTX là cánh cửa để Rust bước vào: bất kỳ trình biên dịch nào sinh được PTX đều có thể tạo code chạy trên GPU NVIDIA. Và rustc, qua LLVM, sinh được PTX.

### 4. Con đường thứ nhất: điều khiển CUDA từ Rust bằng `cudarc`

Cách thực tế nhất hiện nay là giữ kernel bằng CUDA C++ (hoặc dùng thư viện có sẵn như cuBLAS), còn **toàn bộ phần điều khiển** — cấp phát bộ nhớ, chép dữ liệu, khởi chạy kernel, quản lý stream — viết bằng Rust. Crate phổ biến nhất cho việc này là [`cudarc`](https://github.com/coreylowman/cudarc), được dùng bên trong framework Candle của Hugging Face.

`cudarc` bọc CUDA theo ba tầng:

- **`sys`**: khai báo FFI thô, sinh tự động bằng `bindgen` từ header của CUDA. Mọi thứ đều `unsafe`, giống hệt gọi C.
- **`result`**: vẫn là các hàm của CUDA nhưng trả về `Result` thay vì mã lỗi số nguyên.
- **`safe`**: API an toàn, theo phong cách Rust: bộ nhớ GPU có chủ sở hữu, tự giải phóng khi ra khỏi phạm vi.

{{fig:ch30-cudarc}}

Một chương trình SAXPY (`y = a·x + y`) với `cudarc` trông như sau:

```rust
// Minh họa — cần GPU NVIDIA, driver và NVRTC (xem cuối chương)
use cudarc::driver::{CudaContext, LaunchConfig, PushKernelArg};
use cudarc::nvrtc::compile_ptx;

const KERNEL: &str = r#"
extern "C" __global__ void saxpy(float a, const float* x, float* y, unsigned int n) {
    unsigned int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) y[i] = a * x[i] + y[i];
}"#;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let ctx = CudaContext::new(0)?;          // mở GPU số 0
    let stream = ctx.default_stream();       // hàng đợi lệnh

    let ptx = compile_ptx(KERNEL)?;           // NVRTC: CUDA C++ -> PTX lúc chạy
    let module = ctx.load_module(ptx)?;
    let saxpy = module.load_function("saxpy")?;

    let n = 1_000_000u32;
    let x: Vec<f32> = (0..n).map(|i| i as f32).collect();
    let y = vec![1.0f32; n as usize];

    let x_gpu = stream.clone_htod(&x)?;       // CudaSlice<f32>: sở hữu bộ nhớ GPU
    let mut y_gpu = stream.clone_htod(&y)?;

    let mut launch = stream.launch_builder(&saxpy);
    launch.arg(&2.0f32).arg(&x_gpu).arg(&mut y_gpu).arg(&n);
    // unsafe: Rust không kiểm tra được chữ ký kernel C++ có khớp tham số không
    unsafe { launch.launch(LaunchConfig::for_num_elems(n))? };

    let ket_qua = stream.clone_dtoh(&y_gpu)?; // chép về và đồng bộ
    println!("{:?}", &ket_qua[..4]);          // [1.0, 3.0, 5.0, 7.0]
    Ok(())
}                                              // x_gpu, y_gpu tự cuMemFree ở đây
```

Hãy dừng lại ở ba chi tiết, vì chúng là toàn bộ lý do để dùng Rust ở phía host:

**Bộ nhớ GPU có chủ sở hữu.** `CudaSlice<f32>` giống `Vec<f32>` nhưng nằm trên GPU. Khi nó ra khỏi phạm vi, `Drop` gọi `cuMemFree`. Trong C++, rò rỉ bộ nhớ GPU là lỗi kinh điển của các dịch vụ chạy lâu — và bộ nhớ GPU thường chỉ vài chục gigabyte, đầy rất nhanh. Với Rust, ownership của chương 4 áp dụng y nguyên cho bộ nhớ GPU.

**Kiểu dữ liệu đi theo bộ nhớ.** Bạn không thể vô tình truyền `CudaSlice<f32>` vào chỗ cần `CudaSlice<f64>`, hay chép một mảng 1000 phần tử vào vùng nhớ chỉ có 500. Những lỗi mà trong C chỉ là một `cudaMemcpy` với tham số kích thước sai, ở đây bị bắt lúc biên dịch hoặc trả về `Err`.

**`unsafe` đặt đúng chỗ.** Lệnh `launch` là `unsafe`, vì kernel được viết bằng C++ và Rust không thể kiểm chứng chữ ký của nó khớp với tham số bạn truyền. Truyền `u64` cho `unsigned int` sẽ cho kết quả sai hoặc làm sập — và đúng tinh thần chương 19, chỗ duy nhất có thể gây lỗi đó được đánh dấu rõ ràng để reviewer tập trung vào.

`cudarc` còn bọc cuBLAS (nhân ma trận), cuDNN (tích chập, attention), cuRAND (sinh số ngẫu nhiên) và NCCL (truyền dữ liệu giữa nhiều GPU) — đủ để xây một framework học máy, như Candle đã làm.

### 5. Con đường thứ hai: rustc biên dịch thẳng ra PTX

rustc có sẵn target `nvptx64-nvidia-cuda`. Một crate `no_std` có thể được biên dịch thành file `.ptx`, rồi nạp bằng `cudarc` như kernel C++ ở trên. Kernel trông như sau (cần nightly cho một số tính năng):

```rust
// Minh họa — crate no_std, biên dịch với --target nvptx64-nvidia-cuda
#![no_std]
#![feature(abi_ptx, stdarch_nvptx)]
use core::arch::nvptx::*;

#[unsafe(no_mangle)]
pub unsafe extern "ptx-kernel" fn saxpy(a: f32, x: *const f32, y: *mut f32, n: u32) {
    let i = unsafe { _block_idx_x() * _block_dim_x() + _thread_idx_x() } as u32;
    if i < n {
        unsafe { *y.add(i as usize) = a * *x.add(i as usize) + *y.add(i as usize) };
    }
}

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }
```

Một mốc quan trọng: từ **Rust 1.97** (phát hành ngày 9/7/2026, được báo trước từ tháng 5), target này nâng mức tối thiểu lên **PTX ISA 7.0** và kiến trúc **`sm_70`** (Volta). Nói cách khác, GPU có compute capability dưới 7.0 — dòng Pascal như GTX 1080, Tesla P100 — không còn được hỗ trợ khi biên dịch Rust ra PTX ([Rust blog, 5/2026](https://blog.rust-lang.org/2026/05/01/nvptx-baseline-update/)). Lý do được nêu trong thông báo: khi phải hỗ trợ cả những thế hệ cũ, có những chương trình Rust hợp lệ làm trình biên dịch crash hoặc sinh mã sai; nâng mức tối thiểu giúp hỗ trợ phần cứng còn lại đầy đủ hơn.

Con đường này cho bạn kernel bằng Rust mà không cần công cụ ngoài, nhưng còn thô: con trỏ thô khắp nơi, intrinsic cần nightly, không có thư viện chuẩn. Đó là chỗ các dự án cộng đồng bước vào.

### 6. Con đường thứ ba: Rust-CUDA, rust-gpu và CubeCL

**Rust-CUDA** ([github.com/Rust-GPU/Rust-CUDA](https://github.com/Rust-GPU/Rust-CUDA)) là một backend sinh mã riêng cho rustc (`rustc_codegen_nvvm`), dùng chính NVVM — trình biên dịch của NVIDIA — thay vì LLVM của Rust. Kèm theo là crate `cuda_std` cung cấp chỉ số luồng, shared memory, thao tác warp theo phong cách Rust:

```rust
// Minh họa — Rust-CUDA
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

Dự án từng ngừng phát triển vài năm và được khởi động lại năm 2025 dưới tổ chức Rust-GPU — chung nhà với **rust-gpu**, dự án biên dịch Rust thành SPIR-V cho Vulkan. Hai dự án chia sẻ tầm nhìn: *viết code GPU bằng Rust, dùng chung struct và hàm giữa CPU và GPU*.

Hãy để ý tham số `y: *mut f32`. Nó là con trỏ thô, không phải `&mut [f32]`, và đó không phải sự lười biếng: hàng nghìn luồng cùng ghi vào một mảng, mỗi luồng một phần tử, nhưng hệ thống kiểu của Rust chưa có cách tự nhiên để nói "luồng *i* chỉ được chạm vào phần tử *i*". Thiết kế một mô hình mượn an toàn cho kernel GPU là một bài toán nghiên cứu còn mở, và là một trong những hướng thú vị nhất của cộng đồng Rust-GPU.

**CubeCL**, do nhóm làm framework Burn phát triển, đi một hướng khác: bạn viết kernel bằng một tập con của Rust, đánh dấu bằng macro `#[cube]`, và CubeCL sinh mã cho **nhiều** backend — CUDA, ROCm của AMD, wgpu/Vulkan, Metal — từ cùng một nguồn. Đây là lời giải của Rust cho cái bẫy "CUDA chỉ chạy trên NVIDIA": viết một lần, chạy nhiều nơi, nhưng vẫn khai thác được tính năng riêng của từng nền tảng khi cần.

Ngoài ra, nhóm phát triển Rust đang thử nghiệm `std::offload` (đưa một phần chương trình lên GPU qua LLVM) và `std::autodiff` (tự động đạo hàm bằng Enzyme) trên nightly, như các mục tiêu dự án (*project goals*). Chúng chưa ổn định và có thể thay đổi nhiều, nhưng cho thấy hướng đi: GPU đang trở thành công dân hạng nhất trong chính trình biên dịch Rust.

### 7. Chọn con đường nào

| Tình huống | Gợi ý |
|---|---|
| Phần mềm phải chạy trên mọi GPU, kể cả laptop và trình duyệt | wgpu + WGSL (chương 29), hoặc rust-gpu |
| Máy chủ NVIDIA, cần cuBLAS/cuDNN/Tensor Core | `cudarc` + kernel CUDA C++ hoặc thư viện có sẵn |
| Một nguồn kernel cho NVIDIA, AMD, Apple | CubeCL |
| Muốn cả codebase là Rust, chỉ nhắm NVIDIA | Rust-CUDA (chấp nhận độ chín của dự án cộng đồng) |
| Chỉ cần chạy mô hình học máy | Burn hoặc Candle (chương 31) — đừng tự viết kernel |

{{fig:ch30-chon}}

Nhóm của Minh chọn hàng thứ hai cho máy chủ và hàng đầu tiên cho bản demo trên laptop: dịch vụ chấm điểm gian lận bằng Rust gọi cuBLAS qua `cudarc` trên máy chủ, còn mọi kỹ sư vẫn phát triển và kiểm thử được trên laptop nhờ backend wgpu. Chương 31 kể tiếp phần đó.

### 8. Đi qua một đêm gỡ lỗi: kernel chạy, kết quả toàn số không

Phần này là tình huống minh họa, ghép từ những lỗi hay gặp, để bạn thấy các mảnh ghép ở trên va vào nhau thế nào.

Minh viết kernel SAXPY đầu tiên trên máy chủ. Chương trình chạy, không báo lỗi, nhưng kết quả sai từ phần tử thứ một nghìn trở đi. Anh đi theo đúng thứ tự mà anh Tùng chỉ:

1. **Nạp được module không?** Được. Nếu không, hãy nghi ngờ PTX biên dịch cho thế hệ mới hơn card.
2. **Đủ luồng chưa?** Số luồng thật là *số block × số thread mỗi block*. Chia lấy phần nguyên xuống thay vì làm tròn lên thì phần tử ở cuối không ai lo.
3. **Tham số có khớp không?** Đây là thủ phạm. Anh truyền `&n` với `n: usize`, 8 byte, vào chỗ kernel chờ `unsigned int`, 4 byte. Trình biên dịch Rust không thấy chữ ký bên C++, nên không thể cảnh báo.
4. **Đã đồng bộ chưa?** Lệnh chạy bất đồng bộ. Đọc kết quả trước khi stream xong sẽ thấy dữ liệu cũ.

Sau đêm đó, nhóm thêm một quy tắc: mỗi kernel chỉ được gọi từ *đúng một* hàm Rust, và chữ ký của hàm đó ghi kiểu tường minh.

```rust
// Minh họa: gói `unsafe` vào một hàm có chữ ký rõ ràng
fn saxpy(stream: &Arc<CudaStream>, k: &CudaFunction, a: f32, x: &CudaSlice<f32>, y: &mut CudaSlice<f32>)
    -> Result<(), DriverError>
{
    assert_eq!(x.len(), y.len());
    let n = u32::try_from(x.len()).expect("mảng quá dài cho unsigned int");
    let mut l = stream.launch_builder(k);
    l.arg(&a).arg(x).arg(y).arg(&n);
    // SAFETY: khớp `saxpy(float, const float*, float*, unsigned int)`;
    // kernel chỉ chạm chỉ số < n, và cả hai mảng dài đúng n phần tử.
    unsafe { l.launch(LaunchConfig::for_num_elems(n))? };
    Ok(())
}
```

Người gọi hàm này không thể truyền sai kiểu hay sai độ dài nữa. Đó là chính xác bài học của chương 19: không xóa được `unsafe`, nhưng thu nó lại còn một chỗ, và viết ra vì sao nó đúng.

## Góc chuyên sâu: an toàn dừng lại ở đâu

Thật dễ nói "Rust làm CUDA an toàn hơn", nhưng hãy chính xác về phạm vi.

Rust bảo vệ **phía host**: bộ nhớ GPU không bị giải phóng hai lần, không bị dùng sau khi giải phóng, không bị rò rỉ; nhiều luồng CPU cùng đẩy lệnh vào stream không đua nhau; kích thước và kiểu dữ liệu chép qua lại luôn khớp. Đây là nơi phần lớn lỗi khó tìm của các dịch vụ CUDA chạy lâu ngày xuất hiện, nên lợi ích là thật.

Rust **không** tự động bảo vệ **bên trong kernel**. Một kernel ghi ra ngoài biên, hai luồng cùng ghi một ô nhớ, quên `__syncthreads()` — những lỗi đó vẫn có thể xảy ra, dù kernel được viết bằng C++ hay Rust-CUDA. Công cụ như `compute-sanitizer` của NVIDIA vẫn cần thiết.

{{fig:ch30-an-toan}}

Một ranh giới rõ ràng giữa "phần đã được trình biên dịch kiểm chứng" và "phần cần con người kiểm tra" đã là một bước tiến lớn. Đó cũng chính là triết lý của `unsafe` ở chương 19, áp dụng cho một loại phần cứng mới.

## Yêu cầu phần cứng và phần mềm

Nếu bạn muốn tự chạy các ví dụ CUDA trong chương này, đây là những gì bạn cần. Thông số có thể thay đổi theo phiên bản CUDA; hãy kiểm tra trang tài liệu chính thức của NVIDIA trước khi cài.

**Phần cứng**

| Thành phần | Yêu cầu |
|---|---|
| GPU | NVIDIA. Để dùng target `nvptx64-nvidia-cuda` của rustc từ 1.97: compute capability **≥ 7.0** (Volta trở lên). Khuyến nghị **≥ 7.5** (Turing — RTX 20xx, GTX 16xx, T4 — trở lên), vì các bộ CUDA Toolkit mới nhất đã bỏ hỗ trợ các thế hệ cũ hơn |
| Ví dụ GPU phổ thông | GeForce RTX 2060 trở lên, RTX 3050/3060, RTX 4060, RTX 5060; GPU máy chủ T4, L4, A10, A100, H100 |
| Bộ nhớ GPU | ≥ 4 GB cho ví dụ trong sách; ≥ 8–16 GB nếu chạy mô hình học máy ở chương 31 |
| GPU không dùng được | Intel, AMD, Apple Silicon (không có CUDA — dùng wgpu ở chương 29); NVIDIA dòng Pascal trở về trước (GTX 10xx) cho con đường biên dịch Rust ra PTX |
| Không có GPU | Thuê máy chủ đám mây có GPU NVIDIA (theo giờ), hoặc dùng Google Colab/Kaggle cho thử nghiệm nhỏ |

Bạn kiểm tra compute capability của card mình bằng lệnh `nvidia-smi --query-gpu=name,compute_cap --format=csv`.

**Phần mềm**

| Thành phần | Yêu cầu |
|---|---|
| Hệ điều hành | Linux x86_64 hoặc aarch64, hoặc Windows 10/11 x64. **macOS không hỗ trợ CUDA** |
| Driver NVIDIA | Đủ mới cho phiên bản CUDA bạn dùng (driver luôn tương thích ngược: driver mới chạy được code biên dịch cho CUDA cũ). Kiểm tra bằng `nvidia-smi` — góc trên bên phải ghi "CUDA Version" cao nhất mà driver hỗ trợ |
| CUDA Toolkit | Cần thư viện NVRTC (`libnvrtc` / `nvrtc64_*.dll`) nếu biên dịch kernel lúc chạy như ví dụ `cudarc`. Cài CUDA Toolkit 12.x hoặc 13.x từ trang NVIDIA |
| Rust | 1.100.1 (theo `rust-toolchain.toml` của sách). Target PTX: `rustup target add nvptx64-nvidia-cuda` và dùng nightly cho intrinsic |
| `cudarc` | Bật feature tương ứng phiên bản CUDA, ví dụ `cuda-12080` cho CUDA 12.8, kèm `dynamic-loading` để chương trình biên dịch được cả trên máy không có CUDA |
| WSL2 | Chạy được CUDA trong WSL2 trên Windows 11 với driver Windows mới; không cài driver Linux bên trong WSL |
| Rust-CUDA | Xem yêu cầu cụ thể trong README của dự án — nó cần một phiên bản nightly và LLVM/NVVM cụ thể, thay đổi theo từng bản phát hành |

Cấu hình `Cargo.toml` tham khảo:

```toml
[dependencies]
cudarc = { version = "0.19", default-features = false, features = [
    "std", "driver", "nvrtc", "dynamic-loading", "cuda-12080",
] }
```

Với `dynamic-loading`, chương trình của bạn biên dịch được trên mọi máy và chỉ tìm thư viện CUDA lúc chạy. Hãy kiểm tra trước bằng `cudarc::driver::sys::is_culib_present()` và thoát êm với thông báo rõ ràng nếu máy không có GPU NVIDIA — đừng để người dùng nhận một panic khó hiểu.

## Lỗi thường gặp

- **Biên dịch PTX cho kiến trúc mới hơn GPU thật.** Biên dịch cho `sm_90` rồi chạy trên card `sm_75` sẽ báo lỗi nạp module. PTX tương thích *tiến*, không tương thích *lùi*.
- **Feature CUDA của `cudarc` không khớp driver.** Chọn phiên bản bằng hoặc thấp hơn "CUDA Version" mà `nvidia-smi` báo.
- **Truyền sai kiểu tham số kernel.** `usize` của Rust là 64 bit, `unsigned int` của CUDA là 32 bit. Không có gì kiểm tra cho bạn — chính vì vậy `launch` là `unsafe`.
- **Chép dữ liệu qua lại giữa mỗi bước.** Giống wgpu: dữ liệu nên sống trên GPU càng lâu càng tốt.
- **Nghĩ rằng CUDA luôn nhanh hơn wgpu.** Với kernel tự viết đơn giản, chênh lệch thường nhỏ. CUDA thắng lớn khi bạn dùng cuBLAS/cuDNN hoặc Tensor Core.

## Bài tập

1. Chạy `nvidia-smi` (nếu có GPU NVIDIA) và tra compute capability của card. Card của bạn có dùng được target `nvptx64-nvidia-cuda` từ Rust 1.97 không?
2. Viết lại ví dụ SAXPY bằng wgpu theo khung chương 29. So sánh số dòng code và những gì bạn phải tự quản lý ở mỗi cách.
3. (Cần GPU NVIDIA) Chạy ví dụ `cudarc` ở trên. Thêm một kernel nhân ma trận tiled dùng `__shared__` và `__syncthreads()`, rồi so sánh với `cudarc::cublas` gọi `sgemm` cho ma trận 1024×1024.
4. Đọc README của Rust-CUDA và CubeCL. Lập một bảng so sánh: hỗ trợ GPU nào, cần toolchain gì, mức độ trưởng thành.

## Lời giải tham khảo

**Bài 1.** So cột `compute_cap` với 7.0. Ví dụ: RTX 3060 là 8.6, dùng được; GTX 1660 là 7.5, dùng được; GTX 1080 là 6.1, không dùng được.

**Bài 2.** Lời giải saxpy bằng wgpu chạy thật nằm ở cuối chương 29. So sánh những gì bạn phải tự lo:

| Việc | wgpu | `cudarc` |
|---|---|---|
| Khai báo cờ sử dụng cho buffer | Phải | Không |
| Dựng pipeline và bind group | Phải | Không, truyền thẳng tham số |
| Khớp tham số với kernel | Được kiểm tra lúc chạy | Tự lo, trong `unsafe` |
| Kiểu phần tử của buffer | Không có, buffer chỉ là byte | Có, `CudaSlice<f32>` |
| Đọc kết quả về | Qua buffer staging, map, poll | Một lời gọi `clone_dtoh` |

CUDA gọn hơn; wgpu chặt hơn ở ranh giới với kernel, và chạy ở mọi nơi.

**Bài 3.** Đừng nản khi `sgemm` của cuBLAS nhanh hơn kernel của bạn nhiều lần. Hãy so thêm với kernel `naive` của chính bạn để thấy phần chia khối đã mua được gì.

**Bài 4.** README của các dự án này thay đổi nhanh, nên bảng đúng nhất là bảng bạn lập hôm nay. Ba cột đáng thêm: ngày commit gần nhất, phiên bản toolchain bắt buộc, và có ví dụ nhân ma trận chạy được không.

## Tóm tắt

- CUDA thống trị điện toán GPU nhờ gần hai mươi năm đầu tư vào phần mềm — và cũng khóa người dùng vào phần cứng NVIDIA.
- Code CUDA đi qua hai tầng: PTX (assembly ảo, ổn định) và SASS (mã máy từng thế hệ). PTX là cửa vào cho các ngôn ngữ khác, kể cả Rust.
- Rust làm việc với CUDA theo ba cách: điều khiển từ host bằng `cudarc` (thực tế nhất), biên dịch Rust ra PTX (từ 1.97 tối thiểu `sm_70`), và viết kernel bằng Rust với Rust-CUDA hoặc CubeCL.
- Rust bảo vệ phía host — ownership cho bộ nhớ GPU, kiểu cho dữ liệu, `unsafe` cho ranh giới kernel; bên trong kernel vẫn cần kỷ luật và công cụ kiểm tra.
- Muốn chạy CUDA: GPU NVIDIA compute capability ≥ 7.0 (khuyến nghị ≥ 7.5), Linux hoặc Windows, driver và CUDA Toolkit đúng phiên bản. Không có GPU NVIDIA thì wgpu ở chương 29 là lựa chọn chạy được ở mọi nơi.

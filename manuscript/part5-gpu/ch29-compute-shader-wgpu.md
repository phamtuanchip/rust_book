---
chapter: 29
title: "Compute shader với wgpu: chạy thẳng trên GPU"
part: 5
code: code/chapter-29
---

# Chương 29. Compute shader với wgpu: chạy thẳng trên GPU

## Mục tiêu
- Viết compute shader WGSL và chạy nó từ Rust bằng wgpu 31: thiết bị, buffer, pipeline, bind group, dispatch, đọc kết quả.
- Cộng vector một triệu phần tử và kiểm chứng với CPU.
- Nhân ma trận 1024×1024 hai cách — trực tiếp và **tiled với shared memory** — và so sánh với CPU.

## Câu chuyện
Gọi GPU "trực tiếp" nghĩa là: chương trình của bạn tự quyết định dữ liệu nào nằm trên GPU, kernel nào chạy, bao nhiêu luồng, đồng bộ ở đâu — không qua một thư viện toán học hộp đen. Đây là thứ mà PyTorch, game engine, hay bộ giải mã video làm bên trong. Chương này dựng toàn bộ đường đi đó trong khoảng 100 dòng Rust, chạy được trên GPU Intel, AMD, NVIDIA, Apple, và cả trong trình duyệt qua WebGPU.

## Kiến thức

### 1. Bảy bước của một lần tính trên GPU
1. **Instance → Adapter → Device + Queue**: chọn GPU, mở thiết bị logic và hàng đợi lệnh.
2. **Buffer**: cấp phát bộ nhớ GPU, chép dữ liệu từ CPU lên (`STORAGE`, `UNIFORM`, `COPY_SRC/DST`, `MAP_READ`).
3. **Shader module**: biên dịch WGSL (wgpu dùng *naga* dịch sang SPIR-V/MSL/HLSL tùy backend).
4. **Compute pipeline**: shader + điểm vào (entry point) + layout tài nguyên.
5. **Bind group**: gắn buffer cụ thể vào các `@binding` của shader.
6. **Command encoder → compute pass → dispatch → submit**: ghi lệnh rồi gửi cho GPU. GPU chạy **bất đồng bộ** với CPU.
7. **Đọc kết quả**: chép sang buffer "staging" có `MAP_READ`, `map_async`, chờ (`device.poll`), đọc.

Thư viện tiện ích của chương gói các bước này:

{{code:chapter-29/src/lib.rs}}

Một số điểm của wgpu 31 cần để ý: `get_mapped_range()` trả `Result` (map có thể thất bại), phải trả `BufferView` (drop) trước khi `unmap`; `device.poll(PollType::wait_indefinitely())` chặn tới khi GPU xong; `layout: None` để wgpu tự suy layout từ shader.

### 2. Cộng hai vector

{{code:chapter-29/src/shaders/vector_add.wgsl}}

- `@compute @workgroup_size(256)`: mỗi workgroup 256 invocation.
- `global_invocation_id.x` là chỉ số phần tử. Số phần tử không chia hết cho 256 thì luồng thừa phải dừng — `if (i < arrayLength(&out))`. GPU không có kiểm tra biên tự động kiểu Rust; WGSL/wgpu đảm bảo truy cập ngoài biên không gây UB (bị kẹp hoặc bỏ qua) nhưng kết quả sẽ sai.

{{bin:chapter-29/gpu_vector_add}}

{{out:chapter-29/gpu_vector_add}}

`n.div_ceil(256)` = 4096 workgroup. Kết quả khớp CPU 100%: phép cộng `f32` đơn lẻ cho kết quả giống nhau trên CPU và GPU.

Cộng vector là bài toán **giới hạn bởi băng thông**: mỗi phần tử đọc 8 byte, ghi 4 byte, chỉ tính một phép cộng. Trên GPU rời, thời gian chép qua PCIe thường lớn hơn thời gian tính. Đây là "Hello world", không phải nơi GPU tỏa sáng.

### 3. Nhân ma trận: nơi GPU tỏa sáng
Nhân hai ma trận n×n cần 2n³ phép tính trên 3n² số — mỗi số được dùng lại n lần. Với n = 1024: 2,15 tỷ phép tính.

{{code:chapter-29/src/shaders/matmul.wgsl}}

- **`naive`**: mỗi invocation tính một ô `C[row][col]`, đọc cả hàng A và cột B từ bộ nhớ global — 2n lần đọc global cho mỗi ô.
- **`tiled`**: workgroup 16×16 hợp tác. Mỗi vòng, mỗi luồng nạp **một** phần tử A và **một** phần tử B vào `var<workgroup>` (shared memory), `workgroupBarrier()`, rồi cả nhóm dùng lại ô 16×16 đó 16 lần. Lượt đọc global giảm khoảng 16 lần. Hai lần barrier: một để chắc mọi luồng nạp xong trước khi đọc, một để chắc mọi luồng dùng xong trước khi ô bị ghi đè.
- `select(0.0, giá_trị, điều_kiện)` thay cho `if` để tránh rẽ nhánh khi ở biên ma trận.

{{bin:chapter-29/gpu_matmul}}

{{out:chapter-29/gpu_matmul}}

Trên GPU tích hợp của máy tác giả, GPU nhanh hơn CPU một luồng khoảng 4–6 lần (thời gian GPU *bao gồm* biên dịch pipeline, dispatch và chép kết quả về CPU — hàm `run` tiện ích dựng lại pipeline mỗi lần gọi). Tiled nhanh hơn naive một chút; GPU tích hợp dùng chung RAM với CPU và có cache tốt nên lợi ích của shared memory nhỏ hơn trên GPU rời, nơi chênh lệch thường lớn hơn nhiều. Sai lệch bằng 0 vì dữ liệu là số nguyên nhỏ, tổng chính xác trong `f32`.

### 4. Tối ưu tiếp theo (bài tập)
- Mỗi invocation tính **nhiều ô** (ví dụ 4×4) để dùng lại giá trị trong thanh ghi.
- Dùng `vec4<f32>` để đọc 16 byte mỗi lần.
- Tạo pipeline **một lần** và chỉ dispatch lặp lại; đo riêng thời gian GPU bằng *timestamp query*.
- Dùng `f16` (feature `shader-f16`) cho bài toán ML.
Các thư viện như cuBLAS hay kernel của Burn/CubeCL áp dụng tất cả và hơn thế; nhân ma trận tối ưu là một nghề riêng.

## Góc chuyên sâu: đi đường nào từ WGSL tới phần cứng
```text
WGSL ──naga──► SPIR-V ──► driver Vulkan ──► mã máy GPU (Intel/AMD/NVIDIA)
          └──► MSL    ──► Metal (Apple)
          └──► HLSL   ──► DXC ──► DirectX 12
          └──► GLSL   ──► OpenGL / WebGL
WGSL nguyên bản  ──────► trình duyệt (WebGPU) ──► một trong các đường trên
```
naga cũng do cộng đồng wgpu viết bằng Rust — một trình biên dịch shader đầy đủ. Vì vậy một shader WGSL + một chương trình Rust chạy trên Windows, Linux, macOS, Android, iOS và trình duyệt.

## Lỗi thường gặp
- Quên `COPY_SRC` trên buffer kết quả hoặc `COPY_DST` trên staging → lỗi validation có thông báo rõ.
- Đọc buffer trước khi `poll` chờ GPU xong → map chưa hoàn tất.
- Kích thước `uniform` struct không khớp quy tắc căn chỉnh của WGSL (vec3 căn 16 byte) → dữ liệu lệch. Dùng `#[repr(C)]` + `bytemuck` và đệm đúng.
- Quên `workgroupBarrier()` trong kernel tiled → kết quả sai ngẫu nhiên (đua trong shared memory — loại data race mà borrow checker **không** kiểm tra được vì nó nằm trong shader).
- Đo cả thời gian biên dịch shader rồi kết luận GPU chậm.

## Bài tập
1. Viết shader `saxpy` (`y = a*x + y`) với `a` truyền qua uniform.
2. Sửa `gpu_matmul` để tạo pipeline và bind group một lần, chỉ đo `dispatch + read`; so sánh lại.
3. Cài kernel mỗi invocation tính 2×2 ô và đo.
4. Biên dịch ví dụ `gpu_vector_add` sang WebAssembly + WebGPU (target `wasm32-unknown-unknown`, wgpu feature `webgpu`) và chạy trong trình duyệt.

## Tóm tắt
- Bảy bước: device → buffer → shader → pipeline → bind group → dispatch → đọc kết quả.
- Bài toán giới hạn băng thông (cộng vector) ít lợi; bài toán tính dày (nhân ma trận) là nơi GPU thắng lớn.
- Shared memory + barrier là kỹ thuật tối ưu cốt lõi; WGSL qua naga chạy trên mọi GPU và cả trình duyệt.

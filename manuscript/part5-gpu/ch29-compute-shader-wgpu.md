---
chapter: 29
title: "Compute shader với wgpu: chạy thẳng trên GPU"
part: 5
code: code/chapter-29
summary: "Bảy bước để đưa một phép tính lên GPU, rồi một phép nhân ma trận chia khối. Tất cả chạy thật, không qua hộp đen nào."
---

# Chương 29. Compute shader với wgpu: chạy thẳng trên GPU

## Mục tiêu

Chương trước là lý thuyết. Chương này là thực hành: bạn sẽ viết chương trình chạy trên GPU, gửi nó đi, và nhận kết quả về — tất cả từ Rust, không qua thư viện toán học hộp đen nào. Đọc xong, bạn sẽ:

- viết compute shader bằng WGSL và chạy nó từ Rust bằng wgpu 31, đi qua đầy đủ các bước: thiết bị, buffer, pipeline, bind group, dispatch, đọc kết quả;
- cộng hai vector một triệu phần tử trên GPU, và kiểm chứng từng phần tử với CPU;
- nhân hai ma trận 1024 × 1024 theo hai cách — trực tiếp, và **chia khối với shared memory** — rồi so sánh với CPU;
- hiểu vì sao có bài toán GPU thắng lớn, và có bài toán GPU gần như không giúp gì.

## Câu chuyện: hello world đầu tiên trên GPU

Minh mất một buổi tối thứ Bảy để chạy được chương trình GPU đầu tiên. Không phải vì code khó — cuối cùng nó chỉ khoảng một trăm dòng — mà vì có quá nhiều khái niệm mới cùng lúc: adapter, device, queue, buffer, bind group, pipeline, command encoder. Mỗi khái niệm có lý do tồn tại, nhưng lý do đó không hiển nhiên khi bạn mới bắt đầu.

Điều khiến anh ngạc nhiên nhất là sự rõ ràng của thông báo lỗi. Lần đầu tiên chạy, chương trình dừng với một dòng: buffer kết quả thiếu cờ `COPY_SRC`, nên không thể chép sang buffer để đọc về CPU. Thêm cờ, chạy lại, và một triệu phần tử hiện ra, khớp với CPU từng phần tử một. Chị Lan, người từng viết code OpenGL bằng C mười năm trước, xem qua vai anh và nói:

— Hồi chị làm, lỗi kiểu đó chỉ cho ra một màn hình đen. Mất cả ngày mới tìm ra.

"Gọi GPU trực tiếp" nghĩa là chương trình của bạn tự quyết định: dữ liệu nào nằm trên GPU, kernel nào chạy, bao nhiêu luồng, đồng bộ ở đâu. Đây chính là những gì PyTorch, game engine hay bộ giải mã video làm bên trong. Chương này dựng toàn bộ con đường đó trong khoảng một trăm dòng Rust — và nó chạy được trên GPU Intel, AMD, NVIDIA, Apple, và cả trong trình duyệt qua WebGPU.

## Kiến thức

### 1. Bảy bước của một lần tính trên GPU

Mọi chương trình compute trên GPU, dù dùng wgpu, Vulkan, Metal hay CUDA, đều đi qua những bước tương tự. Hiểu chúng một lần, bạn sẽ nhận ra chúng ở mọi nơi.

1. **Instance → Adapter → Device và Queue.** *Instance* là điểm vào của wgpu. Từ nó, bạn chọn một *adapter* — một GPU cụ thể, qua một API cụ thể (như chương 28 đã liệt kê). Từ adapter, bạn mở một *device* — một kết nối logic tới GPU — và một *queue* — hàng đợi để gửi lệnh.
2. **Buffer.** Cấp phát bộ nhớ trên GPU và chép dữ liệu từ CPU lên. Mỗi buffer có các cờ cho biết nó sẽ được dùng thế nào: `STORAGE` (shader đọc/ghi), `UNIFORM` (hằng số nhỏ cho shader), `COPY_SRC` và `COPY_DST` (nguồn và đích của lệnh chép), `MAP_READ` (CPU có thể đọc). Cờ phải khai báo trước, vì driver dùng chúng để quyết định đặt buffer ở vùng nhớ nào.
3. **Shader module.** Biên dịch mã WGSL. wgpu dùng *naga* để dịch WGSL sang ngôn ngữ mà backend hiểu — SPIR-V cho Vulkan, MSL cho Metal, HLSL cho DirectX.
4. **Compute pipeline.** Gộp shader, điểm vào (tên hàm `@compute` trong shader), và layout tài nguyên thành một đối tượng sẵn sàng chạy. Tạo pipeline tốn thời gian — driver biên dịch shader ra mã máy GPU — nên trong ứng dụng thật, bạn tạo nó một lần và dùng lại.
5. **Bind group.** Gắn những buffer cụ thể vào các `@binding` mà shader khai báo. Pipeline nói "tôi cần một buffer ở binding 0 và một ở binding 1"; bind group nói "đây là chúng".
6. **Command encoder → compute pass → dispatch → submit.** Ghi một chuỗi lệnh — "dùng pipeline này, với bind group này, chạy bấy nhiêu workgroup" — rồi gửi cả chuỗi cho GPU. Điểm quan trọng: GPU chạy **bất đồng bộ** với CPU. `submit` trả về ngay, trước khi GPU bắt đầu làm việc.
7. **Đọc kết quả.** Chép kết quả sang một buffer "staging" có cờ `MAP_READ`, yêu cầu map nó (`map_async`), chờ GPU hoàn thành (`device.poll`), rồi đọc dữ liệu.

{{fig:ch29-bay-buoc}}

Thư viện tiện ích của chương gói các bước này lại, để các ví dụ tập trung vào phần quan trọng:

{{code:chapter-29/src/lib.rs}}

Một vài chi tiết của wgpu 31 đáng để ý khi đọc code:

- `get_mapped_range()` trả về `Result`, vì việc map có thể thất bại.
- Phải drop `BufferView` trước khi gọi `unmap`. Đây là ownership của Rust đang bảo vệ bạn: không thể unmap một buffer trong khi vẫn còn tham chiếu tới dữ liệu của nó — một lỗi use-after-free kinh điển của lập trình GPU bằng C.
- `device.poll(PollType::wait_indefinitely())` chặn CPU cho tới khi GPU xong mọi việc đã gửi.
- `layout: None` khi tạo pipeline để wgpu tự suy layout tài nguyên từ shader — tiện cho ví dụ nhỏ.

### 2. Cộng hai vector

Đây là shader — chương trình chạy trên GPU:

{{code:chapter-29/src/shaders/vector_add.wgsl}}

**`@compute @workgroup_size(256)`** khai báo đây là một compute shader, và mỗi workgroup gồm 256 invocation.

**`global_invocation_id.x`** là chỉ số toàn cục của invocation hiện tại — tức là chỉ số phần tử mà nó phụ trách. Invocation số 0 cộng phần tử 0, invocation số 1 cộng phần tử 1, và cứ thế.

**Kiểm tra biên.** Số phần tử thường không chia hết cho 256, nên workgroup cuối cùng có thể có những invocation "thừa", với chỉ số vượt quá kích thước mảng. Chúng phải dừng lại: `if (i < arrayLength(&out))`. GPU không có kiểm tra biên tự động như Rust. WGSL và wgpu đảm bảo truy cập ngoài biên không gây hành vi không xác định — truy cập bị kẹp vào trong biên hoặc bị bỏ qua — nhưng kết quả sẽ sai. Lớp an toàn của wgpu ngăn thảm họa; nó không ngăn lỗi logic.

{{fig:ch29-chia-viec}}

{{bin:chapter-29/gpu_vector_add}}

{{out:chapter-29/gpu_vector_add}}

Một triệu phần tử chia cho 256 là 4096 workgroup — `n.div_ceil(256)` tính đúng con số này, làm tròn lên. Kết quả khớp với CPU **100%**: một phép cộng `f32` đơn lẻ cho kết quả giống hệt nhau trên CPU và GPU, vì cả hai tuân theo chuẩn IEEE 754.

Nhưng hãy thành thật: cộng vector **không phải** nơi GPU tỏa sáng. Mỗi phần tử cần đọc 8 byte, ghi 4 byte, và chỉ tính đúng một phép cộng. Đây là bài toán **giới hạn bởi băng thông** — thời gian chủ yếu dành cho di chuyển dữ liệu, không phải tính toán. Trên GPU rời, thời gian chép dữ liệu qua PCIe thường lớn hơn cả thời gian tính. Đây là "hello world" của GPU — để học các bước, không phải để thắng CPU.

### 3. Nhân ma trận: nơi GPU tỏa sáng

Nhân hai ma trận n × n cần 2n³ phép tính trên 3n² số. Với n = 1024, đó là khoảng 2,15 tỷ phép tính trên khoảng ba triệu số. Điểm mấu chốt: **mỗi số được dùng lại n lần**. Đây là bài toán **tính dày** (*compute-bound*) — tỷ lệ phép tính trên dữ liệu rất cao. Và đó là nơi GPU tỏa sáng.

Mạng nơ-ron, về bản chất, phần lớn là những phép nhân ma trận. Đó là lý do GPU trở thành trái tim của cuộc cách mạng AI — và lý do phép nhân ma trận là bài tập quan trọng nhất khi học lập trình GPU.

{{code:chapter-29/src/shaders/matmul.wgsl}}

File shader chứa hai kernel.

**`naive` — cách trực tiếp.** Mỗi invocation tính một ô `C[row][col]` bằng cách đọc cả hàng `row` của A và cả cột `col` của B từ bộ nhớ global, nhân từng cặp và cộng dồn. Đơn giản, đúng, và chậm hơn mức cần thiết: mỗi ô cần 2n lần đọc từ bộ nhớ global. Với n = 1024, đó là hơn hai nghìn lần đọc cho mỗi ô, và hai tỷ lần đọc cho cả ma trận. Tệ hơn, các invocation lân cận đọc *cùng* những phần tử — mỗi phần tử của A được đọc từ bộ nhớ global bởi n invocation khác nhau.

**`tiled` — chia khối với shared memory.** Đây là kỹ thuật tối ưu kinh điển của lập trình GPU, và đáng để hiểu kỹ. Ý tưởng: các invocation trong một workgroup **hợp tác**.

Mỗi workgroup gồm 16 × 16 invocation, phụ trách một khối 16 × 16 của ma trận kết quả. Thay vì mỗi invocation tự đọc cả hàng và cả cột từ bộ nhớ global, cả nhóm làm việc theo từng vòng:

1. Mỗi invocation nạp **đúng một** phần tử của A và **đúng một** phần tử của B vào `var<workgroup>` — bộ nhớ shared trên chip, nhanh hơn global hàng chục lần. Sau bước này, nhóm có trong tay một khối 16 × 16 của A và một khối 16 × 16 của B.
2. `workgroupBarrier()` — chờ cho đến khi **mọi** invocation trong nhóm đã nạp xong. Nếu không có rào này, một invocation nhanh có thể bắt đầu đọc một ô mà invocation chậm hơn chưa kịp ghi.
3. Mỗi invocation dùng khối shared đó để tính 16 phép nhân-cộng — đọc từ shared memory, không phải global.
4. `workgroupBarrier()` lần nữa — chờ cho đến khi mọi invocation đã dùng xong khối hiện tại, trước khi vòng sau ghi đè lên nó.
5. Lặp lại với khối tiếp theo dọc theo hàng của A và cột của B.

{{fig:ch29-tiled}}

Kết quả: mỗi phần tử được đọc từ bộ nhớ global một lần cho mỗi workgroup thay vì một lần cho mỗi invocation — **số lần đọc global giảm khoảng 16 lần**.

Ở biên ma trận không chia hết cho 16, các ô ngoài ma trận được gán 0. Shader dùng `if` để chỉ đọc storage buffer khi chỉ số hợp lệ: `select` chọn giữa hai giá trị đã được đánh giá, không phải cơ chế đọc có điều kiện. Điều quan trọng là mọi invocation vẫn đi đến cả hai `workgroupBarrier()`; không `return` sớm từ riêng các luồng ở rìa. Từ thư mục `code`, chạy `cargo run --locked --release -p chapter-29 --bin gpu_matmul -- 17` để thử trường hợp phải chia hai ô 16×16 theo mỗi chiều.

{{bin:chapter-29/gpu_matmul}}

{{out:chapter-29/gpu_matmul}}

{{fig:ch29-matmul}}

Trên GPU tích hợp Intel Iris Xe của máy tác giả, GPU nhanh hơn CPU một luồng khoảng **4 đến 6 lần**. Lưu ý rằng thời gian GPU ở đây *bao gồm* cả biên dịch pipeline, gửi lệnh và chép kết quả về CPU — vì hàm tiện ích `run` dựng lại pipeline mỗi lần gọi. Thời gian tính thật sự trên GPU còn ngắn hơn nhiều; bài tập 2 mời bạn đo riêng nó.

Kernel `tiled` nhanh hơn `naive` một chút trên máy này, nhưng không nhiều như bạn có thể mong đợi. Lý do: GPU tích hợp dùng chung RAM với CPU và có cache khá tốt, nên lợi ích của shared memory nhỏ hơn. Trên GPU rời, với bộ nhớ GDDR riêng và độ trễ bộ nhớ global cao hơn, chênh lệch giữa hai kernel thường lớn hơn nhiều.

Sai lệch giữa GPU và CPU bằng 0, vì dữ liệu thử là những số nguyên nhỏ, và tổng của chúng được biểu diễn chính xác trong `f32`. Với dữ liệu thực, thứ tự cộng khác nhau giữa CPU và GPU sẽ tạo ra sai số nhỏ — đúng như chương 21 đã giải thích.

### 4. Còn nhanh hơn được nữa không?

Có, và rất nhiều. Đây là những bước tối ưu tiếp theo, theo thứ tự hiệu quả thường gặp:

- **Mỗi invocation tính nhiều ô**, ví dụ một khối 4 × 4, để giữ và dùng lại giá trị trong thanh ghi — tầng bộ nhớ nhanh nhất.
- **Đọc theo `vec4<f32>`** — 16 byte mỗi lần thay vì 4.
- **Tạo pipeline một lần** và chỉ gửi lệnh lặp lại; đo riêng thời gian tính trên GPU bằng *timestamp query*.
- **Dùng `f16`** — số thực nửa độ chính xác (feature `shader-f16`) — cho các bài toán học máy, nơi độ chính xác thấp hơn là chấp nhận được và tốc độ tăng gấp đôi.

Các thư viện như cuBLAS của NVIDIA, hay kernel của Burn và CubeCL, áp dụng tất cả những kỹ thuật này và nhiều hơn nữa. Nhân ma trận tối ưu là cả một nghề riêng — có những kỹ sư dành cả sự nghiệp cho nó.

:::can-than Uniform và quy tắc căn chỉnh
Struct của Rust và struct của WGSL không tự động giống nhau. Trong WGSL, `vec3<f32>` chiếm 12 byte nhưng phải bắt đầu ở địa chỉ chia hết cho 16. Hai struct dưới đây khớp nhau *chỉ vì* có trường đệm:

```rust
#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct ThamSo {
    buoc: f32,
    _dem: [f32; 3],      // thiếu dòng này, GPU đọc nhầm `huong`
    huong: [f32; 3],
    n: u32,              // lấp đúng 4 byte cuối
}
// WGSL: struct ThamSo { buoc: f32, huong: vec3<f32>, n: u32 }
```

Cách tránh đơn giản nhất: dùng `vec4`, hoặc chỉ dùng `f32` và `u32` trong uniform.
:::

## Góc chuyên sâu: hành trình từ WGSL tới phần cứng

{{fig:ch29-naga}}

Mỗi nền tảng GPU có ngôn ngữ shader riêng: Vulkan dùng SPIR-V, Apple dùng MSL, Microsoft dùng HLSL, OpenGL dùng GLSL. Viết shader cho tất cả nghĩa là viết bốn lần — hoặc dùng một trình biên dịch dịch từ một ngôn ngữ sang tất cả.

**naga** chính là trình biên dịch đó: nó đọc WGSL, kiểm tra tính hợp lệ, và sinh ra SPIR-V, MSL, HLSL hoặc GLSL tùy backend. naga được cộng đồng wgpu viết hoàn toàn bằng Rust — một trình biên dịch shader đầy đủ. Nhờ nó, một shader WGSL cùng một chương trình Rust chạy được trên Windows, Linux, macOS, Android, iOS và trình duyệt.

## Lỗi thường gặp

- **Quên cờ `COPY_SRC` trên buffer kết quả, hoặc `COPY_DST` trên buffer staging.** wgpu báo lỗi validation với thông báo rõ ràng — đọc kỹ nó.
- **Đọc buffer trước khi `poll` chờ GPU xong.** Map chưa hoàn tất.
- **Kích thước struct `uniform` không khớp quy tắc căn chỉnh của WGSL.** Ví dụ `vec3<f32>` được căn theo 16 byte chứ không phải 12. Dữ liệu sẽ bị lệch một cách khó hiểu. Dùng `#[repr(C)]` cùng crate `bytemuck`, và tự thêm trường đệm cho đúng.
- **Quên `workgroupBarrier()` trong kernel tiled.** Kết quả sai một cách ngẫu nhiên — đây là data race trong shared memory, và borrow checker **không** kiểm tra được nó, vì nó nằm trong shader chứ không phải trong code Rust. Đây là một trong những nơi hiếm hoi mà an toàn của Rust không với tới — và là lý do các dự án như rust-gpu muốn đưa Rust vào chính shader.
- **Đo cả thời gian biên dịch shader rồi kết luận GPU chậm.**

## Bài tập

1. Viết shader `saxpy` (`y = a*x + y`), với `a` truyền vào qua một buffer uniform.
2. Sửa `gpu_matmul` để tạo pipeline và bind group một lần, chỉ đo phần gửi lệnh và đọc kết quả. So sánh lại với CPU.
3. Cài đặt kernel trong đó mỗi invocation tính một khối 2 × 2 ô, và đo hiệu năng.
4. Biên dịch ví dụ `gpu_vector_add` sang WebAssembly cùng WebGPU (target `wasm32-unknown-unknown`, wgpu feature `webgpu`) và chạy trong trình duyệt.

## Lời giải tham khảo

Hai kernel của bài 1 và bài 3 nằm chung một file WGSL:

{{code:chapter-29/src/shaders/loi_giai.wgsl}}

{{bin:chapter-29/loi_giai_ch29}}

{{out:chapter-29/loi_giai_ch29}}

- **Bài 1.** Nếu bỏ phép kiểm tra `i < s.n`, với 1000 phần tử sẽ có 24 luồng thừa. wgpu không cho chúng ghi ra ngoài buffer, nhưng một truy cập bị *kẹp* vào biên có thể ghi đè phần tử cuối cùng.
- **Bài 2.** Riêng việc dựng pipeline `tiled` trong lần chạy này tốn khoảng 65 ms, gấp ba lần một lần tính. Đó là lý do ứng dụng thật dựng mọi pipeline lúc khởi động. (Driver thường nhớ lại shader đã dịch, nên số này dao động nhiều giữa các lần chạy.)
- **Bài 3.** Kernel 2 × 2 nhanh nhất trên máy này: 13,4 ms, so với 24,4 ms của `naive` và 20,3 ms của `tiled`. Nó chỉ làm một việc: mỗi số đọc lên được dùng *hai* lần, từ thanh ghi. Không cần bộ nhớ workgroup, không cần rào. Kỹ thuật đơn giản hơn lại thắng trên phần cứng này; trên GPU rời, thứ tự có thể khác. Hãy đo.
- **Bài 4.** Phần khó không nằm ở shader mà ở phía host: trên web, không được chặn luồng để chờ. `device.poll` và `pollster::block_on` phải nhường chỗ cho `async`/`await`.

## Tóm tắt

- Bảy bước của mọi chương trình GPU: device, buffer, shader, pipeline, bind group, dispatch, đọc kết quả. wgpu biến phần lớn lỗi thành thông báo rõ ràng, và ownership ngăn những lỗi vòng đời buffer.
- Bài toán giới hạn băng thông như cộng vector ít được lợi từ GPU; bài toán tính dày như nhân ma trận là nơi GPU thắng lớn.
- Shared memory cùng rào đồng bộ là kỹ thuật tối ưu cốt lõi của lập trình GPU — và là nơi borrow checker không với tới.
- WGSL qua naga chạy trên mọi GPU và cả trong trình duyệt.

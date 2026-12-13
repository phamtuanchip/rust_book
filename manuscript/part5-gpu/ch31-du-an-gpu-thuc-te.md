---
chapter: 31
title: "Dự án GPU thực tế: Zed, Burn, Candle, driver GPU trong Linux"
part: 5
code: code/chapter-31
summary: "Một lô 8192 giao dịch, 10,8 mili giây trên GPU của một chiếc laptop. Rồi tới những người đã đi trước: Zed, Burn, Candle."
---

# Chương 31. Dự án GPU thực tế: Zed, Burn, Candle, driver GPU trong Linux

## Mục tiêu

Đây là chương nơi mọi thứ hội tụ: ownership và lifetime từ Phần 1, trait và generic từ Phần 2, đồng thời và hiệu năng từ Phần 3, và GPU từ ba chương vừa qua. Đọc xong, bạn sẽ:

- phân tích những dự án Rust dùng GPU trực tiếp để giải các bài toán mà cách làm cũ không đáp ứng được: giao diện 120 khung hình mỗi giây, học máy đa nền tảng, suy luận gọn nhẹ không cần Python, và driver GPU an toàn;
- chạy suy luận một mạng nơ-ron (MLP) trên GPU, với dữ liệu trung gian **nằm yên trên GPU** giữa các lớp;
- kiểm chứng kết quả GPU so với CPU một cách đúng đắn — theo ý nghĩa nghiệp vụ, không chỉ theo từng bit;
- rút ra những nguyên tắc thiết kế chung cho phần mềm GPU viết bằng Rust.

## Câu chuyện: 10,8 mili giây

Đó là một buổi chiều thứ Năm khi Minh gửi vào nhóm chat một ảnh chụp màn hình với đúng hai dòng:

```text
CPU: 126.44 ms | GPU: 10.83 ms
Mau cho cung lop du doan: 8192/8192
```

Anh Khoa trả lời gần như ngay lập tức: "Ngay cả trên laptop à?"

Đúng vậy. Con số đó đến từ GPU Intel Iris Xe tích hợp trong chiếc laptop của Minh — không phải card NVIDIA của máy chủ. Một lô 8192 giao dịch, mỗi giao dịch được mô tả bằng 64 đặc trưng, đi qua một mạng nơ-ron hai lớp để phân loại thành mười nhóm rủi ro. CPU một luồng mất 126 mili giây. GPU mất 10,8 mili giây — *bao gồm* cả chép dữ liệu lên, tính toán, và chép kết quả về.

Mục tiêu mười mili giây của anh Khoa chưa đạt hoàn toàn trên laptop. Nhưng trên GPU của máy chủ, vốn mạnh hơn GPU tích hợp hàng chục lần, nó sẽ đạt dễ dàng. Quan trọng hơn: dòng thứ hai. **Cả 8192 mẫu đều cho cùng kết quả phân loại** trên GPU và CPU. Không có giao dịch nào bị đánh giá khác đi chỉ vì nó chạy trên phần cứng khác.

Chị Lan hỏi câu mà chị luôn hỏi:

— Em kiểm chứng thế nào?

— Bản CPU là bản tham chiếu, — Minh trả lời. — Mọi kernel GPU đều có một bản CPU viết đơn giản, dễ đọc, dễ tin. Test tự động chạy cả hai trên cùng dữ liệu và so sánh. Giống như ba cửa kiểm tra khi dịch thư viện thẻ — chỉ là lần này bên kia không phải C, mà là GPU.

Ba tháng sau, mô hình chống gian lận — trước đây phải tắt vào giờ cao điểm vì quá chậm — chạy cho mọi giao dịch, mọi lúc, trực tiếp trong dịch vụ thanh toán viết bằng Rust. Không qua Python, không qua một dịch vụ trung gian nào.

Nhóm của Minh không phải những người đầu tiên đi con đường này. Chương này kể về những người đã đi trước.

## Kiến thức

### 1. Zed: giao diện như một trò chơi điện tử

Năm 2023, nhóm phát triển trình soạn thảo **Zed** viết một bài có tiêu đề "Leveraging Rust and the GPU to render user interfaces at 120 FPS" ([zed.dev/blog/videogame](https://zed.dev/blog/videogame)). Đây là những người từng xây dựng trình soạn thảo Atom và tạo ra Electron — framework mà ngày nay VS Code, Slack, Discord và vô số ứng dụng desktop khác dựa vào.

Atom chạy trên Electron: giao diện là HTML, CSS và JavaScript, hiển thị bởi một trình duyệt nhúng. Cách làm đó cho phép phát triển nhanh, nhưng họ đã chạm tới trần hiệu năng mà kiến trúc đó cho phép. Mỗi lần gõ phím phải đi qua JavaScript, qua DOM, qua bộ máy bố cục và hiển thị của trình duyệt — và bộ thu gom rác của JavaScript có thể chen vào bất cứ lúc nào.

Với Zed, họ bắt đầu lại từ đầu: viết framework giao diện riêng tên là **GPUI** bằng Rust, và vẽ toàn bộ giao diện **như một trò chơi điện tử**. Mỗi khung hình, giao diện được chuyển thành một danh sách những hình cơ bản — hình chữ nhật bo góc, bóng đổ, ký tự chữ, đường thẳng — và tất cả được vẽ hàng loạt bằng shader trên GPU: Metal trên macOS, và các backend khác trên Linux và Windows.

{{fig:ch31-khung-hinh}}

Bài toán ở đây không phải "tính nhanh hơn" mà là **độ trễ hiển thị**. Ở tần số 120 Hz, mỗi khung hình có 8,3 mili giây. Mỗi phím gõ phải trở thành pixel trên màn hình trong một khung hình. Rust cho phép xây pipeline đó mà không có bộ thu gom rác nào chen ngang giữa khung hình — đúng bài học của Discord ở chương 24, nhưng ở thang thời gian ngắn hơn một nghìn lần.

### 2. Bốn nhóm dự án

| Dự án | Bài toán | GPU dùng thế nào |
|---|---|---|
| **Zed / GPUI** | Giao diện trình soạn thảo mượt ở 120 FPS | Vẽ mọi phần tử giao diện bằng shader, theo lô (instancing) |
| **Burn** ([burn.dev](https://burn.dev)) | Framework deep learning viết bằng Rust, huấn luyện và suy luận | Backend wgpu, CUDA, ROCm, Metal...; kernel viết bằng CubeCL (chương 30) |
| **Candle** ([github.com/huggingface/candle](https://github.com/huggingface/candle)) | Framework ML tối giản của Hugging Face, ưu tiên suy luận | Backend CUDA và Metal; binary nhỏ, triển khai không cần Python |
| **Driver GPU trong nhân Linux** | Driver an toàn bộ nhớ | Asahi (Apple AGX), Nova (NVIDIA), Tyr (Arm Mali) — chương 25 |

Ngoài ra: **wgpu** là nền tảng WebGPU của Firefox; **Bevy** — engine game phổ biến nhất trong hệ sinh thái Rust — dựng trên wgpu; và **Vello**, thư viện đồ họa 2D của nhóm Linebender, thực hiện các bước rasterize đồ họa vector bằng *compute shader* thay vì CPU — một cách tiếp cận mới cho một bài toán cũ.

**Burn** đáng được nhắc kỹ hơn. Đó là một framework deep learning hoàn chỉnh — tensor, tự động tính đạo hàm, các lớp mạng nơ-ron, bộ tối ưu — viết hoàn toàn bằng Rust. Điểm đặc biệt là kiến trúc backend: cùng một mô hình chạy trên CUDA, ROCm của AMD, Metal của Apple, hay wgpu cho mọi GPU khác và cả trình duyệt. Kernel được viết bằng CubeCL — Rust với macro sinh kernel cho từng backend. Generic và trait từ chương 9 và 17 ở đây không còn là bài tập; chúng là cái cho phép một mô hình chạy trên năm loại phần cứng.

**Candle** đến từ Hugging Face — nơi lưu trữ phần lớn mô hình AI mã nguồn mở của thế giới. Mục tiêu của nó khác Burn: tối giản, ưu tiên suy luận, và triển khai không cần Python. Một mô hình ngôn ngữ chạy bằng Candle là một file nhị phân Rust duy nhất — không cần cài Python, PyTorch, hay hàng gigabyte dependency. Với những mô hình nhỏ, nó còn chạy được trong trình duyệt qua WebAssembly.

### 3. Vì sao những dự án này chọn Rust

Bốn lý do lặp lại qua mọi dự án:

- **Không có GC trong vòng lặp khung hình hay vòng lặp suy luận.** Độ trễ ổn định, không có gai (Zed, Bevy, và dịch vụ chống gian lận của nhóm Minh).
- **Triển khai gọn.** Một file nhị phân thay vì một môi trường Python. Candle nhắm thẳng vào điều này.
- **Một ngôn ngữ cho cả host và kernel.** Burn và CubeCL viết kernel bằng Rust, dùng chung kiểu và generic với phía host. Một thay đổi kiểu dữ liệu được trình biên dịch kiểm tra ở cả hai phía.
- **An toàn ở chỗ đắt nhất.** Driver GPU chạy trong nhân, xử lý dữ liệu từ những ứng dụng không đáng tin cậy. Một lỗi bộ nhớ ở đó là lỗ hổng cấp nhân.

### 4. Ví dụ: suy luận MLP trên GPU

Đây là kernel — một lớp *dense* (kết nối đầy đủ) của mạng nơ-ron:

{{code:chapter-31/src/shaders/dense.wgsl}}

Và đây là chương trình chạy mạng hai lớp trên 8192 mẫu:

{{bin:chapter-31/gpu_mlp}}

{{out:chapter-31/gpu_mlp}}

Cấu trúc của ví dụ giống hệt những gì các framework ML làm bên trong khi chạy một mô hình. Hãy đi qua từng quyết định thiết kế.

**Nạp trọng số một lần.** Các ma trận trọng số `w1`, `w2` và vector bias `b1`, `b2` được chép lên GPU một lần lúc khởi động — tương đương với việc nạp file mô hình vào bộ nhớ GPU. Trong dịch vụ thật, chúng nằm trên GPU suốt vòng đời của tiến trình, và chỉ dữ liệu đầu vào thay đổi giữa các lô.

**Một kernel, nhiều lớp.** Kernel `dense` được dùng lại cho cả hai lớp, cấu hình qua một uniform `Dims` chứa kích thước đầu vào, đầu ra, và việc có áp dụng hàm kích hoạt ReLU hay không. Đây là tư duy "viết một lần, cấu hình nhiều lần" — giống generic, nhưng ở cấp GPU.

**Hai dispatch trong một compute pass — và không chép về CPU giữa chúng.** Đây là điểm quan trọng nhất của ví dụ. Lớp thứ nhất ghi kết quả vào buffer `hidden`; lớp thứ hai đọc trực tiếp từ `hidden`. Dữ liệu trung gian **không bao giờ rời GPU**. wgpu tự chèn một rào bộ nhớ giữa hai dispatch, vì nó thấy `hidden` được ghi bởi dispatch trước và đọc bởi dispatch sau — đây là một trong những điều wgpu làm thay bạn mà Vulkan thô bắt bạn tự làm.

{{fig:ch31-mlp}}

Với mạng thật có hàng chục, hàng trăm lớp, việc giữ dữ liệu trên GPU là khác biệt giữa nhanh và chậm. Bài tập 2 mời bạn tự đo: chép `hidden` về CPU rồi đẩy lại lên GPU giữa hai lớp, và xem thời gian thay đổi thế nào.

**Batch 8192 mẫu.** Nhớ lại chương 28: GPU cần *rất nhiều* việc song song để lấp đầy hàng nghìn làn tính toán và che độ trễ bộ nhớ. Một mẫu đơn lẻ chỉ tạo ra 256 phép tính song song ở lớp ẩn — quá ít. Đó là lý do dịch vụ chống gian lận gom giao dịch thành lô trước khi gửi lên GPU, đánh đổi một chút độ trễ chờ gom lô để lấy thông lượng cao hơn nhiều. Suy luận một mẫu đơn lẻ thường không đáng đưa lên GPU.

{{fig:ch31-gom-lo}}

Phần lõi của bộ gom lô chỉ vài dòng, và dùng đúng những gì bạn đã học ở chương 16:

```rust
// Minh họa: gom tới khi đủ LO mẫu, hoặc quá hạn chờ kể từ mẫu đầu tiên
let mut lo = Vec::with_capacity(LO);
while let Some(dau) = rx.recv().await {
    lo.push(dau);
    let han = tokio::time::Instant::now() + Duration::from_millis(2);
    while lo.len() < LO {
        match tokio::time::timeout_at(han, rx.recv()).await {
            Ok(Some(gd)) => lo.push(gd),
            _ => break,                  // hết giờ, hoặc kênh đã đóng
        }
    }
    cham_diem_tren_gpu(&mut lo).await;   // trả kết quả cho từng giao dịch, rồi làm rỗng lô
}
```

Con số 2 mili giây là một quyết định nghiệp vụ, không phải kỹ thuật: khách hàng chấp nhận chờ thêm bao lâu để mọi giao dịch đều được kiểm tra?

**Kiểm chứng với CPU — đúng cách.** Sai lệch số thực lớn nhất giữa GPU và CPU là khoảng 3,8 × 10⁻⁶. Không phải bằng không — vì như chương 21 đã giải thích, GPU cộng các tích theo thứ tự khác CPU, và phép cộng số thực không có tính kết hợp. Nếu test so sánh bằng `==`, nó sẽ thất bại.

Nhưng câu hỏi đúng không phải "hai con số có giống từng bit không?" mà là "**hai bên có đưa ra cùng quyết định không?**". Và câu trả lời là có: **8192 trên 8192 mẫu được phân vào cùng một lớp rủi ro**. Kiểm chứng theo *ý nghĩa nghiệp vụ* — lớp dự đoán, quyết định chấp nhận hay từ chối — chứ không chỉ theo từng bit, là thực hành chuẩn khi so sánh tính toán số thực giữa các thiết bị. Nhóm của Minh còn đi thêm một bước: những mẫu có điểm số nằm rất sát ngưỡng quyết định được ghi lại riêng, để con người xem xét nếu GPU và CPU bất đồng.

**Kết quả.** Trên GPU tích hợp của máy tác giả, GPU nhanh hơn CPU một luồng hơn một bậc độ lớn — khoảng 12 lần — cho phép suy luận này, kể cả thời gian chép dữ liệu.

### 5. Kiến trúc chung của phần mềm GPU bằng Rust

{{fig:ch31-kien-truc}}

Từ những dự án trên và từ ví dụ của chương, có năm nguyên tắc:

1. **Mọi kernel có một bản CPU tham chiếu**, và một test so sánh tự động. Bản CPU viết đơn giản, dễ đọc, dễ tin — nó là "đáp án". Đây là cửa kiểm tra thứ hai của chương 13, áp dụng cho GPU.
2. **Dữ liệu sống trên GPU càng lâu càng tốt.** Chép về CPU chỉ ở cuối cùng.
3. **Gộp việc.** Batch dữ liệu, gộp nhiều dispatch vào một lần submit, để giảm chi phí cố định của mỗi lần nói chuyện với GPU.
4. **Trừu tượng hóa backend** — qua wgpu hoặc CubeCL — nếu cần chạy trên GPU của nhiều nhà sản xuất.
5. **Đo bằng timestamp query của GPU**, không chỉ bằng đồng hồ CPU, để biết chính xác thời gian nằm ở đâu: chép dữ liệu, chờ đợi, hay tính toán.

## Góc chuyên sâu: GPUI vẽ chữ thế nào

Chữ là phần khó nhất khi vẽ giao diện bằng GPU. Một màn hình trình soạn thảo có thể chứa hàng nghìn ký tự, mỗi ký tự là một hình dạng phức tạp với những đường cong, và phải được vẽ sắc nét ở mọi cỡ chữ.

Cách GPUI làm — và cũng là cách của nhiều engine khác — là chia việc theo thế mạnh của mỗi bên. Mỗi ký tự (*glyph*) được rasterize thành ảnh **một lần duy nhất** trên CPU, bằng thư viện font của hệ điều hành, rồi lưu vào một *texture atlas* — một tấm ảnh lớn trên GPU chứa mọi ký tự đã dùng. Từ đó, mỗi khung hình, CPU chỉ cần gửi một danh sách gọn: vị trí, mã glyph, màu. Một shader duy nhất vẽ hàng nghìn hình chữ nhật có dán texture trong **một lần gọi vẽ** — kỹ thuật gọi là *instancing*.

{{fig:ch31-atlas}}

CPU làm việc bố cục — quyết định chữ nào ở đâu. GPU làm việc pixel — tô màu hàng triệu điểm ảnh. Đây chính là tư duy của ví dụ MLP: chuẩn bị dữ liệu gọn trên CPU, giao một khối việc lớn cho GPU, và đừng chép qua lại.

:::thuc-te Khi GPU không có mặt
Driver có thể treo, card có thể hỏng, máy ảo mới có thể không có GPU. Dịch vụ thanh toán thì không được dừng. `Gpu::new()` trong ví dụ trả về `Option` vì lý do đó: không có GPU là một *trạng thái bình thường*, có kiểu riêng, chứ không phải một panic. Bản CPU tham chiếu, vốn viết ra để test, lúc này có thêm một công việc thứ hai: làm phương án dự phòng, với lô nhỏ hơn.
:::

## Lỗi thường gặp

- **Đọc kết quả trung gian về CPU "để debug" rồi quên bỏ.** Chậm hàng chục lần, và không ai hiểu vì sao.
- **Batch quá nhỏ.** GPU rảnh phần lớn thời gian.
- **So sánh kết quả GPU và CPU bằng `==` cho số thực.** Test thất bại ngẫu nhiên. So sánh với sai số cho phép, hoặc theo kết quả nghiệp vụ.
- **Tự viết framework khi Burn hoặc Candle đã đủ.** Chỉ tự viết kernel cho những phép tính đặc thù mà framework chưa có.

## Bài tập

1. Thêm lớp thứ ba và hàm softmax — tính trên GPU bằng một kernel riêng — cho `gpu_mlp`.
2. Đo thời gian khi chép `hidden` về CPU rồi đẩy lại lên GPU giữa hai lớp. So sánh với bản giữ dữ liệu trên GPU.
3. Viết lại ví dụ bằng Burn (backend wgpu) hoặc Candle. So sánh số dòng code và tốc độ.
4. Đọc bài "Leveraging Rust and the GPU to render user interfaces at 120 FPS", và vẽ lại sơ đồ pipeline vẽ của GPUI.
5. Thêm vào `gpu_mlp` một báo cáo những mẫu có điểm số nằm trong khoảng 0,01 quanh ngưỡng quyết định — những mẫu "đáng ngờ" cần con người xem xét nếu GPU và CPU bất đồng.

## Lời giải tham khảo

Kernel softmax, mỗi invocation lo trọn một mẫu:

{{code:chapter-31/src/shaders/softmax.wgsl}}

{{bin:chapter-31/loi_giai_ch31}}

{{out:chapter-31/loi_giai_ch31}}

{{fig:ch31-chep}}

- **Bài 1.** Trừ giá trị lớn nhất trước khi lấy `exp` không làm đổi kết quả, vì tử và mẫu cùng được chia cho một số. Nhưng nó giữ `exp` luôn trong khoảng từ 0 đến 1, không bao giờ tràn.
- **Bài 2.** Chậm hơn hai lần, dù GPU tích hợp không phải đi qua PCIe. Phần lớn chi phí là *chờ*: mỗi lần đọc về là một lần CPU và GPU phải dừng lại đợi nhau.
- **Bài 4.** So sơ đồ của bạn với hình 31.1.
- **Bài 5.** Trọng số ở đây là số giả ngẫu nhiên nên mô hình rất "lưỡng lự": 1002 mẫu nằm sát ngưỡng. Mô hình đã huấn luyện thường có ít hơn nhiều. Điều đáng giá là dòng `assert_eq!(khac_ngoai_vung, 0)`: test không đòi GPU và CPU luôn đồng ý, mà đòi *mọi bất đồng phải nằm trong vùng đã biết là mong manh*.

## Tóm tắt

- Zed (giao diện 120 FPS), Burn và Candle (học máy), Asahi, Nova và Tyr (driver) dùng GPU trực tiếp từ Rust để giải những bài toán mà kiến trúc cũ không đáp ứng được.
- Mẫu cốt lõi: nạp trọng số một lần, giữ dữ liệu trên GPU giữa các bước, gộp việc thành lô lớn, và kiểm chứng với bản CPU tham chiếu.
- Kiểm chứng số thực theo ý nghĩa nghiệp vụ — cùng quyết định — chứ không theo từng bit.
- Rust làm phía host an toàn và tất định; kernel viết bằng WGSL, CUDA, hoặc ngày càng nhiều, bằng chính Rust.

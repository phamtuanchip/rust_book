---
chapter: 21
title: "Hiệu năng: đo, hiểu phần cứng, SIMD"
part: 3
code: code/chapter-21
summary: "Không có gì chạy trong 0 ms. Cách đo cho đúng, và vì sao cùng một phép cộng có thể chậm hơn mười lăm lần chỉ vì đi sai hướng."
---

# Chương 21. Hiệu năng: đo, hiểu phần cứng, SIMD

## Mục tiêu

"Rust nhanh" là câu được nhắc nhiều nhất về ngôn ngữ này, và cũng là câu dễ hiểu sai nhất. Rust không làm cho mọi chương trình tự động nhanh. Điều Rust cho bạn là *khả năng* viết code nhanh ngang C, mà không phải đánh đổi an toàn, và không có chi phí ẩn sau bộ thu gom rác hay một runtime lớn. Biến khả năng đó thành hiện thực vẫn là việc của bạn. Đọc xong chương này, bạn sẽ:

- đo hiệu năng đúng cách: `black_box`, làm nóng, benchmark thống kê, profiler;
- hiểu ba nguồn chậm phổ biến nhất trên CPU hiện đại: cache, nhánh và cấp phát bộ nhớ;
- vector hóa phép tính số thực bằng `algebraic_add` (**Rust 1.98**), và viết SIMD tường minh qua `std::arch` với phát hiện tính năng CPU lúc chạy;
- biết các nút vặn khi build: profile release, LTO, `codegen-units`, PGO, `target-cpu`.

Chương này còn là chiếc cầu sang Phần 5. Tư duy bạn học ở đây — **dữ liệu nằm liên tục, cùng một phép tính áp dụng cho nhiều phần tử một lúc** — sẽ quay lại ở quy mô hàng nghìn luồng trên GPU.

## Câu chuyện: 0,000 mili giây

Sau khi dịch vụ trạng thái chạy ổn định, anh Tùng ở nhóm dữ liệu nhờ Minh viết một hàm tính tổng điểm rủi ro cho mỗi lô giao dịch — một vòng lặp cộng vài triệu số thực. Bản Python của anh Tùng mất gần nửa giây. Minh viết lại bằng Rust, chạy benchmark, và gửi kết quả vào nhóm chat với ba dấu chấm than:

> Bản AVX2: **0,000 ms**!!!

Chị Lan trả lời sau đúng mười giây:

> Không có gì chạy trong 0 ms. Em đang đo sai.

Chị đúng. Trình biên dịch LLVM nhận ra rằng hàm được gọi với cùng một mảng đầu vào trong mỗi lần lặp của vòng đo, nên kết quả luôn giống nhau. Nó tính kết quả *một lần*, đưa phép tính ra ngoài vòng lặp, và vòng đo chỉ còn đo... không gì cả. Sửa bằng một dòng — bọc đầu vào trong `std::hint::black_box` — con số trở về 0,64 ms. Vẫn nhanh hơn bản Python hàng trăm lần, nhưng giờ là một con số thật.

Bài học đầu tiên của chương này, và có lẽ là quan trọng nhất: **một kết quả nhanh bất thường thường có nghĩa là bạn đang đo sai**. Đây cũng là bài học mà ví dụ trong sách từng mắc phải trong phiên bản nháp đầu tiên.

## Kiến thức

{{fig:ch21-quy-trinh}}

### 1. Ví dụ

{{bin:chapter-21/hieu_nang}}

{{out:chapter-21/hieu_nang}}

Ví dụ đo hai nhóm thí nghiệm trên máy của tác giả (một laptop Windows 11 với 8 luồng CPU và GPU Intel Iris Xe): cộng một mảng một triệu số `f32` theo ba cách, và duyệt một ma trận 2048 × 2048 theo hai thứ tự. Số trên máy bạn sẽ khác, nhưng tỷ lệ giữa chúng thường tương tự.

### 2. Đo cho đúng

**Luôn build `--release`.** Bản debug không tối ưu gì cả và có thể chậm hơn từ mười đến một trăm lần. Đo bản debug là vô nghĩa, và là lỗi phổ biến nhất của người mới khi so sánh Rust với ngôn ngữ khác.

**`std::hint::black_box`.** Hàm này nói với trình biên dịch: "hãy giả vờ như không biết gì về giá trị này". Bọc đầu vào trong `black_box` ngăn trình biên dịch tính trước kết quả; bọc kết quả trong `black_box` ngăn nó loại bỏ phép tính vì "kết quả không được dùng". Câu chuyện 0,000 ms của Minh là đúng chuyện đã xảy ra với phiên bản đầu tiên của ví dụ này.

**Làm nóng và lặp lại.** Lần chạy đầu tiên thường chậm hơn: dữ liệu chưa nằm trong cache, bộ dự đoán nhánh chưa học được mẫu, CPU có thể chưa tăng tần số. Hãy chạy vài lần để làm nóng, rồi đo nhiều lần và lấy trung vị — trung vị ít bị ảnh hưởng bởi những lần bất thường do hệ điều hành chen ngang. Trong dự án thật, đừng tự viết vòng đo: dùng `criterion` hoặc `divan`, chúng xử lý những chi tiết này và còn cho biết sự khác biệt giữa hai phiên bản có ý nghĩa thống kê hay không.

**Profiler.** Benchmark cho biết *bao lâu*; profiler cho biết *ở đâu*. Trên Linux, `perf` kết hợp với `cargo flamegraph` cho một biểu đồ ngọn lửa trực quan. Trên macOS có Instruments; trên Windows có Windows Performance Analyzer, VTune hay Superluminal; và `samply` chạy được trên cả ba. Quy tắc vàng: **không tối ưu gì cho đến khi profiler chỉ cho bạn chỗ cần tối ưu**. Trực giác của lập trình viên về nút thắt sai nhiều hơn đúng.

### 3. Vector hóa số thực với `algebraic_add` (Rust 1.98)

Dòng đầu tiên của output — 3,9 ms để cộng một triệu số — là chậm một cách đáng ngạc nhiên với một CPU có thể thực hiện hàng tỷ phép tính mỗi giây. Lý do nằm ở một chi tiết của chuẩn số thực IEEE 754.

Phép cộng số thực **không có tính kết hợp**. `(a + b) + c` có thể cho kết quả khác `a + (b + c)`, vì mỗi phép cộng làm tròn kết quả theo một cách khác nhau. Điều đó nghĩa là trình biên dịch **không được phép** sắp xếp lại vòng lặp cộng của bạn. Nó không thể chia mảng thành tám dòng con, cộng song song bằng lệnh SIMD, rồi gộp tám tổng con lại — vì làm thế sẽ thay đổi kết quả, dù chỉ ở chữ số cuối cùng. Kết quả là `tong_thuong` cộng tuần tự từng số một, mỗi phép cộng phải đợi phép trước hoàn thành.

Rust **1.98** ổn định `f32::algebraic_add`, cùng các anh em `algebraic_sub`, `algebraic_mul`, `algebraic_div` và `algebraic_rem`. Những hàm này nói với trình biên dịch: "với phép tính *này*, tôi cho phép bạn sắp xếp lại theo luật đại số". LLVM lập tức vector hóa vòng lặp, và output cho thấy nó nhanh hơn khoảng 4,7 lần.

{{fig:ch21-simd}}

{{fig:ch21-do}}

Cái giá là kết quả lệch nhau ở chữ số thứ bảy: `1980000.0` so với `1979962.2`. Không có cái nào "đúng" hơn tuyệt đối — cả hai đều là xấp xỉ của tổng thực, theo hai thứ tự cộng khác nhau. (Thật ra, cộng theo nhiều dòng song song thường *chính xác hơn* cộng tuần tự, vì các tổng con nhỏ hơn và ít mất chữ số hơn khi cộng số nhỏ vào số lớn.)

Điểm quan trọng là đánh đổi này **có chủ đích và có phạm vi hẹp**: chỉ những phép tính được đánh dấu mới được sắp xếp lại. So sánh với cờ `-ffast-math` của C và C++, vốn áp dụng cho *toàn bộ* file — bao gồm cả những chỗ mà kết quả chính xác là bắt buộc, như tính toán tài chính. Với điểm rủi ro của anh Tùng, sai số ở chữ số thứ bảy không quan trọng. Với số dư tài khoản, nó quan trọng tuyệt đối — và đó là lý do nhóm của Minh không bao giờ dùng số thực cho tiền.

### 4. SIMD tường minh với `std::arch`

Khi trình biên dịch không tự vector hóa được, bạn có thể tự làm bằng *intrinsic* — những hàm tương ứng một-một với lệnh máy cụ thể.

Module `std::arch::x86_64` chứa intrinsic của Intel và AMD. `_mm256_add_ps` cộng tám số `f32` trong một lệnh AVX duy nhất. Tương tự, `std::arch::aarch64` có intrinsic NEON cho chip ARM (điện thoại, Apple Silicon, máy chủ Graviton), và `std::arch::wasm32` có `simd128` cho WebAssembly.

**Phát hiện CPU lúc chạy.** Không phải CPU nào cũng có AVX2. Một hàm được đánh dấu `#[target_feature(enable = "avx2")]` được phép dùng lệnh AVX2, và gọi nó trên CPU không hỗ trợ sẽ crash với lỗi *illegal instruction*. Vì vậy, gọi một hàm như vậy là `unsafe`, trừ khi trình biên dịch biết chắc CPU hỗ trợ. Mẫu chuẩn là:

```rust
if is_x86_feature_detected!("avx2") {
    unsafe { tong_avx2(xs) }     // SAFETY: vừa kiểm tra CPU có AVX2
} else {
    tong_thuong(xs)
}
```

Đây gọi là **runtime dispatch**: một file nhị phân duy nhất chạy trên mọi CPU x86-64, và tự dùng lệnh tốt nhất có sẵn trên máy đang chạy. Macro `is_x86_feature_detected!` lưu kết quả kiểm tra vào cache, nên chi phí chỉ phải trả một lần.

**`as_chunks::<8>()`** chia một slice thành các mảng `[f32; 8]` có kích thước cố định, cộng với phần dư không đủ tám phần tử ở cuối. Tám số `f32` vừa khít một thanh ghi AVX 256 bit — trình biên dịch biết điều này lúc biên dịch và không cần kiểm tra biên trong vòng lặp.

Bản AVX2 tường minh nhanh hơn bản `algebraic_add` thêm một chút (0,64 ms so với 0,84 ms), vì nó dùng nhiều thanh ghi tích lũy hơn. Nhưng nó cũng dài hơn, khó đọc hơn, và chỉ chạy trên x86. Trong thực tế, hãy thử `algebraic_add` trước.

**SIMD di động.** Module `std::simd` — cho phép viết code SIMD một lần và chạy trên mọi kiến trúc — vẫn chỉ có trên nightly. Trên stable, crate `wide` và `pulp` cung cấp những abstraction tương tự.

### 5. Cache: người hùng thầm lặng

Hai dòng cuối của output là thí nghiệm đáng kinh ngạc nhất: cùng một ma trận, cùng một số phép cộng, nhưng duyệt theo cột **chậm hơn khoảng 15 lần** so với duyệt theo hàng.

Lý do nằm ở cách CPU đọc bộ nhớ. CPU không bao giờ đọc một byte đơn lẻ từ RAM; nó đọc cả một **cache line** 64 byte. Ma trận 2048 × 2048 số `u32` được lưu theo hàng — các phần tử của một hàng nằm liền nhau. Khi duyệt theo hàng, mỗi lần nạp một cache line, CPU có ngay 16 phần tử tiếp theo cần dùng. Bộ nạp trước (*prefetcher*) của CPU còn đoán được bạn sẽ cần cache line tiếp theo và nạp sẵn.

Khi duyệt theo cột, mỗi phần tử tiếp theo cách phần tử trước 2048 × 4 = 8 KB. Mỗi lần đọc là một cache line mới — và chỉ một trong 16 phần tử của nó được dùng. Ma trận 16 MB lớn hơn cache của CPU, nên khi quay lại cột tiếp theo, những cache line cũ đã bị đẩy ra. Gần như mọi lần đọc đều là một *cache miss*, phải đi tới RAM — chậm hơn cache L1 khoảng một trăm lần.

{{fig:ch21-cache}}

Quy tắc rút ra: **dữ liệu được dùng cùng nhau nên nằm cạnh nhau trong bộ nhớ**. Đây là tinh thần của *data-oriented design*. Nếu bạn có một `Vec<GiaoDich>` với hai mươi trường, nhưng vòng lặp nóng chỉ đọc trường `so_tien`, hãy cân nhắc tách thành "struct của các Vec" — một `Vec<i64>` chứa riêng mọi số tiền — để mỗi cache line chứa toàn số tiền thay vì một số tiền và mười chín trường không cần. Thư viện Polars và Apache Arrow xây dựng toàn bộ trên nguyên tắc này.

{{fig:ch21-bo-cuc}}

Rust giúp bạn ở đây theo một cách tinh tế: vì không có bộ thu gom rác và mọi giá trị đều có thể nằm trực tiếp trong mảng (không phải con trỏ tới đối tượng trên heap như Java hay Python), bạn có toàn quyền kiểm soát bố cục bộ nhớ.

:::nho Những con số nên thuộc lòng
Đây là *bậc độ lớn*, không phải con số chính xác: đọc cache L1 khoảng 1 ns, đọc RAM khoảng 100 ns, đọc ngẫu nhiên trên SSD khoảng 100 micro giây, một vòng mạng trong cùng trung tâm dữ liệu khoảng nửa mili giây. Một lần chờ mạng đổi được hàng trăm nghìn lần đọc cache. Vì thế trong dịch vụ web, bớt một truy vấn thường đáng giá hơn mọi trò SIMD.
:::

### 6. Các nút vặn khi build

```toml
[profile.release]
lto = "fat"            # tối ưu xuyên crate lúc liên kết
codegen-units = 1      # ít đơn vị biên dịch hơn → tối ưu tốt hơn, build chậm hơn
panic = "abort"        # bỏ cơ chế tháo stack → binary nhỏ hơn
```

- **LTO** (*link-time optimization*) cho phép trình biên dịch tối ưu xuyên qua ranh giới giữa các crate — ví dụ inline một hàm nhỏ từ thư viện vào code của bạn. Thường thêm vài phần trăm hiệu năng, đổi lại thời gian build lâu hơn đáng kể.
- **`-C target-cpu=native`** (qua biến môi trường `RUSTFLAGS`) cho phép dùng mọi lệnh mà CPU của máy *hiện tại* hỗ trợ. Rất tốt cho chương trình chạy trên chính máy build. Nguy hiểm cho binary phát hành rộng rãi.
- **PGO** (*profile-guided optimization*) qua công cụ `cargo-pgo`: build một phiên bản có đo đạc, chạy nó với tải thật để thu thập hồ sơ về nhánh nào hay được đi, rồi build lại với hồ sơ đó. Với chương trình nhiều nhánh như trình biên dịch hay máy chủ, PGO thường cho thêm từ 10 đến 20 phần trăm. Chính trình biên dịch `rustc` được phát hành với PGO.
- **`core::hint::cold_path()`** (Rust 1.95) đánh dấu một nhánh là hiếm khi được đi, như nhánh xử lý lỗi. Trình biên dịch sẽ đặt code của nhánh đó xa đường nóng, giữ cho đường nóng gọn trong cache lệnh.

## Góc chuyên sâu: kiểm tra biên có làm chậm không?

Người chuyển từ C sang thường lo lắng: `xs[i]` trong Rust kiểm tra `i < len` mỗi lần — chắc là chậm? Trong thực tế, chi phí này nhỏ hơn bạn nghĩ nhiều, vì ba lý do:

- **Iterator không có kiểm tra biên.** `for x in &xs` hay `xs.iter().sum()` không bao giờ cần kiểm tra, vì iterator biết chính xác nó đang ở đâu. Đây là lý do code Rust thành ngữ dùng iterator thay vì chỉ số.
- **LLVM loại bỏ kiểm tra khi chứng minh được.** Trong `for i in 0..xs.len() { xs[i] }`, trình biên dịch biết `i < xs.len()` và bỏ kiểm tra.
- **Bạn có thể giúp nó.** Nếu vòng lặp dùng chỉ số tới `n`, viết `let xs = &xs[..n];` một lần trước vòng lặp, hoặc `assert!(n <= xs.len())` ở đầu hàm. Một lần kiểm tra ở đầu thay cho một triệu lần trong vòng lặp.

Và ngay cả khi kiểm tra không bị loại bỏ, nó là một phép so sánh và một nhánh gần như không bao giờ được đi — CPU dự đoán đúng gần như một trăm phần trăm. Chỉ dùng `get_unchecked` khi profiler chỉ rõ kiểm tra biên là nút thắt, và các cách trên không đủ. Trong thực tế, trường hợp như vậy hiếm gặp hơn nhiều so với lo lắng ban đầu của người mới.

## Lỗi thường gặp

- **Đo bản debug, đo một lần, quên `black_box`.** Ba cách chắc chắn để có con số sai.
- **Tối ưu trước khi đo.** Hoặc tối ưu phần chỉ chiếm hai phần trăm thời gian chạy.
- **Dùng `-C target-cpu=native` cho binary phát hành.** Người dùng có CPU cũ hơn sẽ gặp crash *illegal instruction*.
- **Cấp phát trong vòng lặp nóng.** `format!`, `to_string`, hay `collect` vào một `Vec` tạm trong mỗi lần lặp. Hãy tái sử dụng buffer: tạo một lần bên ngoài, `clear()` bên trong.
- **Dùng số thực cho tiền.** Không liên quan trực tiếp đến hiệu năng, nhưng đáng nhắc lại mỗi khi nói về số thực.

## Bài tập

1. Thêm phiên bản `tong_algebraic` dùng `f64`. So sánh tốc độ và sai số với bản `f32`.
2. Viết phiên bản NEON của `tong_avx2` cho `aarch64`, dùng `#[cfg(target_arch = "aarch64")]`.
3. Viết lại phép duyệt theo cột bằng cách chia khối (*tiling*) 64 × 64, và đo lại. Khoảng cách với duyệt theo hàng còn bao nhiêu?
4. Dùng `cargo flamegraph` hoặc `samply` cho chương trình `mini_linter` ở chương 26. Tìm hàm tốn thời gian nhất.
5. Viết lại ví dụ đo bằng `criterion` và so sánh kết quả với vòng đo tự viết.

## Lời giải tham khảo

{{bin:chapter-21/loi_giai_ch21}}

{{out:chapter-21/loi_giai_ch21}}

- **Bài 1.** Với `f64`, vector hóa vẫn có lợi nhưng ít hơn, vì mỗi thanh ghi AVX chỉ chứa bốn số thay vì tám. Đổi lại, sai lệch giữa hai thứ tự cộng nhỏ hơn hẳn.
- **Bài 3.** Vẫn đi theo cột, nhưng trong từng khối 64 × 64. Khối vừa trong cache L1, nên mỗi cache line được dùng hết trước khi bị đẩy ra. Phần lớn khoảng cách biến mất mà không đổi phép tính nào. Các thư viện nhân ma trận đều dựa vào kỹ thuật này.

Số đo thay đổi theo máy và theo việc máy đang bận gì. Khi chạy lại ví dụ của chương trong lúc máy bận, tác giả từng thấy ba phép đo cộng số thực chậm đi hơn hai lần, trong khi phép duyệt theo cột gần như không đổi. Đó là lý do phải đo nhiều lần trên một máy rảnh, và chỉ so những con số lấy trong cùng một lần chạy.

## Tóm tắt

- Đo đúng trước, tối ưu sau. `--release`, `black_box`, làm nóng và benchmark thống kê là bắt buộc. Kết quả nhanh bất thường thường là đo sai.
- Cache và vector hóa quyết định phần lớn hiệu năng tính toán. Dữ liệu dùng cùng nhau nên nằm cạnh nhau.
- `algebraic_add` (1.98) mở khóa vector hóa số thực một cách có kiểm soát, với phạm vi hẹp hơn nhiều so với `-ffast-math`.
- `std::arch` cùng phát hiện CPU lúc chạy cho phép viết SIMD tường minh mà vẫn chạy trên mọi máy.
- LTO, PGO và `target-cpu` là những nút vặn cuối cùng — chỉ dùng sau khi thuật toán và bố cục dữ liệu đã đúng.

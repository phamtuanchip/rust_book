---
chapter: 27
title: "Song song dữ liệu trên CPU với Rayon"
part: 4
code: code/chapter-27
summary: "Đổi iter() thành par_iter(), và tám nhân cùng làm việc. Rayon cân bằng tải thế nào, và khi nào thêm nhân không giúp gì nữa."
---

# Chương 27. Song song dữ liệu trên CPU với Rayon

## Mục tiêu

Chương 15 dạy bạn đồng thời với luồng, channel và khóa — những công cụ mạnh nhưng thấp tầng. Chương 26 đã cho bạn thấy thoáng qua một cách khác: đổi `iter()` thành `par_iter()`, và vòng lặp tự chạy trên mọi nhân. Chương này đi sâu vào cách đó, và vào giới hạn của nó. Đọc xong, bạn sẽ:

- dùng thư viện Rayon: `par_iter`, `into_par_iter`, `join`, `par_sort_unstable`;
- hiểu *work stealing*, và vì sao Rayon cân bằng tải tốt ngay cả khi công việc rất không đều;
- hiểu vì sao hệ kiểu của Rust làm cho song song hóa an toàn, khác hẳn OpenMP trong C/C++;
- nhận biết giới hạn của song song trên CPU — định luật Amdahl, băng thông bộ nhớ — và vì sao chúng dẫn ta tới GPU ở Phần 5.

## Câu chuyện: tám nhân, một nhân làm việc

Mỗi đêm, hệ thống chống gian lận của công ty chạy một tác vụ tính lại điểm rủi ro cho toàn bộ giao dịch trong ngày — khoảng hai triệu giao dịch, mỗi giao dịch qua vài chục quy tắc và một mô hình thống kê nhỏ. Bản Python của anh Tùng mất gần bốn mươi phút. Máy chủ chạy nó có tám nhân CPU. Anh Tùng mở công cụ giám sát và thấy đúng một nhân chạy ở 100%; bảy nhân còn lại gần như rảnh rỗi.

— GIL, — Minh nói, khi anh Tùng cho xem biểu đồ. — Python chỉ cho một luồng chạy code Python tại một thời điểm. Anh có thể dùng `multiprocessing`, nhưng phải sao chép dữ liệu sang từng tiến trình con.

Anh Tùng đã thử `multiprocessing`. Nó nhanh hơn — khoảng ba lần — nhưng dùng gấp tám lần bộ nhớ, và thỉnh thoảng một tiến trình con chết mà không báo lỗi rõ ràng.

Minh viết lại phần tính điểm bằng Rust, dùng lại thư viện quy tắc từ chương 17, và gói thành module Python bằng PyO3 (chương 20) để anh Tùng vẫn gọi được từ notebook quen thuộc. Bản Rust tuần tự mất khoảng hai phút. Rồi Minh đổi đúng một dòng — `giao_dich.iter()` thành `giao_dich.par_iter()` — và thời gian giảm xuống dưới hai mươi giây. Cả tám nhân đều chạy hết công suất trên biểu đồ.

— Chỉ một dòng thôi à? — anh Tùng hỏi.

— Một dòng, — Minh trả lời. — Và nếu em viết sai — nếu hàm tính điểm vô tình ghi vào một biến dùng chung — thì dòng đó không biên dịch được.

Mozilla đã khám phá ra điều tương tự, ở quy mô lớn hơn nhiều, gần một thập kỷ trước.

## Kiến thức

### 1. Stylo: song song hóa thứ mà C++ không làm được

Năm 2017, Firefox Quantum ra mắt với **Stylo** — bộ máy tính toán CSS mới viết bằng Rust. Mỗi khi trang web thay đổi, trình duyệt phải tính lại style cho hàng nghìn, có khi hàng chục nghìn phần tử trong cây DOM. Đây là một trong những phần tốn thời gian nhất của việc hiển thị trang web, và về mặt lý thuyết nó có thể song song hóa: style của các nhánh cây khác nhau phần lớn độc lập với nhau.

Mozilla đã thử song song hóa phần này trong C++ — và không thành công. Không phải vì kỹ sư của họ không giỏi, mà vì đồng thời an toàn trong một codebase C++ khổng lồ, với vô số chỗ chia sẻ trạng thái ngầm, là cực kỳ khó để làm đúng và còn khó hơn để giữ đúng qua thời gian. Stylo dùng **Rayon** — một thư viện do chính người trong cộng đồng Rust và Mozilla viết — cùng hệ kiểu của Rust để đảm bảo các luồng không đua dữ liệu. Câu chuyện này thường được nhắc tới như minh chứng đầu tiên cho *fearless concurrency* — "đồng thời không sợ hãi" — ở quy mô một sản phẩm có hàng trăm triệu người dùng.

### 2. Ví dụ

{{bin:chapter-27/rayon_demo}}

{{out:chapter-27/rayon_demo}}

Ví dụ có ba phần.

**Tập Mandelbrot.** Với mỗi điểm ảnh, ta lặp một công thức đơn giản tối đa 500 lần để xem điểm có "thoát" ra ngoài hay không. Mỗi điểm ảnh hoàn toàn độc lập với các điểm khác — bài toán song song lý tưởng. Nhưng có một chi tiết: chi phí **rất không đều**. Điểm nằm trong tập (ký tự `#` trong hình ASCII) phải lặp đủ 500 lần; điểm ở xa thoát ra sau vài vòng. Nếu chia ảnh thành tám dải bằng nhau cho tám luồng, luồng nhận dải giữa — nơi có nhiều điểm thuộc tập — sẽ làm việc lâu hơn nhiều so với luồng nhận dải trên cùng.

Thế mà chỉ cần đổi `(0..n).map(diem)` thành `(0..n).into_par_iter().map(diem)`, ta được tăng tốc 6,6 lần trên tám luồng logic. Gần như tối đa có thể. Mục 3 dưới đây sẽ giải thích vì sao Rayon làm được điều đó.

**`rayon::join(a, b)`** nhận hai closure và chạy chúng *có thể* song song. "Có thể" là từ quan trọng: nếu có luồng rảnh, nó sẽ lấy `b` để chạy; nếu mọi luồng đều bận, `b` được chạy tuần tự sau `a` trên chính luồng hiện tại — không tạo luồng mới nào. Đây là nền tảng *fork-join* cho các thuật toán chia để trị: quicksort, merge sort, duyệt cây. Ví dụ dùng `join` để tính tổng một dãy số bằng cách chia đôi đệ quy.

**`par_sort_unstable`** sắp xếp song song năm triệu số trong khoảng 28 ms.

### 3. Work stealing: bí mật của Rayon

Rayon có một thread pool cố định — mặc định bằng số luồng logic của CPU. Điều quan trọng là cách công việc được phân phối.

Mỗi luồng có một **hàng đợi hai đầu** (*deque*) công việc riêng. Khi một luồng chia việc — ví dụ `join` chia đôi một khoảng — nó đẩy một nửa vào đầu deque của chính nó, và tự làm nửa còn lại. Khi xong việc, nó lấy việc tiếp theo từ chính deque của mình. Và khi deque của nó trống, nó không ngồi chờ: nó đi **trộm** việc từ *đầu kia* deque của một luồng khác.

Với Mandelbrot, điều đó có nghĩa là: luồng nhận phần dễ làm xong sớm, rồi đi trộm bớt việc từ luồng đang vật lộn với phần khó. Tải được cân bằng tự động, theo thời gian thực, mà bạn không phải chia khối bằng tay hay đoán trước phần nào nặng.

{{fig:ch27-trom}}

Vì sao trộm từ đầu *kia*? Vì các việc ở đầu kia là những việc được chia ra sớm nhất — tức là những khối lớn nhất. Một lần trộm lấy được nhiều việc, nên số lần trộm ít, và chi phí đồng bộ thấp.

### 4. Vì sao an toàn

`par_iter().map(f)` yêu cầu closure `f` phải thỏa mãn `Fn + Send + Sync`:

- **`Fn`** (không phải `FnMut`): closure không được sửa biến mà nó bắt từ bên ngoài. Nếu bạn viết `let mut dem = 0; xs.par_iter().for_each(|x| dem += x);`, trình biên dịch từ chối.
- **`Send + Sync`**: mọi thứ closure chạm tới đều phải an toàn khi dùng từ nhiều luồng.

Muốn tích lũy kết quả? Dùng `sum`, `reduce`, `collect` — chúng để mỗi luồng tích lũy cục bộ rồi gộp lại ở cuối. Hoặc dùng atomic nếu thật sự cần một bộ đếm chung.

So sánh với OpenMP trong C và C++: bạn đặt `#pragma omp parallel for` trước một vòng lặp, và vòng lặp chạy song song. Rất tiện. Nhưng nếu thân vòng lặp ghi vào một biến chung mà không đồng bộ, code vẫn biên dịch được — và cho kết quả sai một cách ngẫu nhiên, khác nhau mỗi lần chạy. Lỗi kiểu này có thể nằm im trong code nhiều năm.

Đó là khác biệt cốt lõi: trong Rust, song song hóa **sai** không biên dịch được. Trong C++, nó biên dịch được và chạy *gần như* đúng.

**Chọn phép gom kết quả nào?** Những mẫu dưới đây phủ phần lớn nhu cầu:

| Muốn gì | Viết |
|---|---|
| Biến đổi từng phần tử, giữ thứ tự | `.par_iter().map(f).collect::<Vec<_>>()` |
| Cộng, tìm lớn nhất | `.sum()`, `.max()` |
| Gom vào bảng băm | `.fold(HashMap::new, them_vao).reduce(HashMap::new, gop_hai_bang)` |
| Xử lý từng khối lớn của một mảng | `.par_chunks(4096)` |
| Sửa mảng tại chỗ | `.par_iter_mut().for_each(f)` |
| Dừng khi có lỗi | `.map(f).collect::<Result<Vec<_>, _>>()` |

Dòng "bảng băm" đáng đọc kỹ. `fold` của Rayon không trả về *một* kết quả mà trả về *mỗi khối một kết quả*; `reduce` sau đó gộp chúng từng đôi. Nó chính là mẫu "mỗi luồng một bảng riêng, gộp ở cuối" mà bạn đã viết bằng tay ở bài 1 chương 15.

### 5. Giới hạn của CPU

Với tác vụ chấm điểm rủi ro của anh Tùng, tám nhân CPU giảm thời gian từ hai phút xuống hai mươi giây. Tuyệt vời. Nhưng anh Khoa có một câu hỏi khác: hệ thống chống gian lận *thời gian thực* — chấm điểm mỗi giao dịch ngay khi nó xảy ra, với một mô hình mạng nơ-ron lớn hơn nhiều — cần dưới 10 ms cho mỗi lô. Tám nhân có đủ không?

Câu trả lời đến từ ba giới hạn cơ bản của CPU.

**Định luật Amdahl.** Nếu 10% chương trình phải chạy tuần tự — đọc dữ liệu, gộp kết quả, ghi ra — thì tăng tốc tối đa là 10 lần, dù bạn có bao nhiêu nhân đi nữa. Phần tuần tự trở thành nút thắt.

{{fig:ch27-amdahl}}

**Băng thông bộ nhớ.** Với những phép tính nhẹ trên dữ liệu lớn — cộng hai mảng, nhân vô hướng — CPU tính nhanh hơn nhiều so với tốc độ RAM có thể đưa dữ liệu tới. Thêm nhân không giúp gì; tất cả các nhân cùng chờ RAM.

**Số nhân.** CPU máy bàn có vài đến vài chục nhân; máy chủ có thể có hơn một trăm. Mỗi nhân xử lý SIMD 8 đến 16 số thực một lệnh (chương 21). Đó là vài trăm phép tính số thực song song — rất nhiều, nhưng vẫn có giới hạn.

Khi bài toán có dạng **cùng một phép tính, áp dụng cho hàng triệu phần tử độc lập** — xử lý ảnh, nhân ma trận, mô phỏng hạt, và đặc biệt là mạng nơ-ron — có một thiết bị khác được thiết kế riêng cho nó: một thiết bị có hàng nghìn làn tính toán, và băng thông bộ nhớ cao hơn CPU nhiều lần.

| | CPU (máy tác giả) | GPU tích hợp (máy tác giả) | GPU rời cao cấp |
|---|---|---|---|
| Luồng phần cứng | 8 | hàng trăm làn SIMD | hàng chục nghìn luồng đồng thời |
| Tối ưu cho | Độ trễ, nhánh phức tạp | Thông lượng | Thông lượng |
| Băng thông bộ nhớ | Dùng chung RAM hệ thống | Dùng chung RAM hệ thống | Bộ nhớ GDDR/HBM riêng, cao hơn nhiều |

Thiết bị đó là GPU. Phần 5 bắt đầu từ đây.

## Góc chuyên sâu: false sharing

Có một cái bẫy hiệu năng khiến chương trình song song chạy chậm hơn cả bản tuần tự, mà không có lỗi nào trong logic.

Hai luồng ghi vào hai biến *khác nhau* — không có data race, không có gì sai. Nhưng hai biến đó tình cờ nằm trên cùng một cache line 64 byte. Mỗi khi luồng A ghi vào biến của nó, nhân CPU của A phải giành quyền sở hữu độc quyền cả cache line; bản sao trong cache của nhân B bị vô hiệu hóa. Khi luồng B ghi, điều ngược lại xảy ra. Cache line liên tục nhảy qua lại giữa hai nhân, và chương trình chậm như thể hai luồng dùng chung một biến có khóa.

Ví dụ kinh điển: một `Vec<AtomicU64>` làm bộ đếm riêng cho mỗi luồng. Tám bộ đếm 8 byte nằm vừa khít trong một cache line 64 byte — và cả tám luồng tranh nhau nó.

{{fig:ch27-false-sharing}}

Cách sửa: đệm mỗi phần tử ra 64 hoặc 128 byte — bằng `#[repr(align(128))]` hoặc `crossbeam_utils::CachePadded` — để mỗi bộ đếm nằm trên cache line riêng. Hoặc tốt hơn: để mỗi luồng tích lũy vào biến cục bộ, rồi gộp lại ở cuối. Đó chính xác là điều `reduce` của Rayon làm.

## Lỗi thường gặp

- **`par_iter` trên tập nhỏ với phép tính nhẹ.** Vài nghìn phần tử, mỗi phần tử một phép cộng — chi phí lập lịch lớn hơn công việc, và bản song song chậm hơn bản tuần tự. Đo trước; dùng `with_min_len` để gom phần tử thành khối lớn hơn.
- **Gọi Rayon bên trong task async.** Tính toán của Rayon chặn luồng worker của Tokio (chương 16). Dùng `spawn_blocking`, hoặc `rayon::spawn` kết hợp với channel để trả kết quả về.
- **Kỳ vọng tăng tốc tuyến tính khi bị giới hạn băng thông bộ nhớ.** Tám nhân cùng chờ RAM không nhanh hơn một nhân chờ RAM.

## Bài tập

1. Viết quicksort song song bằng `rayon::join`, và so sánh với `par_sort_unstable`.
2. Lưu ảnh Mandelbrot ra file PPM (một định dạng ảnh dạng văn bản rất đơn giản), tô màu theo số vòng lặp.
3. Đo `par_iter().map(|x| x + 1).sum()` trên một trăm triệu phần tử với 1, 2, 4 và 8 luồng (đặt biến môi trường `RAYON_NUM_THREADS`). Vẽ biểu đồ, và giải thích vì sao tăng tốc không tuyến tính.
4. Tạo false sharing có chủ ý với `Vec<AtomicU64>`, rồi sửa bằng `CachePadded`. Đo chênh lệch.

## Lời giải tham khảo

{{bin:chapter-27/loi_giai_ch27}}

{{out:chapter-27/loi_giai_ch27}}

- **Bài 1.** `split_at_mut` (chương 19) là chìa khóa: hai nửa không giao nhau nên hai closure cùng giữ `&mut` được. Ngưỡng 5 000 tránh việc chia tới tận những mảng vài phần tử. Bước phân hoạch đầu tiên chạm vào toàn bộ mảng mà chỉ chạy trên một luồng: đó là phần tuần tự trong định luật Amdahl, và là một lý do bản tự viết vẫn thua `par_sort_unstable`.
- **Bài 3.** Phép cộng quá nhẹ so với việc đọc dữ liệu, nên từ một số luồng nào đó các nhân cùng chờ RAM và đường cong đi ngang.
- **Bài 4.** Không đổi một dòng logic nào, chỉ thêm `#[repr(align(128))]`, chương trình nhanh lên khoảng sáu lần trong lần chạy này.

## Tóm tắt

- Rayon biến vòng lặp tuần tự thành song song bằng một dòng code, với work stealing tự cân bằng tải ngay cả khi công việc rất không đều.
- Hệ kiểu bảo đảm closure song song không gây data race — song song hóa sai thì không biên dịch được, khác hẳn OpenMP.
- Firefox Stylo là minh chứng đầu tiên cho *fearless concurrency* ở quy mô sản phẩm lớn.
- Song song trên CPU bị giới hạn bởi số nhân, định luật Amdahl và băng thông bộ nhớ. Với bài toán "cùng phép tính trên hàng triệu phần tử", GPU là bước tiếp theo.

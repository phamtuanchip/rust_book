---
chapter: 25
title: "Hệ điều hành và hạ tầng: Linux, Windows, Android, Firecracker, fish"
part: 4
code: code/chapter-25
summary: "Nhân Linux chỉ nói một ngôn ngữ suốt ba mươi năm. Cách Rust bước vào, và cách thay ruột một hệ thống mà giữ nguyên vỏ."
---

# Chương 25. Hệ điều hành và hạ tầng: Linux, Windows, Android, Firecracker, fish

## Mục tiêu

Nếu có một nơi mà C từng được coi là bất khả xâm phạm, đó là nhân hệ điều hành. Chương này kể câu chuyện Rust bước vào chính những pháo đài đó — Linux, Windows, Android, hypervisor của AWS — và rút ra những kỹ thuật cụ thể mà bạn có thể dùng cho hệ thống của mình. Đọc xong, bạn sẽ:

- hiểu vì sao Rust trở thành ngôn ngữ thứ hai, sau C, được chấp nhận vào nhân Linux, và cách Microsoft, Google, AWS đưa Rust vào phần cốt lõi của sản phẩm;
- nắm mẫu **thay thế dần** (*strangler fig*): giữ nguyên giao diện C, thay ruột bên trong bằng Rust;
- viết một API C-ABI cho đối tượng Rust, và một bộ phân tích dữ liệu không tin cậy không bao giờ đọc quá biên và không bao giờ panic.

## Câu chuyện: ba mươi năm và một ngôn ngữ thứ hai

Linus Torvalds bắt đầu viết nhân Linux năm 1991. Trong ba mươi năm sau đó, nhân chỉ chấp nhận đúng một ngôn ngữ — C — cùng với một ít assembly. Đã có những đề xuất đưa C++ vào, và Torvalds từ chối chúng với những lời lẽ nổi tiếng là không mấy nhẹ nhàng.

Tháng 12/2022, Linux 6.1 được phát hành với hạ tầng hỗ trợ Rust. Lần đầu tiên trong lịch sử, một ngôn ngữ thứ hai được đưa vào nhân.

Lý do không phải vì Rust đang thịnh hành. Lý do nằm ở một quan sát mà các nhà bảo trì nhân đã biết từ lâu: phần lớn lỗi bảo mật của nhân không nằm ở lõi — phần quản lý tiến trình, bộ nhớ, hệ thống file — mà nằm ở **driver**. Driver chiếm phần lớn mã nguồn nhân, được viết bởi hàng nghìn người khác nhau, cho hàng nghìn thiết bị khác nhau, và được review ít kỹ hơn lõi nhiều. Một lỗi bộ nhớ trong driver của một chiếc card mạng ít người dùng vẫn là một lỗ hổng cấp nhân — cho phép kẻ tấn công chiếm quyền cao nhất trên máy.

Một driver viết bằng Rust, dùng những API an toàn mà nhân cung cấp, loại bỏ được cả lớp lỗi: use-after-free, double free, data race trên cấu trúc dùng chung. Không phải mọi lỗi — nhưng chính những lỗi nguy hiểm nhất.

Câu chuyện này có ý nghĩa đặc biệt với chị Lan. Thư viện thẻ bằng C của công ty được bảy dịch vụ khác nhau sử dụng. Chị không thể yêu cầu bảy đội cùng thay đổi một lúc. Chị cần đúng chiến lược mà các nhà phát triển nhân Linux, Windows và Android đã dùng: **thay ruột, giữ vỏ**.

## Kiến thức

{{fig:ch25-moc}}

### 1. Nhân Linux

Hành trình của Rust trong nhân Linux là một câu chuyện dài và không phải lúc nào cũng suôn sẻ.

- **Linux 6.1 (12/2022)**: hạ tầng Rust tối thiểu được merge — đủ để viết những module đơn giản, nhưng chưa có driver thật nào.
- **Các driver Rust đáng chú ý** xuất hiện trong những năm sau: driver GPU Apple AGX của dự án **Asahi Linux**, cho phép chạy Linux với tăng tốc đồ họa trên Mac dùng chip Apple Silicon ([asahilinux.org](https://asahilinux.org/2022/12/gpu-drivers-now-in-asahi-linux/)); **Nova** — driver mới cho GPU NVIDIA dựa trên firmware GSP, phần `nova-core` được đưa vào nhân chính từ năm 2025; **Tyr** — driver cho GPU Arm Mali; driver **Binder** của Android được viết lại bằng Rust; và một chi tiết nhỏ dễ thương — khi nhân panic, màn hình có thể hiển thị một mã QR chứa thông tin lỗi, được sinh ra bởi code Rust.
- **Cuối năm 2025**, theo tường thuật của LWN.net về Kernel Maintainers Summit, các nhà phát triển nhân thống nhất rằng giai đoạn "thử nghiệm" của Rust trong nhân đã kết thúc. Hãy đọc nguồn trực tiếp để biết chi tiết và phạm vi chính xác của quyết định này.

Hành trình đó không thiếu xung đột. Một số nhà bảo trì các hệ con viết bằng C phản đối việc phải duy trì "bindings" Rust cho API của họ, lo ngại rằng mỗi thay đổi trong C sẽ phải kéo theo thay đổi trong Rust. Có những cuộc tranh luận nảy lửa trên danh sách thư, và có những người đóng góp quan trọng rời dự án. Đây là lời nhắc rằng chuyển đổi ngôn ngữ trong một dự án lớn là bài toán *xã hội* không kém bài toán kỹ thuật.

Thách thức kỹ thuật cốt lõi là tạo ra những **abstraction an toàn** quanh API C của nhân: cấp phát bộ nhớ, khóa, đếm tham chiếu, truy cập bộ nhớ trực tiếp (DMA). Đó chính là mẫu "bọc `unsafe` trong API an toàn" của chương 19, áp dụng ở quy mô lớn nhất có thể.

Một điểm rất đáng chú ý trước khi bước vào Phần 5: **ba trong số những driver Rust lớn nhất của nhân là driver GPU**. Không phải ngẫu nhiên. Driver GPU thuộc loại phức tạp nhất trong nhân: chúng quản lý bộ nhớ của thiết bị, hàng đợi lệnh, giao tiếp với firmware, và xử lý mức độ đồng thời rất cao. Một lỗi bộ nhớ trong đó là lỗ hổng cấp nhân — và GPU có mặt trong gần như mọi máy tính.

### 2. Windows

Tại hội nghị BlueHat IL năm 2023, Mark Russinovich — CTO của Microsoft Azure — công bố rằng đã có code Rust trong **nhân Windows**. Một phần của thành phần đồ họa GDI, một trong những phần cũ nhất của Windows, có nguồn gốc từ những năm 1990, đã được viết lại bằng Rust (`win32kbase_rs.sys`), cùng với thư viện hiển thị chữ `DWriteCore`.

Microsoft cũng phát hành **windows-rs** — bindings chính thức cho toàn bộ Windows API, được sinh tự động từ metadata — và **windows-drivers-rs** để viết driver Windows bằng Rust. Trong thư viện chuẩn của Rust, Windows được đối xử như nền tảng hạng nhất: Rust 1.100 bổ sung các API như `CommandExt::show_window` và `ChildExt::main_thread_handle`.

Đây là sự chuyển hướng đáng kể của một công ty từng là nhà vô địch của C++. Lý do được nói thẳng trong các bài nói của Microsoft: con số 70% lỗ hổng là lỗi bộ nhớ từ chương 23 là con số của *chính họ*.

### 3. Android

Google cho phép Rust trong Android Open Source Project từ năm 2021, với Android 12. Từ đó, nhiều thành phần mới được viết bằng Rust: stack Bluetooth thế hệ mới, Keystore2 (nơi lưu khóa mã hóa), hệ thống ảo hóa được bảo vệ (pVM), stack UWB, và phần DNS-over-HTTPS.

Chiến lược của Android, như chương 23 đã phân tích, là **viết code mới bằng Rust** chứ không viết lại code cũ — và kết quả là tỷ lệ lỗ hổng bộ nhớ giảm từ 76% xuống 24% trong năm năm. Không có chiến lược nào khác trong ngành có bằng chứng thuyết phục như vậy.

### 4. AWS Firecracker

Khi bạn chạy một hàm AWS Lambda, đoạn code của bạn chạy trong một máy ảo riêng, cách ly hoàn toàn với code của hàng triệu khách hàng khác trên cùng máy chủ vật lý. Máy ảo đó được tạo bởi **Firecracker** — một máy ảo siêu nhẹ (*microVM*) do AWS viết bằng Rust, cũng là nền tảng của AWS Fargate ([firecracker-microvm.github.io](https://firecracker-microvm.github.io/)).

Bài toán của Firecracker là một nghịch lý: phải cách ly ở cấp máy ảo — mạnh hơn nhiều so với container — nhưng phải khởi động trong khoảng thời gian tính bằng mili giây, và tốn rất ít bộ nhớ cho mỗi máy ảo, để một máy chủ chạy được hàng nghìn cái cùng lúc.

Phần mềm giám sát máy ảo (VMM) nằm đúng tại ranh giới cách ly. Nó nhận dữ liệu từ máy ảo — mà máy ảo chạy code của bất kỳ ai, kể cả kẻ tấn công. Một lỗi bộ nhớ trong VMM có thể cho phép code độc hại thoát khỏi máy ảo và truy cập dữ liệu của khách hàng khác. Đó là kịch bản tồi tệ nhất của điện toán đám mây. Firecracker giải quyết bằng hai cách: viết bằng Rust, và tối giản đến cực đoan — chỉ mô phỏng vài thiết bị ảo tối thiểu, giảm bề mặt tấn công. Nó chia sẻ thư viện với cộng đồng **rust-vmm**, cũng được dùng bởi Cloud Hypervisor và crosvm của ChromeOS.

{{fig:ch25-firecracker}}

### 5. fish shell: con tàu của Theseus

Có một câu đố triết học cổ: nếu con tàu của Theseus được thay từng tấm ván một, cho đến khi không còn tấm ván gốc nào, thì nó còn là con tàu cũ không?

**fish** — một shell dòng lệnh phổ biến — đã trả lời câu hỏi đó bằng thực tế. Phiên bản **4.0**, phát hành đầu năm 2025, là kết quả của việc chuyển *toàn bộ* code C++ sang Rust, dần dần qua khoảng hai năm, từng thành phần một, trong khi phần mềm vẫn hoạt động và vẫn được phát hành ([fishshell.com/blog/rustport](https://fishshell.com/blog/rustport/)). Bài viết của nhóm có tựa đề "Fish 4.0: The Fish Of Theseus".

Điều làm bài viết đó đáng đọc là sự trung thực. Họ nêu rõ lợi ích: đồng thời an toàn hơn, công cụ tốt hơn, và thu hút được nhiều người đóng góp mới. Nhưng họ cũng nêu rõ khó khăn: giai đoạn lai C++/Rust kéo dài, dùng `autocxx` để hai bên nói chuyện với nhau, phức tạp và chậm; một số nền tảng cũ không còn được hỗ trợ; và có những lúc tiến độ chậm hơn dự kiến nhiều. Đây là một trong những ghi chép thẳng thắn nhất về chi phí thật của một cuộc viết lại toàn phần. Nếu bạn đang cân nhắc một dự án tương tự, hãy đọc nó trước.

### 6. Mẫu "thay thế dần": giữ nguyên giao diện C

Tên tiếng Anh của mẫu này — *strangler fig* — đến từ một loài cây sung bóp cổ ở rừng nhiệt đới. Nó mọc bám quanh một cây chủ, từ từ bao phủ, cho đến khi cây chủ chết đi và chỉ còn lại cây sung đứng đúng hình dáng cũ. Trong phần mềm: hệ thống mới mọc dần quanh hệ thống cũ, thay thế từng phần, cho đến khi hệ thống cũ không còn gì.

{{fig:ch25-thay-dan}}

Chìa khóa của mẫu này là một **giao diện ổn định**. Với nhân Linux, đó là API của nhân. Với thư viện thẻ của chị Lan, đó là các hàm C mà bảy dịch vụ đang gọi. Đây là cách nó trông trong Rust:

{{code:chapter-25/src/lib.rs}}

Hãy đọc kỹ thiết kế của API này, vì nó là khuôn mẫu cho mọi thư viện Rust muốn được gọi từ C.

**Kiểu "mờ" (opaque).** C chỉ thấy `BoDemTu*` — một con trỏ tới một thứ gì đó mà nó không biết bên trong có gì. Điều này cho phép phía Rust thay đổi cấu trúc bên trong bất cứ lúc nào mà không làm hỏng phía C.

**Chuyển giao quyền sở hữu qua biên.** `bo_dem_tao` tạo một `Box<BoDemTu>`, rồi gọi `Box::into_raw` để "buông" quyền sở hữu, trả con trỏ thô cho C. Từ lúc đó, C là chủ sở hữu. Khi C xong việc, nó gọi `bo_dem_huy`, hàm này dùng `Box::from_raw` để lấy lại quyền sở hữu, và để `Box` bị drop — giải phóng bộ nhớ đúng bằng bộ cấp phát đã cấp nó. Quy tắc: **ai tạo thì người đó cung cấp hàm hủy**.

**Phòng thủ ở mọi lối vào.** Mỗi hàm kiểm tra con trỏ null, kiểm tra chuỗi đầu vào có phải UTF-8 hợp lệ không, và — quan trọng nhất — bọc toàn bộ phần thân trong `catch_unwind`. Nếu có bất kỳ panic nào bên trong, nó bị bắt lại và biến thành mã lỗi `-1`. Panic không bao giờ được vượt qua biên C (chương 20).

{{bin:chapter-25/c_abi_boundary}}

{{out:chapter-25/c_abi_boundary}}

Output cho thấy API hoạt động bình thường với đầu vào hợp lệ, và trả về `-1` một cách lịch sự với byte không phải UTF-8 hay con trỏ null — thay vì crash.

Với chiến lược này, ứng dụng C cũ không cần biết rằng module đếm từ giờ đã là Rust. Nó chỉ cần liên kết lại. Rồi bạn thay module tiếp theo. Đây chính xác là cách thư viện thẻ của chị Lan được thay thế: cùng tên hàm, cùng chữ ký, cùng mã lỗi — bảy dịch vụ không phải sửa một dòng nào.

### 7. Phân tích dữ liệu không tin cậy

Hàm `phan_tich_tlv` trong `lib.rs` ở trên đọc gói tin theo định dạng Type-Length-Value: mỗi trường gồm một byte kiểu, hai byte độ dài, rồi đến đúng bấy nhiêu byte giá trị. Đây là định dạng có mặt ở khắp nơi — trong giao thức mạng, file nhị phân, thẻ thông minh EMV mà máy POS đọc mỗi ngày.

Và đây chính xác là loại code đã sinh ra Heartbleed khi viết bằng C: đọc độ dài từ gói tin, rồi tin vào nó.

Bản Rust dùng hai công cụ để biến điều đó thành bất khả thi. **Slice pattern** `[kieu, hi, lo, con @ ..]` tách ba byte đầu và phần còn lại trong một bước — nếu slice có ít hơn ba byte, pattern không khớp, và ta trả về lỗi `CutCut`. **`split_at_checked`** chia phần còn lại tại vị trí độ dài khai báo — nếu độ dài khai báo lớn hơn số byte thực có, nó trả về `None` thay vì đọc lố, và ta trả về lỗi `DaiQua` kèm cả hai con số. Không có chỉ số mảng nào, không có cách nào để đọc quá biên.

{{fig:ch25-tlv}}

{{bin:chapter-25/parser_an_toan}}

{{out:chapter-25/parser_an_toan}}

Dòng cuối của output là quan trọng nhất: một triệu gói tin ngẫu nhiên, đa số sai định dạng — và **không có panic nào**. Mọi đầu vào xấu đều trở thành một `Err` có ý nghĩa.

Vòng lặp một triệu gói tin ngẫu nhiên là một dạng fuzzing "thủ công". Trong thực tế, hãy dùng `cargo fuzz`, dựa trên libFuzzer — nó không sinh dữ liệu ngẫu nhiên mù quáng mà theo dõi độ phủ code, và tự học cách tạo đầu vào đi vào những nhánh chưa được thử. Dự án OSS-Fuzz của Google chạy fuzzing liên tục cho hàng trăm crate Rust. Bộ phân tích ISO 8583 của nhóm Minh chạy `cargo fuzz` mỗi đêm trong CI.

## Góc chuyên sâu: vì sao nhân hệ điều hành cần abstraction riêng

Bạn không thể đơn giản lấy thư viện chuẩn của Rust và đặt nó vào nhân. Môi trường nhân khác hoàn toàn với không gian người dùng:

- **Cấp phát có thể thất bại**, và nhân phải xử lý điều đó một cách duyên dáng — không được panic. Trong không gian người dùng, `Box::new` chỉ đơn giản dừng chương trình khi hết bộ nhớ; trong nhân, điều đó có nghĩa là cả máy bị treo.
- **Không có luồng kiểu POSIX**, và có những ngữ cảnh — như khi đang xử lý ngắt — mà code không được phép ngủ, nghĩa là không được dùng mutex thông thường.
- **Cấu trúc dữ liệu tự tham chiếu** có mặt ở khắp nơi, như danh sách liên kết xâm nhập (*intrusive linked list*), nơi nút danh sách nằm ngay trong đối tượng.

Dự án Rust-for-Linux xây dựng crate `kernel` để giải quyết những vấn đề này: cấp phát có thể thất bại (`KBox::new(x, GFP_KERNEL)?` trả lỗi thay vì panic), khóa của nhân — spinlock, mutex — được bọc theo đúng mẫu `Mutex<T>` của Rust nên dữ liệu chỉ truy cập được khi đang giữ khóa, đếm tham chiếu của nhân (`ARef`), và macro `pin_init!` để khởi tạo an toàn các cấu trúc tự tham chiếu. Chương 22 (`no_std`) và chương 19 (`unsafe`, allocator) là nền tảng để bạn đọc hiểu code này.

## Lỗi thường gặp

- **Trộn bộ cấp phát giữa C và Rust.** C gọi `free()` trên con trỏ nhận được từ `Box::into_raw` — UB. Luôn cung cấp hàm hủy từ phía Rust.
- **Để panic vượt biên FFI.** Bọc bằng `catch_unwind`.
- **Thiết kế API C nhận hoặc trả kiểu Rust như `String`, `Vec`.** C không biết bố cục của chúng. Chỉ dùng kiểu `#[repr(C)]`, con trỏ và độ dài.
- **Viết lại một lần thay vì thay dần sau một giao diện ổn định.** fish mất hai năm *với* chiến lược thay dần. Không có nó, có lẽ dự án đã không bao giờ xong.
- **Coi thường khía cạnh con người.** Hành trình của Rust trong nhân Linux cho thấy thuyết phục người bảo trì cũng khó như viết code.

## Bài tập

1. Thêm hàm C-ABI `bo_dem_lay(p, tu, len) -> i64` trả về số lần xuất hiện của một từ, hoặc −1 nếu có lỗi.
2. Dùng `cbindgen` sinh file header cho `chapter-25`, và so sánh với header viết tay trong doc comment.
3. Thêm `cargo fuzz` cho `phan_tich_tlv` và chạy trong mười phút. Fuzzer có tìm ra panic nào không?
4. Đọc bài "Fish 4.0: The Fish Of Theseus". Liệt kê ba khó khăn lớn nhất mà nhóm gặp phải và cách họ xử lý.

## Lời giải tham khảo

{{bin:chapter-25/loi_giai_ch25}}

{{out:chapter-25/loi_giai_ch25}}

- **Bài 1.** Ba loại câu trả lời cần ba vùng giá trị khác nhau: lỗi (âm), không có (0), có (dương). Đừng gộp "lỗi" và "không có" vào cùng một số: người gọi sẽ không bao giờ phân biệt được.
- **Bài 3.** Bắt đầu từ một gói *hợp lệ* rồi làm hỏng từng byte sẽ đi sâu hơn nhiều so với byte ngẫu nhiên: gần 80% số gói vẫn hợp lệ, so với chưa tới 5% trong ví dụ của chương. `cargo fuzz` tự động hóa đúng ý tưởng này, có thêm phản hồi từ độ phủ. Hãy chú ý tính chất được kiểm tra: *mã hóa lại phải ra đúng gói ban đầu*, mạnh hơn nhiều so với "không panic".

## Tóm tắt

- Rust đã vào nhân Linux (đặc biệt là driver GPU và Binder), nhân Windows, Android và hypervisor của AWS — những nơi mà lỗi bộ nhớ đắt nhất.
- Chiến lược thành công: viết code mới bằng Rust, và thay thế dần sau một giao diện C ổn định.
- Kỹ thuật cốt lõi của API C-ABI: con trỏ mờ, cặp hàm tạo/hủy, mã lỗi, và bắt panic ở mọi lối vào.
- Bộ phân tích dữ liệu không tin cậy dùng slice pattern và `split_at_checked` không thể đọc quá biên; fuzzing kiểm chứng điều đó.
- Chuyển đổi ngôn ngữ trong dự án lớn là bài toán xã hội không kém bài toán kỹ thuật.

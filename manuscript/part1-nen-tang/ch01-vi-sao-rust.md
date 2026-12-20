---
chapter: 1
title: "Rust là gì: chương trình đầu tiên, từ khóa, hàm và biến"
part: 1
code: code/chapter-01
summary: "Ngôn ngữ lập trình để làm gì, vì sao Rust ra đời sau sáu mươi năm C và C++, rồi những dòng Rust đầu tiên: từ khóa, hàm, biến và phạm vi."
---

# Chương 1. Rust là gì: chương trình đầu tiên, từ khóa, hàm và biến

## Mục tiêu

Chương này trả lời câu hỏi anh Khoa đặt ra sau đêm hệ thống sập — *tại sao lại là Rust, và tại sao lại là bây giờ?* — rồi đưa bạn đi những bước đầu tiên để *đọc được* code Rust. Đọc xong, bạn sẽ:

- hiểu ngôn ngữ lập trình là gì, vì sao cần nó, và Rust giải bài toán nào mà C và C++ để lại;
- chạy chương trình Rust đầu tiên và đọc được từng dòng của nó;
- biết Rust có những từ khóa nào, chia thành ba nhóm *strict*, *reserved*, *weak* ra sao, và vì sao `println`, `String` hay `main` không phải từ khóa;
- viết, gọi và đọc một hàm: tham số, đối số, kiểu trả về, biểu thức cuối, `return` và dấu chấm phẩy;
- dùng `let` và `let mut`, hiểu phạm vi của biến trong hàm và trong khối lồng, shadowing, `const` và `static` ở cấp module;
- thấy trình biên dịch Rust chặn một lỗi bộ nhớ mà C và C++ cho qua.

Chương này cố ý chỉ đi đủ sâu để bạn tự viết được vài hàm nhỏ. Kiểu dữ liệu, tràn số và luồng điều khiển nằm ở chương 3; ownership và borrowing ở chương 4–5; closure ở chương 11; module và quyền truy cập ở chương 12.

## Câu chuyện: con số 70%

Buổi họp rút kinh nghiệm sáng thứ Hai kéo dài hơn dự kiến. Minh trình bày nguyên nhân: thư viện phân tích dữ liệu thẻ viết bằng C cấp phát một bộ đệm 32 byte cho một trường mà tài liệu đặc tả nói "tối đa 32 ký tự". Ngân hàng đối tác cập nhật hệ thống, gửi 34 ký tự. Vòng lặp `strcpy` ghi tràn hai byte, đè lên phần thông tin quản lý của bộ cấp phát bộ nhớ ngay sau đó. Lần giải phóng tiếp theo, bộ cấp phát phát hiện cấu trúc heap bị hỏng và giết tiến trình.

— Vậy chỉ cần sửa thành 34 byte là xong? — anh Khoa hỏi.

Chị Lan lắc đầu, mở máy chiếu một trang web. Đó là bài viết năm 2019 của Trung tâm Ứng cứu An ninh Microsoft (MSRC): khoảng **70%** các lỗ hổng bảo mật mà Microsoft gán mã CVE mỗi năm là lỗi **an toàn bộ nhớ** ([MSRC, 2019](https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/)). Ngay bên dưới, chị dán thêm trang của nhóm Chromium: khoảng 70% lỗi bảo mật nghiêm trọng của trình duyệt Chrome cũng thuộc loại này ([Chromium Memory Safety](https://www.chromium.org/Home/chromium-security/memory-safety/)).

— Microsoft và Google có những kỹ sư giỏi nhất thế giới, có công cụ phân tích tĩnh, có fuzzing chạy hàng nghìn máy, có quy trình review nghiêm ngặt nhất. Vậy mà bảy trên mười lỗ hổng vẫn là cùng một loại lỗi. Mình sửa 34 byte hôm nay, tháng sau sẽ là chỗ khác. Vấn đề không nằm ở con người. Vấn đề nằm ở chỗ ngôn ngữ *cho phép* viết ra những dòng code như vậy, và trình biên dịch vui vẻ chấp nhận chúng.

Cuối buổi, Vy hỏi nhỏ chị Lan: "Nếu mình thử Rust thật, em nên bắt đầu từ đâu ạ?" Chị Lan cười: "Từ chỗ đọc được một hàm Rust mà không đoán. Nhưng trước đó em phải hiểu vì sao người ta làm ra nó."

Để hiểu lời giải của chị Lan, chúng ta cần quay ngược lại khá xa — tới chính câu hỏi *ngôn ngữ lập trình là gì*.

## Kiến thức

### 1. Ngôn ngữ lập trình là gì, và vì sao cần nó

CPU chỉ hiểu **mã máy**: những dãy byte mà mỗi nhóm là một lệnh rất nhỏ — nạp một số vào thanh ghi, cộng hai thanh ghi, nhảy tới địa chỉ khác. Viết một cổng thanh toán bằng mã máy là điều không tưởng: chương trình dài hàng triệu lệnh, chỉ chạy trên đúng một loại CPU, và không ai đọc lại được.

Một **ngôn ngữ lập trình** là một hệ ký hiệu có quy tắc chặt chẽ để con người mô tả việc máy phải làm. Nó có hai phần:

- **cú pháp** (*syntax*): viết thế nào thì hợp lệ — dấu ngoặc ở đâu, từ nào được dùng làm tên;
- **ngữ nghĩa** (*semantics*): một đoạn hợp lệ *có nghĩa là gì* khi chạy — phép cộng tràn số thì sao, biến hết phạm vi thì bộ nhớ của nó đi đâu.

Một chương trình khác — **trình biên dịch** (*compiler*) hoặc **trình thông dịch** (*interpreter*) — dịch văn bản ấy xuống mã máy. Rust là ngôn ngữ biên dịch trước (*ahead-of-time*): trình biên dịch `rustc` đọc toàn bộ mã nguồn, kiểm tra, rồi sinh ra một file chạy được. C, C++ và Go cũng vậy. Python thì dùng trình thông dịch: mã nguồn được đọc và chạy dần lúc chương trình đang chạy.

Vì sao điều này quan trọng với câu chuyện của Minh? Vì **ngữ nghĩa của ngôn ngữ quyết định loại lỗi nào có thể tồn tại**. Trong C, "chép 34 byte vào bộ đệm 32 byte" là một câu hợp lệ với ngữ nghĩa *không xác định* — trình biên dịch không có nghĩa vụ báo gì cả. Một ngôn ngữ khác có thể định nghĩa câu đó là lỗi biên dịch, hoặc là một lần dừng có kiểm soát. Chọn ngôn ngữ, vì thế, không chỉ là chọn cú pháp đẹp hay xấu; đó là chọn trình biên dịch sẽ gánh hộ bạn những kiểm tra nào.

### 2. Sáu mươi năm đi tìm sự cân bằng

Lịch sử ngôn ngữ lập trình, nếu nhìn từ trên cao, là cuộc giằng co giữa hai mong muốn: **kiểm soát máy tính thật chặt** để có tốc độ, và **được bảo vệ khỏi chính sai lầm của mình** để có sự an toàn.

**Những năm 1950–1960: thoát khỏi mã máy.** FORTRAN (1957, John Backus ở IBM) chứng minh rằng một trình biên dịch có thể sinh ra mã gần nhanh như hợp ngữ viết tay, và lập trình "bậc cao" ra đời. COBOL (1959) mang lập trình vào thế giới kinh doanh — đến hôm nay, nhiều hệ thống ngân hàng vẫn còn chạy COBOL.

**1972: C và thời đại của hệ thống.** Dennis Ritchie ở Bell Labs tạo ra C để viết lại hệ điều hành Unix. Triết lý của C là *tin tưởng lập trình viên*: bạn được cấp con trỏ trỏ vào bất kỳ đâu trong bộ nhớ, bạn tự cấp phát và tự giải phóng, trình biên dịch không hỏi han gì thêm. Gần như mọi hệ điều hành, cơ sở dữ liệu, trình thông dịch và firmware bạn dùng hôm nay đều viết bằng C hoặc hậu duệ của nó. Triết lý ấy cũng là nguồn gốc của con số 70% kia.

**1985: C++ và trừu tượng không mất phí.** Bjarne Stroustrup bổ sung lớp, template, và sau này là RAII (tự giải phóng tài nguyên khi đối tượng ra khỏi phạm vi) vào C. C++ mang lại nguyên tắc *zero-cost abstraction*: những gì bạn không dùng, bạn không phải trả giá; những gì bạn dùng, bạn không thể viết tay nhanh hơn. Game engine, trình duyệt, hệ thống giao dịch tần suất cao đều chọn C++. Nhưng C++ vẫn thừa hưởng toàn bộ con trỏ thô của C — và thêm vài chục cách mới để tự bắn vào chân mình.

**1991–1995: kỷ nguyên của bộ thu gom rác.** Python (1991), Java (1995) và JavaScript (1995) cùng chọn một lời giải triệt để: **lấy quyền quản lý bộ nhớ khỏi tay lập trình viên**. Một bộ thu gom rác (*garbage collector* — GC) chạy song song với chương trình, tự tìm và giải phóng vùng nhớ không còn ai dùng. Không còn con trỏ treo, không còn giải phóng hai lần. Đổi lại, chương trình cần một runtime lớn, tốn bộ nhớ hơn, và thỉnh thoảng phải dừng lại để GC dọn dẹp.

Năm 2009, Tony Hoare — người phát minh ra tham chiếu `null` năm 1965 — đứng trước khán giả hội thảo QCon và gọi phát minh đó là *"sai lầm tỉ đô của tôi"*. Lời thú nhận ấy ảnh hưởng trực tiếp đến thiết kế của Rust: Rust không có `null`.

**2009: Go và sự đơn giản.** Robert Griesemer, Rob Pike và Ken Thompson công bố Go tại Google: có GC, biên dịch rất nhanh, goroutine nhẹ, cú pháp tối giản. Docker, Kubernetes và một thế hệ hạ tầng đám mây viết bằng Go — và đây cũng là ngôn ngữ Minh dùng mỗi ngày.

Đến cuối những năm 2000, thế giới lập trình chia làm hai: **ngôn ngữ nhanh nhưng nguy hiểm** (C, C++) cho hệ điều hành, trình duyệt, cơ sở dữ liệu, firmware; và **ngôn ngữ an toàn nhưng cần runtime** (Java, Go, Python, JavaScript, C#) cho mọi thứ còn lại. Ai cũng ngầm hiểu: muốn có cả hai là điều không thể.

{{fig:ch01-can-bang}}

### 3. Một chiếc thang máy hỏng và một ngôn ngữ ra đời

Năm 2006, Graydon Hoare, một lập trình viên 29 tuổi làm việc tại Mozilla, về đến căn hộ ở Vancouver và phát hiện thang máy của tòa nhà lại hỏng. Anh phải leo bộ hai mươi mốt tầng, vừa leo vừa bực bội nghĩ: phần mềm điều khiển thang máy gần như chắc chắn viết bằng C hoặc C++, và lỗi gần như chắc chắn là một lỗi bộ nhớ. Câu chuyện này được chính Hoare kể lại trong bài phỏng vấn của MIT Technology Review năm 2023.

Tối hôm đó, anh bắt đầu viết một ngôn ngữ mới như dự án cá nhân và đặt tên là Rust — theo tên một loài nấm gỉ sắt (*rust fungi*), những sinh vật mà anh mô tả là "được thiết kế quá mức để sinh tồn".

Mozilla bắt đầu tài trợ cho Rust năm 2009 và công bố nó năm 2010. Firefox là hàng triệu dòng C++, và mỗi bản vá bảo mật là một lỗi bộ nhớ; Mozilla cần một ngôn ngữ cho engine trình duyệt thế hệ mới — dự án Servo — vừa nhanh như C++, vừa tận dụng được CPU nhiều nhân mà không sợ data race.

Những phiên bản đầu của Rust có bộ thu gom rác và green thread như Go — cả hai đều bị loại bỏ, vì nhóm phát triển nhận ra lời giải thật sự nằm ở chỗ khác: **một hệ thống kiểu có thể chứng minh, ngay lúc biên dịch, rằng chương trình không bao giờ dùng bộ nhớ sai cách**. Ý tưởng ấy, gọi là *ownership* và *borrowing*, là trái tim của Rust và là chủ đề của chương 4 và 5.

Ngày **15/5/2015**, Rust 1.0 được phát hành với cam kết *ổn định không lùi bước*: code viết cho Rust 1.0 tiếp tục biên dịch với mọi phiên bản 1.x sau đó. Rust ra phiên bản mới đều đặn mỗi sáu tuần. Sách này dùng **Rust 1.100.1**, phát hành ngày 27/11/2026 ([thông báo phát hành](https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/)).

Để thay đổi cú pháp mà không phá vỡ cam kết, Rust dùng cơ chế **edition**: 2015, 2018, 2021 và 2024. Mỗi crate (gói thư viện) tự chọn edition của mình, và các crate khác edition vẫn dùng chung được. Edition ảnh hưởng trực tiếp tới chương này: danh sách từ khóa ở mục 9 phụ thuộc vào edition. Toàn bộ code của sách khai báo edition một lần trong file workspace `code/Cargo.toml`:

```toml
[workspace.package]
edition = "2024"
rust-version = "1.100"
```

và mỗi chương kế thừa bằng dòng `edition.workspace = true` (chương 2 giải thích workspace).

Năm 2021, Mozilla chuyển giao Rust cho **Rust Foundation**, một tổ chức phi lợi nhuận độc lập với các thành viên sáng lập gồm AWS, Google, Huawei, Microsoft và Mozilla.

{{fig:ch01-lich-su}}

### 4. Từ "ngôn ngữ được yêu thích" đến "ngôn ngữ được khuyến nghị"

Từ năm 2016, Rust liên tục đứng đầu hạng mục "ngôn ngữ được yêu thích/ngưỡng mộ nhất" trong khảo sát lập trình viên thường niên của Stack Overflow. Nhưng được yêu thích khác với được dùng trong production. Bước ngoặt đến khi những tổ chức lớn công bố kết quả:

- **2020–2022:** Discord công bố việc chuyển một dịch vụ từ Go sang Rust và loại bỏ các đợt tăng vọt độ trễ do GC. Cloudflare, Dropbox, Figma, npm lần lượt kể câu chuyện tương tự (chương 24).
- **12/2022:** Linux 6.1 trở thành phiên bản nhân Linux đầu tiên chấp nhận code Rust (chương 25).
- **2022–2023:** Cơ quan An ninh Quốc gia Mỹ (NSA) và Cơ quan An ninh Mạng và Hạ tầng Mỹ (CISA) phát hành hướng dẫn khuyến nghị chuyển sang ngôn ngữ an toàn bộ nhớ, trong đó Rust được nêu tên.
- **2/2024:** Văn phòng Giám đốc An ninh Mạng Quốc gia thuộc Nhà Trắng (ONCD) công bố báo cáo *"Back to the Building Blocks"*, kêu gọi giảm dần việc dùng ngôn ngữ không an toàn bộ nhớ.
- **9/2024:** Google công bố rằng tỉ lệ lỗ hổng an toàn bộ nhớ trong Android giảm từ **76% năm 2019 xuống 24% năm 2024**, chủ yếu nhờ viết code *mới* bằng ngôn ngữ an toàn như Rust và Kotlin, không cần viết lại code cũ ([Google Security Blog](https://security.googleblog.com/2024/09/eliminating-memory-safety-vulnerabilities-Android.html)).

Con số của Google trả lời nỗi sợ lớn nhất của mọi CTO: *"chúng tôi có hàng triệu dòng code cũ, không thể viết lại hết."* Bạn không cần viết lại hết. Lỗ hổng tập trung trong code mới và code mới sửa; chặn dòng chảy đó là tỉ lệ lỗi giảm rất nhanh.

{{fig:ch01-android}}

:::hoi Nếu code cũ vẫn còn lỗi, vì sao chỉ viết code mới bằng Rust lại đủ?
Vì lỗ hổng có "tuổi thọ". Code càng cũ thì càng được chạy nhiều, fuzz nhiều, vá nhiều, nên lỗi còn sót lại thưa dần. Phần lớn lỗ hổng mới nằm trong những dòng vừa được viết hoặc vừa được sửa. Khi nguồn sinh lỗi ấy chuyển sang ngôn ngữ an toàn, lượng lỗi cũ giảm dần tự nhiên mà gần như không có lỗi mới bù vào.
:::

### 5. Yếu tố mới: AI viết code

— Nhưng bây giờ em dùng AI agent viết code gần như mỗi ngày, — Vy hỏi. — Nếu AI viết code, thì ngôn ngữ nào còn quan trọng nữa không ạ?

Khi AI viết phần lớn code, **điểm nghẽn không còn là việc gõ code, mà là việc kiểm chứng code đúng**. Mô hình AI mắc đúng những lỗi con người mắc: quên giải phóng bộ nhớ ở một nhánh lỗi, dùng con trỏ sau khi vector bị cấp phát lại, truy cập biến dùng chung từ hai luồng mà không khóa. Với C, những dòng ấy biên dịch êm ru, và người review phải tự tìm ra lỗi bằng mắt.

Với Rust, phần lớn những lỗi đó **không biên dịch được**. Trình biên dịch trả về thông báo có mã lỗi, vị trí chính xác, thường có cả gợi ý sửa — đầu vào hoàn hảo cho AI: agent đọc lỗi, sửa, biên dịch lại, lặp đến khi qua. Con người được giải phóng để review những gì thật sự cần con người: logic nghiệp vụ, thiết kế, hiệu năng.

{{fig:ch01-vong-ai}}

Hệ kiểu của Rust còn là tài liệu mà máy đọc được. Chữ ký `fn tim(ds: &[GiaoDich]) -> Option<&GiaoDich>` nói rõ: hàm chỉ đọc danh sách, có thể không tìm thấy, và kết quả trỏ vào chính danh sách đó. Hàm C tương đương `GiaoDich* tim(GiaoDich* ds, int n)` để lại mọi câu hỏi cho tài liệu — mà tài liệu thì thường không có. Mục 10 sẽ dạy bạn đọc chữ ký hàm như vậy.

Năm 2024, Cơ quan Dự án Nghiên cứu Tiên tiến Quốc phòng Mỹ (DARPA) khởi động chương trình **TRACTOR** — *Translating All C to Rust* — nghiên cứu cách tự động dịch code C cũ sang Rust an toàn, kết hợp phân tích chương trình và mô hình ngôn ngữ lớn.

— AI làm cho việc *viết* code rẻ đi. Rust làm cho việc *tin* code rẻ đi, — chị Lan tóm lại.

Câu chuyện không màu hồng hoàn toàn. AI hay "đánh nhau" với borrow checker bằng cách thêm `.clone()` khắp nơi, hoặc tệ hơn, bọc mọi thứ trong `unsafe`. Người dùng AI vẫn cần hiểu Rust đủ sâu để nhận ra code tốt và code tệ. Đó là lý do cuốn sách này tồn tại.

### 6. Rust so với C và C++, và trên bản đồ ngôn ngữ

So với C và C++ — hai ngôn ngữ Rust trực tiếp cạnh tranh — khác biệt nằm ở *ai chịu trách nhiệm*:

| Câu hỏi | C | C++ | Rust |
|---|---|---|---|
| Ai giải phóng bộ nhớ? | Bạn, bằng `free` | Destructor (RAII), nếu bạn dùng đúng | Trình biên dịch chèn lời giải phóng khi chủ sở hữu hết phạm vi |
| Dùng con trỏ sau khi giải phóng? | Biên dịch được, UB lúc chạy | Biên dịch được, UB lúc chạy | Lỗi biên dịch (mục 12) |
| Biến mặc định | Thay đổi được | Thay đổi được | Bất biến, phải viết `mut` (mục 11) |
| Biến toàn cục thay đổi được | Tự do | Tự do | `static mut` chỉ dùng trong `unsafe` (mục 11) |
| Chuỗi định dạng sai kiểu (`printf("%s", 42)`) | Thường chỉ là cảnh báo | Thường chỉ là cảnh báo | Lỗi biên dịch với `println!` |
| Hiệu năng, runtime | Cao nhất, gần như không runtime | Cao nhất, gần như không runtime | Ngang C/C++, gần như không runtime |

*UB* — *undefined behavior*, hành vi không xác định — nghĩa là ngôn ngữ không hứa gì về kết quả: chương trình có thể chạy đúng, in rác, sập, hoặc bị kẻ tấn công điều khiển.

Bảng rộng hơn đặt Rust cạnh những ngôn ngữ bạn có thể đang dùng. Hãy đọc kỹ cả những dòng Rust không thắng:

| | C/C++ | Go | Java/C# | Python | **Rust** |
|---|---|---|---|---|---|
| Quản lý bộ nhớ | Thủ công | GC | GC | GC + đếm tham chiếu | **Ownership, kiểm tra lúc biên dịch** |
| An toàn bộ nhớ | Không đảm bảo | Có | Có | Có | **Có (ngoài khối `unsafe`)** |
| Data race | Không chặn | Phát hiện lúc chạy (race detector) | Không chặn | GIL che giấu | **Chặn lúc biên dịch** |
| `null` | Có | Có (`nil`) | Có | Có (`None`) | **Không — dùng `Option`** |
| Chạy trong nhân/firmware | Có | Khó | Khó | Không | **Có (`no_std`)** |
| Tốc độ học | Trung bình/khó | Dễ | Trung bình | Dễ | **Khó lúc đầu** |
| Thời gian biên dịch | Trung bình | Rất nhanh | Nhanh | — | **Chậm** |

Hai dòng cuối là cái giá thật của Rust. Tuần đầu, trình biên dịch giống một người kiểm duyệt khó tính, từ chối những đoạn code mà ở ngôn ngữ khác "chạy được mà". Dự án lớn mất vài phút để biên dịch lại từ đầu. Nếu bài toán là một script chạy một lần hay một ứng dụng CRUD nội bộ, Python hay Go vẫn có thể là lựa chọn tốt hơn. Chương 23 bàn kỹ khi nào *không nên* chuyển sang Rust.

Mọi thứ bạn học trong sách xoay quanh ba ý tưởng: **ownership và borrowing** (chương 4–5) — mỗi giá trị có đúng một chủ, cho mượn đọc nhiều hoặc ghi một; **hệ kiểu giàu biểu đạt** (chương 6–9) — `Option` thay `null`, `Result` thay exception, trait thay kế thừa; và **trừu tượng không mất phí** (chương 11, 21) — iterator, closure, generic biên dịch ra mã nhanh như vòng lặp viết tay.

### 7. Chương trình đầu tiên

Đủ lịch sử rồi. Chương trình Rust nhỏ nhất trông như sau:

```rust
fn main() {
    println!("Xin chao!");
}
```

Ba dòng, bốn thứ cần biết:

- `fn` là từ khóa khai báo **hàm**; `main` là tên hàm. Chương trình Rust bắt đầu chạy từ hàm `main` — giống C, nhưng `main` của Rust không cần `return 0`.
- `()` sau `main` là danh sách tham số, ở đây rỗng. Hàm `main` không ghi kiểu trả về, nghĩa là nó trả về `()` (mục 10).
- `{ ... }` là thân hàm.
- `println!` in một dòng ra màn hình. Dấu `!` cho biết đây là **macro**, không phải hàm — mục 10 giải thích khác biệt.

Ví dụ đầy đủ hơn của chương dùng thêm biến, vòng lặp và mảng:

{{bin:chapter-01/xin_chao}}

Để chạy, bạn cần đã cài Rust (chương 2 hướng dẫn từng bước) và đã clone repo của sách. Chạy từ thư mục `code`:

```bash
cd rust_book/code
cargo run -p chapter-01 --bin xin_chao
```

Lệnh này biên dịch package `chapter-01` rồi chạy binary `xin_chao`. Lần đầu có thể mất vài chục giây vì rustup tải đúng toolchain 1.100.1. Kết quả:

{{out:chapter-01/xin_chao}}

Đọc từng phần:

- `let ten = "Rust";` tạo biến `ten`. Biến trong Rust mặc định **bất biến**; muốn thay đổi phải viết `let mut` như biến `tong` ở cuối chương trình (mục 11).
- `{ten}` trong chuỗi của `println!` được thay bằng giá trị của biến `ten`. Nếu viết nhầm tên biến, chương trình **không biên dịch được** — không phải in sai lúc chạy.
- `1..=10` là dãy từ 1 đến 10, gồm cả 10; `iter().enumerate()` trả về từng cặp (chỉ số, phần tử). Vòng lặp và iterator là chủ đề của chương 3 và 11.

:::meo Chạy thử mà không cần cài gì
Trang <https://play.rust-lang.org> biên dịch và chạy Rust ngay trong trình duyệt. Kiểm tra edition đang chọn là 2024 trong menu cấu hình để khớp với sách. Rất tiện khi bạn đang đọc sách trên điện thoại hoặc muốn thử nhanh các ví dụ lỗi ở mục 10 và 11.
:::

### 8. Mã nguồn được đọc như thế nào: từ, tên và ký hiệu

Trước khi đi vào từ khóa, hãy xem trình biên dịch nhìn một dòng code ra sao. Bước đầu tiên của `rustc` là cắt văn bản thành các **token**: dòng `let mut tong = 0;` gồm năm token `let`, `mut`, `tong`, `=`, `0` và dấu `;`. Mỗi token thuộc một loại: **từ khóa** (`let`, `mut`), **định danh** (*identifier* — tên do bạn đặt, như `tong`), **literal** (giá trị viết thẳng, như `0` hay `"Rust"`), và **dấu câu** (`=`, `;`, `{`).

Từ khóa là những từ mà ngôn ngữ dành riêng cho cú pháp. Biết chúng giúp bạn đọc code nhanh: thấy `fn` là biết một hàm bắt đầu, thấy `let` là biết một biến được tạo, thấy `mut` là biết giá trị sẽ thay đổi.

### 9. Từ khóa của Rust: ba nhóm, đếm thế nào

**Nguồn và phiên bản.** Danh sách dưới đây theo chương *Keywords* của [Rust Reference](https://doc.rust-lang.org/reference/keywords.html), đối chiếu với Rust 1.100.1 và **edition 2024** — edition mà repo này khai báo. Mọi từ trong bảng đã được kiểm tra bằng chính `rustc` 1.100.1 (xem mục "Góc chuyên sâu").

Reference chia từ khóa thành ba nhóm:

- **Strict** (*nghiêm ngặt*): đang có nghĩa trong ngôn ngữ, chỉ được dùng đúng chỗ, **không** được làm tên biến, hàm, kiểu, trường, module, nhãn vòng lặp, macro hay crate.
- **Reserved** (*dành sẵn*): **chưa** có nghĩa gì, nhưng được giữ lại cho tương lai; bị cấm làm tên giống hệt strict. Nhờ giữ trước, ngôn ngữ có thể thêm tính năng mà không phá code của ai.
- **Weak** (*yếu*): chỉ đặc biệt trong một vài ngữ cảnh; ở mọi chỗ khác chúng là tên bình thường.

**Cách đếm.** Với edition 2024, sách đếm như sau:

| Nhóm | Số lượng | Ghi chú cách đếm |
|---|---|---|
| Strict | **38** từ, cộng ký hiệu `_` | Reference liệt kê `_` trong nhóm strict. `_` không phải một "từ" mà là ký hiệu đại diện (*wildcard*), nên sách tách riêng: 38 từ + `_` = 39 mục |
| Reserved | **14** | Gồm `try` (từ edition 2018) và `gen` (từ edition 2024) |
| Weak | **5** | Gồm `'static` — viết có dấu nháy vì đó là một *lifetime*, không phải định danh |
| Bị cấm làm tên | **53** | 38 strict + `_` + 14 reserved. Weak không tính, vì vẫn làm tên được |

Hai lưu ý khiến bạn có thể gặp con số khác ở tài liệu khác. Thứ nhất, **edition thay đổi danh sách**: ở edition 2015, `async`, `await`, `dyn` và `try` vẫn là tên bình thường (strict còn 35, reserved còn 12), từ edition 2018 chúng thành từ khóa, và `gen` chỉ bị dành từ edition 2024. Thứ hai, có tài liệu không đếm `_`, nên ghi 38 strict.

**Strict keywords — 38 từ và `_`:**

| Từ khóa | Nghĩa ngắn | Học kỹ ở |
|---|---|---|
| `fn` | khai báo hàm | chương này, mục 10 |
| `let` | tạo biến (gắn tên với giá trị) | mục 11 |
| `mut` | cho phép thay đổi (biến, tham chiếu) | mục 11, chương 5 |
| `const` | hằng tính lúc biên dịch | mục 11 |
| `static` | giá trị ở một địa chỉ cố định suốt chương trình | mục 11, chương 15 |
| `return` | trả giá trị và thoát hàm ngay | mục 10 |
| `if`, `else` | rẽ nhánh theo điều kiện | chương 3 |
| `match` | so khớp mẫu, phải phủ mọi trường hợp | chương 3, 6 |
| `loop` | vòng lặp vô hạn, thoát bằng `break` | chương 3 |
| `while` | lặp khi điều kiện còn đúng | chương 3 |
| `for`, `in` | duyệt từng phần tử (`for x in ...`) | chương 3, 11 |
| `break` | thoát vòng lặp, có thể mang theo giá trị | chương 3 |
| `continue` | bỏ qua phần còn lại, sang vòng kế tiếp | chương 3 |
| `true`, `false` | hai giá trị của kiểu `bool` | chương 3 |
| `as` | ép kiểu thô (`300 as u8`); cũng dùng để đổi tên khi `use` | chương 3 |
| `struct` | khai báo kiểu có các trường | chương 6 |
| `enum` | khai báo kiểu "một trong các biến thể" | chương 6 |
| `ref` | mượn bằng tham chiếu bên trong pattern; ít khi phải viết tay | chương 6 (pattern) |
| `impl` | cài phương thức hoặc trait cho một kiểu | chương 6, 9 |
| `trait` | khai báo một tập hành vi chung | chương 9 |
| `where` | ghi ràng buộc kiểu generic tách riêng cho dễ đọc | chương 9 |
| `type` | đặt bí danh kiểu; kiểu liên kết trong trait | chương 9, 17 |
| `dyn` | trait object, gọi qua bảng hàm ảo (từ edition 2018) | chương 9, 17 |
| `Self` | kiểu đang được cài đặt (trong `impl`, `trait`) | chương 6 |
| `self` | giá trị nhận phương thức; module hiện tại trong đường dẫn | chương 6, 12 |
| `mod` | khai báo module | chương 12 |
| `use` | đưa tên từ module khác vào phạm vi | chương 12 |
| `pub` | công khai ra ngoài module | chương 12 |
| `crate` | gốc của crate hiện tại trong đường dẫn; `pub(crate)` | chương 12 |
| `super` | module cha trong đường dẫn | chương 12 |
| `move` | closure lấy quyền sở hữu biến nó bắt | chương 11, 15 |
| `async` | hàm hoặc khối bất đồng bộ (từ edition 2018) | chương 16 |
| `await` | chờ một future, viết `.await` (từ edition 2018) | chương 16 |
| `unsafe` | khối/hàm/trait mà lập trình viên tự chịu trách nhiệm an toàn | chương 19 |
| `extern` | liên kết với code ngoài Rust (C, ABI); `extern crate` | chương 20 |
| `_` | ký hiệu đại diện: "bỏ qua", "giá trị nào cũng được", "tự suy kiểu" | chương 3, 6 |

**Reserved keywords — 14 từ, chưa dùng:** `abstract`, `become`, `box`, `do`, `final`, `gen`, `macro`, `override`, `priv`, `try`, `typeof`, `unsized`, `virtual`, `yield`. Một vài từ đã có hướng dùng được nêu công khai: `gen` được dành cho các khối sinh giá trị (*gen blocks*) theo RFC 3513 ([Edition Guide](https://doc.rust-lang.org/edition-guide/rust-2024/gen-keyword.html)), `try` được dành cho khối `try` ([Edition Guide](https://doc.rust-lang.org/edition-guide/rust-2018/new-keywords.html)). Những từ còn lại chỉ được giữ chỗ; đừng đoán chúng sẽ có nghĩa gì. Với bạn lúc này, điều cần nhớ đơn giản là: không đặt tên biến là `yield`, `final` hay `box`.

**Weak keywords — 5 từ, đặc biệt theo ngữ cảnh:**

| Từ | Đặc biệt khi | Ở chỗ khác |
|---|---|---|
| `'static` | là lifetime "sống suốt chương trình"; không dùng làm tên lifetime tự đặt hay nhãn vòng lặp | chương 10 |
| `macro_rules` | đứng trước `!` để định nghĩa macro: `macro_rules! ten { ... }` | là tên bình thường; chương 18 |
| `raw` | trong `&raw const x` hoặc `&raw mut x` (tạo con trỏ thô) | là tên bình thường; chương 19 |
| `safe` | đánh dấu hàm/static an toàn trong khối `unsafe extern` | là tên bình thường; chương 20 |
| `union` | mở đầu khai báo `union` | là tên bình thường; chương 19 |

**Từ khóa khác với tên trong thư viện và macro.** Đây là chỗ người mới hay nhầm nhất. `String`, `Vec`, `Option`, `Some`, `None`, `Ok`, `Err`, `i32`, `bool`, `main`, `println`, `vec`... đều **không** phải từ khóa. Chúng là:

- **tên trong thư viện chuẩn** — `String`, `Vec`, `Option`, `Some`, `None` được đưa sẵn vào mọi file nhờ *prelude* (danh sách tên thư viện chuẩn tự import);
- **tên kiểu nguyên thủy** — `i32`, `u64`, `bool`, `char`, `str` do trình biên dịch định nghĩa nhưng vẫn là định danh;
- **tên macro** — `println!`, `vec!`, `format!`, `assert_eq!`; dấu `!` không thuộc về tên, và macro nằm trong một "không gian tên" riêng, nên một biến tên `println` không cản trở việc gọi `println!`;
- **tên hàm quy ước** — `main` chỉ đặc biệt vì trình biên dịch lấy hàm `main` ở gốc một crate binary làm điểm bắt đầu chương trình.

Hệ quả: về nguyên tắc bạn có thể đặt biến tên `vec` hay `println` (dù không nên vì gây rối), còn biến tên `match` thì không bao giờ. Riêng `Some`, `None` là tên biến thể enum, nên `let Some = 6;` bị từ chối vì lý do khác (pattern), không phải vì là từ khóa.

**Raw identifier `r#`.** Khi thật sự cần dùng một từ khóa làm tên — thường là khi gọi thư viện viết ở edition cũ có hàm tên `gen` hay `try` — Rust cho phép viết `r#gen`, `r#match`. Tiền tố `r#` không thuộc về tên. Ngoại lệ: `crate`, `self`, `Self`, `super` và `_` không thể làm raw identifier.

Ví dụ sau in ba nhóm kèm số lượng, rồi thử từng loại tên:

{{bin:chapter-01/tu_khoa}}

{{out:chapter-01/tu_khoa}}

Còn dùng strict keyword làm tên thì sao? File `code/chapter-01/loi/tu_khoa_lam_ten.rs` chỉ có `let match = 1;` trong `main`. Biên dịch nó bằng `rustc` (đứng trong thư mục `code` để dùng đúng toolchain của sách):

```bash
rustc --edition 2024 chapter-01/loi/tu_khoa_lam_ten.rs
```

Trình biên dịch dừng ở bước đọc cú pháp, và gợi ý luôn cách dùng `r#`:

```text
error: expected identifier, found keyword `match`
 --> chapter-01/loi/tu_khoa_lam_ten.rs:3:9
  |
3 |     let match = 1;
  |         ^^^^^ expected identifier, found keyword
  |
help: escape `match` to use it as an identifier
  |
3 |     let r#match = 1;
  |         ++
```

### 10. Hàm: viết, gọi và đọc

Hàm là đơn vị nhỏ nhất để đặt tên cho một việc. Ví dụ sau có bốn hàm ngoài `main`:

{{bin:chapter-01/ham_co_ban}}

{{out:chapter-01/ham_co_ban}}

**Đọc một chữ ký hàm.** Dòng đầu của hàm — gọi là *chữ ký* (*signature*) — đọc từ trái sang phải:

```rust
fn phi_giao_dich(so_tien: u64) -> u64
```

"Hàm tên `phi_giao_dich`, nhận **một tham số** tên `so_tien` kiểu `u64` (số nguyên không dấu 64 bit), **trả về** một `u64`." Đọc xong chữ ký là bạn biết cách gọi hàm mà không cần đọc thân. Đó cũng là lý do Rust **bắt buộc** ghi kiểu cho mọi tham số và cho kiểu trả về: bên trong thân hàm, trình biên dịch tự suy kiểu rất giỏi, nhưng chữ ký là hợp đồng giữa người viết và người gọi, nên phải viết ra.

Các thông báo lỗi trong chương được chép từ `rustc` 1.100.1, chạy trong thư mục `code`. Khối nào kết thúc bằng `...` là đã cắt bớt phần `help`/`note` phía sau; chạy lại lệnh để xem bản đầy đủ.

**Tham số và đối số.** *Tham số* (*parameter*) là tên biến trong chữ ký: `so_tien`. *Đối số* (*argument*) là giá trị cụ thể bạn truyền khi gọi: trong `phi_giao_dich(50_000)`, `50_000` là đối số, được gán vào tham số `so_tien`. Rust truyền đối số theo đúng thứ tự, không có tham số mặc định hay tham số đặt tên như Python. Truyền thiếu thì sao? File `loi/thieu_doi_so.rs` gọi `cong(2)` cho một hàm cần hai đối số:

```text
error[E0061]: this function takes 2 arguments but 1 argument was supplied
 --> chapter-01/loi/thieu_doi_so.rs:7:20
  |
7 |     println!("{}", cong(2));
  |                    ^^^^--- argument #2 of type `i32` is missing
...
```

**Kiểu trả về `()`.** Hàm `chao` không ghi `->`. Khi đó nó trả về `()`, đọc là *unit* — "không có giá trị gì có ý nghĩa", tương tự `void` của C. Hàm `main` của chúng ta cũng vậy.

**Biểu thức cuối, `return` và dấu chấm phẩy.** Đây là điểm khác C rõ nhất. Rust phân biệt:

- **câu lệnh** (*statement*): làm một việc, kết thúc bằng `;`, không cho ra giá trị — ví dụ `let phi = so_tien / 100;`;
- **biểu thức** (*expression*): tính ra một giá trị — ví dụ `a + b`, `cong(2, 3)`, hay cả một khối `{ ... }`.

Thân hàm là một khối, và **giá trị của khối là biểu thức cuối cùng không có `;`**. Vì vậy hàm `cong` chỉ cần `a + b` ở dòng cuối. Hàm `phi_giao_dich` dùng `return 0;` để **thoát sớm** khi số tiền bằng 0, còn dòng cuối `if phi < 1_000 { 1_000 } else { phi }` là một biểu thức — cũng không có `;` — nên nó là giá trị trả về. Quy ước của cộng đồng: dùng `return` để thoát sớm, dùng biểu thức cuối cho kết quả bình thường. Biến `binh_phuong` trong `main` cho thấy quy tắc này áp dụng cho mọi khối, không riêng thân hàm.

Thêm một dấu `;` vào dòng cuối theo thói quen C sẽ biến biểu thức thành câu lệnh, và hàm trả về `()` thay vì `i32`. File `loi/cham_phay_cuoi.rs` làm đúng điều đó:

```text
error[E0308]: mismatched types
 --> chapter-01/loi/cham_phay_cuoi.rs:2:28
  |
2 | fn cong(a: i32, b: i32) -> i32 {
  |    ----                    ^^^ expected `i32`, found `()`
  |    |
  |    implicitly returns `()` as its body has no tail or `return` expression
3 |     a + b;
  |          - help: remove this semicolon to return this value
```

Thông báo giải thích đủ cả nguyên nhân lẫn cách sửa: `help: remove this semicolon`. Chương 3 đi sâu hơn vào câu lệnh và biểu thức, và cho thấy `if`, `match`, `loop` cũng là biểu thức.

**Gọi hàm và đọc lồng nhau.** `tong_sau_phi(so_tien)` gọi `phi_giao_dich(so_tien)` bên trong. Khi đọc `so_tien + phi_giao_dich(so_tien)`, hãy tính từ trong ra ngoài: hàm bên trong chạy trước, kết quả trở thành một toán hạng của phép cộng. Hàm có thể được khai báo trước hay sau chỗ gọi đều được; Rust không cần "khai báo trước" như C.

**`println!` không phải hàm.** Vì sao phải có dấu `!`? Vì `println!` làm được những việc một hàm Rust không làm được:

| | Hàm (`fn`) | Macro (`println!`) |
|---|---|---|
| Số đối số | Cố định theo chữ ký | Tùy ý: `println!("x")`, `println!("{} + {} = {}", 1, 2, 3)` |
| Kiểu đối số | Cố định theo chữ ký | Bất kỳ kiểu nào in được |
| Khi nào chạy | Lúc chương trình chạy | **Mở rộng thành code** lúc biên dịch, rồi code đó chạy |
| Kiểm tra chuỗi định dạng | — | Lúc biên dịch: `{ten}` phải có biến `ten`, số `{}` phải khớp số đối số |

Thử viết nhầm `{tne}` thay vì `{ten}` (file `loi/println_thieu_bien.rs`):

```text
error[E0425]: cannot find value `tne` in this scope
 --> chapter-01/loi/println_thieu_bien.rs:4:26
  |
4 |     println!("Xin chao, {tne}!");
  |                          ^^^ not found in this scope
  |
help: a local variable with a similar name exists
...
```

Trong C, `printf("%s", 42)` là lời gọi hàm bình thường; trình biên dịch chỉ có thể *cảnh báo* nếu nó tình cờ hiểu chuỗi định dạng, và chương trình vẫn có thể sập lúc chạy. Macro là chủ đề của chương 18; tới đó, bạn chỉ cần nhớ: **thấy `!` sau tên là macro, không phải hàm**.

### 11. Biến: `let`, `mut`, phạm vi, shadowing, `const` và `static`

{{bin:chapter-01/bien_va_pham_vi}}

{{out:chapter-01/bien_va_pham_vi}}

**`let` và `mut`.** `let so_giao_dich = 3;` gắn tên `so_giao_dich` với giá trị 3, và tên đó giữ nguyên giá trị đến hết phạm vi. Muốn thay đổi, phải khai báo `let mut`, như `tong`. Đây là ngược với C, nơi mọi biến thay đổi được trừ khi bạn viết `const`. Quên `mut` (file `loi/gan_lai_bien_bat_bien.rs`):

```text
error[E0384]: cannot assign twice to immutable variable `tong`
 --> chapter-01/loi/gan_lai_bien_bat_bien.rs:4:5
  |
3 |     let tong = 0;
  |         ---- first assignment to `tong`
4 |     tong = tong + 100;
  |     ^^^^^^^^^^^^^^^^^ cannot assign twice to immutable variable
  |
help: consider making this binding mutable
  |
3 |     let mut tong = 0;
  |         +++
```

Mặc định bất biến biến chữ `mut` thành một tín hiệu cho người đọc: thấy `let tong = ...` trong một hàm dài, bạn biết chắc `tong` không đổi; thấy `let mut`, bạn biết phải để ý. Khai báo `mut` mà không bao giờ thay đổi, trình biên dịch sẽ cảnh báo.

**Biến cục bộ và khối lồng.** Mọi biến tạo bằng `let` là **biến cục bộ**: nó thuộc về khối `{ ... }` chứa nó, và hết hiệu lực ở dấu `}` đóng khối đó. Thân hàm là một khối; bạn có thể mở thêm khối lồng bất cứ đâu. Trong ví dụ, `y` sinh ra trong khối lồng và biến mất ở cuối khối. Dùng `y` bên ngoài (file `loi/het_pham_vi.rs`):

```text
error[E0425]: cannot find value `y` in this scope
 --> chapter-01/loi/het_pham_vi.rs:7:28
  |
7 |     println!("ngoai khoi: {y}");
  |                            ^
  |
help: the binding `y` is available in a different scope in the same function
...
```

Khối lồng hữu ích khi một biến tạm chỉ cần sống vài dòng: hết khối, tên đó không còn để ai dùng nhầm. Ở chương 4, bạn sẽ thấy dấu `}` còn quan trọng hơn thế: đó là chỗ Rust tự giải phóng bộ nhớ của giá trị.

**Shadowing.** Bạn có thể khai báo lại một tên bằng `let`. Biến mới **che** (*shadow*) biến cũ từ dòng đó trở đi:

- Trong khối lồng, `let x = x + y;` tạo một `x` mới bằng 15, chỉ trong khối. Ra ngoài khối, `x` cũ vẫn là 10 — output cho thấy rõ.
- Cùng một phạm vi, `dau_vao` lần lượt là `&str` có khoảng trắng, `&str` đã cắt khoảng trắng, rồi `u32`. Mỗi `let` tạo một biến **mới**, nên kiểu có thể đổi — điều `mut` không làm được, vì `mut` chỉ thay giá trị trong *cùng một* biến và kiểu của nó cố định.

Shadowing tiện khi biến đổi dữ liệu qua nhiều bước mà không phải đặt những tên gượng ép như `dau_vao_str`, `dau_vao_so`. Đừng lạm dụng nó để dùng một tên cho hai ý nghĩa khác nhau trong cùng một hàm dài.

{{fig:ch01-pham-vi}}

**`const` và `static` ở cấp module.** `PHI_TOI_THIEU` và `TEN_DICH_VU` được khai báo *bên ngoài* mọi hàm, ở cấp module (file nguồn là một module; chương 12 nói về module). Mọi hàm trong module đều đọc được chúng. Cả hai phải ghi rõ kiểu, tên viết HOA theo quy ước, và giá trị phải tính được lúc biên dịch.

- `const` là **hằng**: trình biên dịch chép giá trị vào mọi chỗ dùng; nó không có một địa chỉ cố định. Đây là lựa chọn mặc định cho giá trị cố định như giới hạn, hệ số, kích thước bộ đệm.
- `static` là **một giá trị duy nhất nằm ở một địa chỉ cố định** suốt vòng đời chương trình. Dùng khi bạn thật sự cần một vùng nhớ duy nhất — ví dụ một bộ đếm dùng chung, kết hợp với kiểu atomic (chương 15).

**Vì sao không có biến toàn cục tùy ý?** `let` chỉ dùng được bên trong hàm hoặc khối. Viết `let` ở cấp module (file `loi/let_ngoai_ham.rs`) là lỗi cú pháp, và thông báo nói thẳng ý đồ thiết kế:

```text
error: expected item, found keyword `let`
 --> chapter-01/loi/let_ngoai_ham.rs:2:1
  |
2 | let dem = 0;
  | ^^^
  | |
  | `let` cannot be used for global variables
  | help: consider using `static` or `const` instead of `let`
...
```

Còn `static mut` — một static thay đổi được — thì có tồn tại, nhưng mọi lần đọc hoặc ghi đều phải nằm trong khối `unsafe` (file `loi/static_mut.rs`):

```text
error[E0133]: use of mutable static is unsafe and requires unsafe block
 --> chapter-01/loi/static_mut.rs:5:5
  |
5 |     DEM += 1;
  |     ^^^ use of mutable static
  |
  = note: mutable statics can be mutated by multiple threads: aliasing violations or data races will cause undefined behavior
```

Từ edition 2024, ngay cả việc tạo tham chiếu `&DEM` tới một `static mut` cũng bị từ chối mặc định (lint `static_mut_refs`; ở edition 2021 chỉ là cảnh báo). Lý do nằm trong dòng `note`: mọi luồng và mọi hàm đều chạm được tới biến toàn cục, nên trình biên dịch không thể chứng minh không có hai nơi cùng ghi một lúc. Đó chính là data race mà Rust hứa loại bỏ. Biến toàn cục thay đổi tùy ý còn khiến code khó test và khó đọc; chương 23 cho thấy bản dịch máy móc từ C sang Rust thường mang theo đúng những biến như vậy. Rust vẫn cho bạn trạng thái dùng chung, nhưng qua công cụ an toàn: `const` cho giá trị cố định, `static` cùng kiểu atomic, `Mutex` hoặc `LazyLock` cho trạng thái chung có kiểm soát (chương 15), và `static mut` trong `unsafe` cho trường hợp thật sự cấp thấp (chương 19).

**Hàm lồng không bắt biến bên ngoài.** Rust cho phép khai báo một hàm *bên trong* hàm khác, như `tinh_phi` trong `main`. Nhưng hàm lồng chỉ là một hàm bình thường được giấu tên trong khối: nó thấy tham số của chính nó và các mục cấp module như `PHI_TOI_THIEU`, **không** thấy biến cục bộ của hàm bao ngoài. File `loi/ham_long_bat_bien.rs` thử dùng `he_so` của `main` trong một hàm lồng:

```text
error[E0434]: can't capture dynamic environment in a fn item
 --> chapter-01/loi/ham_long_bat_bien.rs:5:13
  |
5 |         n * he_so
  |             ^^^^^
  |
  = help: use the `|| { ... }` closure form instead
...
```

"Dynamic environment" là các biến cục bộ, có giá trị khác nhau mỗi lần hàm bao ngoài chạy. Gợi ý của trình biên dịch dẫn tới hai cách sửa: truyền `he_so` vào qua tham số, hoặc dùng **closure** — một hàm ẩn danh viết bằng `|tham_so| than`, có khả năng *bắt* (*capture*) biến từ nơi nó được tạo, như `nhan_he_so` ở cuối ví dụ. Closure bắt biến bằng cách nào — mượn đọc, mượn ghi hay lấy hẳn quyền sở hữu — là chủ đề của chương 11. Ở chương này chỉ cần phân biệt: **`fn` lồng không nhớ gì về môi trường; closure thì có.**

### 12. Trình biên dịch như một người review code

Bây giờ là ví dụ quan trọng nhất của chương: chính loại lỗi đã làm sập hệ thống của Minh, nhưng trong Rust.

{{bin:chapter-01/an_toan_bo_nho}}

{{out:chapter-01/an_toan_bo_nho}}

Chương trình tạo một vector chứa hai chuỗi, rồi lấy một **tham chiếu** (`&`) tới phần tử đầu tiên — tức là "mượn" nó để đọc. Sau đó vector được giải phóng bằng `drop`, nhưng chỉ *sau* lần cuối tham chiếu được dùng. Mọi thứ hợp lệ.

Bây giờ hãy làm thí nghiệm: bỏ dấu comment ở hai dòng `drop(ban_ghi)` và `println!("{dau_tien}")`, để vector bị giải phóng *trước* khi tham chiếu được dùng. File `loi/dung_sau_khi_giai_phong.rs` là phiên bản đã bỏ comment. Trình biên dịch trả lời:

```text
error[E0505]: cannot move out of `ban_ghi` because it is borrowed
 --> chapter-01/loi/dung_sau_khi_giai_phong.rs:5:10
  |
3 |     let ban_ghi = vec![String::from("an"), String::from("binh")];
  |         ------- binding `ban_ghi` declared here
4 |     let dau_tien = &ban_ghi[0];
  |                     ------- borrow of `ban_ghi` occurs here
5 |     drop(ban_ghi);
  |          ^^^^^^^ move out of `ban_ghi` occurs here
6 |     println!("{dau_tien}");
  |                -------- borrow later used here
...
```

Trình biên dịch chỉ ra ba vị trí: nơi bạn mượn (`&ban_ghi[0]`), nơi bạn giải phóng trong lúc đang mượn (`drop`), và nơi bạn còn dùng thứ đã mượn (`println!`). Nó không chỉ nói "có lỗi" — nó kể lại câu chuyện của lỗi. (Bên dưới còn một dòng `help` gợi ý `clone()`; đó là cách cho qua lỗi chứ không phải cách sửa thiết kế — chương 4 giải thích.)

Trong C++, đoạn code tương đương — lấy `const std::string&` trỏ vào phần tử của một `std::vector`, rồi để vector bị hủy — biên dịch bình thường. Chương trình tạo ra một **con trỏ treo** (*dangling pointer*): nó có thể in đúng, in rác, hoặc sập, tùy vùng nhớ cũ đã bị dùng lại hay chưa. Tệ nhất là trường hợp đầu tiên: chương trình chạy đúng trên máy bạn, qua mọi bài test, rồi sập trên production vào một đêm thứ Bảy.

{{fig:ch01-con-tro-treo}}

:::can-than Biên dịch được chưa chắc là đúng
Ở ngôn ngữ nào câu này cũng đúng, kể cả Rust. Khác biệt nằm ở *loại* lỗi còn sót lại. Với Rust an toàn, thứ còn lại là lỗi bạn có thể tìm bằng test và đọc code: tính sai phí, quên một điều kiện. Không còn loại lỗi lúc hiện lúc ẩn tùy theo bộ nhớ hôm đó được xếp thế nào.
:::

Mỗi lỗi biên dịch có mã số dạng `E0505`. Chạy `rustc --explain E0505` để đọc giải thích đầy đủ, kèm ví dụ và cách sửa. Hãy tập thói quen đó ngay từ bây giờ.

## Góc chuyên sâu: kiểm chứng bảng từ khóa và các ví dụ lỗi

Bảng từ khóa ở mục 9 không chép tay rồi tin. Package `chapter-01` có một integration test, `code/chapter-01/tests/vi_du_loi.rs`, gọi chính `rustc` của toolchain sách:

- đọc ba danh sách `STRICT`, `RESERVED`, `WEAK` trong `tu_khoa.rs` và kiểm số lượng 38, 14, 5;
- với **từng từ**, sinh một chương trình `let <từ> = 1;` và biên dịch ở edition 2024: mọi từ strict và reserved phải bị từ chối, mọi từ weak (trừ `'static`, vốn là lifetime) phải được chấp nhận;
- kiểm hiệu ứng của edition: `async`, `await`, `dyn`, `try`, `gen` làm tên được ở edition 2015; `gen` làm tên được ở edition 2021;
- kiểm `println`, `vec`, `main`, `String`, `i32`, `Option` làm tên biến được;
- biên dịch mười file trong `code/chapter-01/loi/` và kiểm mỗi file thất bại với đúng mã lỗi mà chương này trích.

Chạy toàn bộ từ thư mục `code`:

```bash
cargo test -p chapter-01
```

Kết quả mong đợi là dòng `test result: ok. 2 passed` cho file `vi_du_loi`. Nếu một phiên bản Rust tương lai thêm từ khóa, hoặc đổi thông báo lỗi, test này hỏng trước khi độc giả kịp thấy sách sai.

Vì sao việc kiểm này đáng làm? Vì "Rust có bao nhiêu từ khóa" là câu hỏi mà nhiều tài liệu trả lời khác nhau — do khác edition, do đếm hay không đếm `_`, do gộp hay tách weak. Cách đáng tin nhất là hỏi chính trình biên dịch.

## Góc chuyên sâu: "an toàn" nghĩa chính xác là gì?

Rust đảm bảo rằng code **không dùng `unsafe`** không thể gây ra *hành vi không xác định*: không đọc hay ghi ra ngoài vùng nhớ hợp lệ, không dùng bộ nhớ đã giải phóng, không giải phóng hai lần, không đọc bộ nhớ chưa khởi tạo, không có data race giữa các luồng.

Rust **không** đảm bảo:

- **Không panic.** Truy cập `v[100]` khi vector chỉ có ba phần tử làm chương trình *panic* — dừng có kiểm soát với thông báo rõ ràng. Đó là lỗi, nhưng là lỗi an toàn: không dữ liệu nào bị đọc sai. Trong C, `v[100]` đọc một giá trị rác và chương trình chạy tiếp như không có gì.
- **Không rò rỉ bộ nhớ.** Rò rỉ là "an toàn" theo định nghĩa của Rust — lãng phí nhưng không gây UB (chương 14).
- **Không deadlock, không lỗi logic.** Rust không biết bạn muốn tính phí 1% hay 2%.

{{fig:ch01-ranh-gioi}}

Bên trong thư viện chuẩn có rất nhiều `unsafe` — `Vec` phải tự thao tác con trỏ thô để quản lý vùng nhớ. Ý tưởng của Rust không phải cấm hoàn toàn thao tác nguy hiểm, mà **gói chúng trong API an toàn đã được kiểm chứng kỹ**, để phần lớn code không cần đụng tới. Khi có lỗi bộ nhớ, bạn chỉ cần tìm trong các khối `unsafe` thay vì toàn bộ codebase. Chương 19 đi sâu vào chủ đề này.

## Lỗi thường gặp

- **Thêm `;` sau biểu thức cuối của hàm.** Lỗi `E0308 expected i32, found ()`. Bỏ dấu chấm phẩy, hoặc viết `return`.
- **Quên `mut`.** Lỗi `E0384`. Thêm `mut` nếu giá trị thật sự phải đổi; nếu chỉ cần một giá trị mới, cân nhắc shadowing bằng `let`.
- **Dùng biến sau khi khối của nó đã đóng.** Lỗi `E0425`. Khai báo biến ở khối ngoài, hoặc trả giá trị ra khỏi khối bằng biểu thức cuối.
- **Mong hàm lồng thấy biến của hàm ngoài.** Lỗi `E0434`. Truyền qua tham số, hoặc dùng closure.
- **Tìm cách tạo biến toàn cục bằng `let` hoặc `static mut`.** Dùng `const`; nếu cần trạng thái chung, đọc chương 15.
- **Nhầm macro với hàm, nhầm tên thư viện với từ khóa.** `println!` là macro; `String`, `Vec`, `main` là tên, không phải từ khóa.
- **Học Rust như "C++ có thêm luật".** Viết danh sách liên kết đôi bằng con trỏ ngay tuần đầu là cách nhanh nhất để bỏ cuộc. Hãy đi theo thứ tự các chương.
- **Đánh nhau với borrow checker bằng `.clone()` khắp nơi.** Clone chỉ để "cho qua lỗi biên dịch" thường che một thiết kế chưa ổn. Điều này đặc biệt đúng với code do AI sinh ra.
- **Đọc lướt thông báo lỗi.** Thông báo lỗi Rust dài, nhưng thường chứa sẵn cách sửa trong dòng `help:`.

## Bài tập

Mọi bài có code đều chạy được trong một package mới (`cargo new bai_tap`) hoặc trên <https://play.rust-lang.org> với edition 2024.

1. Sửa `xin_chao.rs` để in tổng các số chẵn từ 1 đến 100. Kết quả mong đợi: `2550`.
2. Viết `fn dien_tich(dai: u32, rong: u32) -> u32` và `fn chu_vi(dai: u32, rong: u32) -> u32`, gọi chúng trong `main` với `dai = 3`, `rong = 4`. Kết quả mong đợi: diện tích 12, chu vi 14. Chỉ ra đâu là tham số, đâu là đối số.
3. Sửa `loi/cham_phay_cuoi.rs` bằng hai cách: bỏ dấu `;`, và giữ dấu `;` nhưng dùng `return`. Chạy `cargo clippy` cho cách thứ hai và đọc nó nói gì.
4. Không chạy máy, đoán ba dòng in ra, rồi chạy để kiểm tra:

   ```rust
   fn main() {
       let a = 1;
       let a = a + 1;
       {
           let a = a * 10;
           println!("{a}");
       }
       println!("{a}");
       let mut b = a;
       b += 5;
       println!("{a} {b}");
   }
   ```

5. Sửa `loi/ham_long_bat_bien.rs` để in `63` bằng hai cách: (a) thêm tham số `he_so` cho hàm lồng; (b) thay hàm lồng bằng closure.
6. Từ nào dưới đây là từ khóa ở edition 2024, thuộc nhóm nào: `loop`, `Vec`, `union`, `yield`, `println`, `gen`, `Self`, `main`, `try`, `String`? Kiểm tra bằng cách thử `let <từ> = 1;`.
7. Bỏ comment hai dòng trong `an_toan_bo_nho.rs`, đọc thông báo lỗi, rồi chạy `rustc --explain E0505`. Viết lại bằng lời của bạn: lỗi là gì, và vì sao nó nguy hiểm trong C++? Nếu có trình biên dịch C++, viết lại đoạn đó với `std::vector<std::string>`, biên dịch với `-fsanitize=address` và so sánh lúc lỗi được phát hiện.
8. Nhờ một trợ lý AI viết một hàm C đảo ngược chuỗi tại chỗ, rồi một hàm Rust làm điều tương tự. Bản nào bạn tự tin hơn khi đưa vào production, và vì sao?

## Lời giải tham khảo

Lời giải bài 1–5 nằm trong một chương trình chạy thật, mỗi bài có `assert` kiểm kết quả:

{{bin:chapter-01/loi_giai_ch01}}

{{out:chapter-01/loi_giai_ch01}}

**Bài 1.** Vòng lặp và iterator cho cùng kết quả; chương 11 giải thích vì sao cách thứ hai không chậm hơn.

**Bài 2.** `dai` và `rong` là tham số; `3` và `4` là đối số.

**Bài 3.** Clippy báo `needless_return`: `return` ở dòng cuối hợp lệ nhưng không đúng phong cách Rust. Lời giải giữ nó lại có chủ đích, kèm `#[allow(clippy::needless_return)]`, để bạn so sánh.

**Bài 4.** In `20`, rồi `2`, rồi `2 7`. `a` trong khối là biến mới bằng `2 * 10`; ra khỏi khối, `a` của phạm vi ngoài vẫn là 2; `b` là một biến khả biến khác, nên `b += 5` không đổi `a`.

**Bài 5.** Cả hai cách cho 63. Cách (a) làm phụ thuộc hiện rõ trong chữ ký; cách (b) ngắn hơn khi logic chỉ dùng tại chỗ.

**Bài 6.** Strict: `loop`, `Self`. Reserved: `yield`, `gen`, `try`. Weak: `union`. Không phải từ khóa: `Vec`, `String` (tên trong thư viện chuẩn), `println` (tên macro), `main` (tên hàm quy ước).

**Bài 7.** Trong C++, `drop` tương ứng lúc vector bị hủy. Tham chiếu vẫn giữ địa chỉ cũ, còn bộ cấp phát có thể đã giao vùng đó cho người khác. AddressSanitizer báo `heap-use-after-free` *khi dòng lỗi thật sự chạy*; nếu test không đi qua dòng đó, nó im lặng. Trình biên dịch Rust báo mà không cần chạy dòng nào.

**Bài 8** không có đáp án duy nhất. Với bản C, hãy kiểm ba điểm: chuỗi rỗng (`strlen(s) - 1` bị quay vòng), chuỗi tiếng Việt (đảo từng byte làm hỏng UTF-8), và người gọi truyền chuỗi hằng `"abc"` nằm ở vùng chỉ đọc.

## Tóm tắt

- Ngôn ngữ lập trình là hệ ký hiệu có cú pháp và ngữ nghĩa, được dịch xuống mã máy. Ngữ nghĩa quyết định loại lỗi nào có thể tồn tại.
- C và C++ nhanh nhưng để lỗi bộ nhớ lọt tới lúc chạy; ngôn ngữ có GC an toàn nhưng cần runtime. Rust đạt cả hai bằng cách kiểm tra ownership lúc biên dịch. Khoảng 70% lỗ hổng ở Microsoft và Chrome là lỗi bộ nhớ; AI làm việc viết lại rẻ hơn, Rust làm việc kiểm chứng rẻ hơn.
- Ở edition 2024 (edition của repo), Rust có 38 strict keyword cộng ký hiệu `_`, 14 reserved và 5 weak; 53 mục bị cấm làm tên. `println!` là macro; `String`, `Vec`, `main` là tên, không phải từ khóa.
- Hàm khai báo bằng `fn`, mọi tham số và kiểu trả về phải ghi rõ. Giá trị trả về là biểu thức cuối không có `;`; `return` để thoát sớm.
- Biến bất biến mặc định, `mut` để thay đổi; biến cục bộ sống tới hết khối; shadowing tạo biến mới, có thể đổi kiểu. `const`/`static` ở cấp module thay cho biến toàn cục; `static mut` cần `unsafe`.
- Hàm lồng không bắt biến cục bộ bên ngoài; closure thì có (chương 11).

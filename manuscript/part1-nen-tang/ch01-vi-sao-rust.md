---
chapter: 1
title: "Rust là gì và vì sao cả ngành đang chuyển dịch"
part: 1
code: code/chapter-01
summary: "Sáu mươi năm đánh đổi giữa tốc độ và an toàn, một chiếc thang máy hỏng, và lý do AI khiến làn sóng chuyển sang Rust tăng tốc."
---

# Chương 1. Rust là gì và vì sao cả ngành đang chuyển dịch

## Mục tiêu

Chương này chưa dạy nhiều cú pháp. Nó trả lời câu hỏi mà anh Khoa đặt ra trong buổi họp sau đêm hệ thống sập: *tại sao lại là Rust, và tại sao lại là bây giờ?* Đọc xong, bạn sẽ:

- thấy được Rust đứng ở đâu trong lịch sử hơn sáu mươi năm của các ngôn ngữ lập trình, và nó giải quyết bài toán nào mà các thế hệ trước để lại;
- hiểu vì sao từ khoảng năm 2022, các tổ chức lớn nhất thế giới — và cả chính phủ — bắt đầu khuyến nghị chuyển sang ngôn ngữ an toàn bộ nhớ;
- hiểu vì sao AI viết code lại làm làn sóng này *tăng tốc* thay vì làm nó chậm lại;
- chạy chương trình Rust đầu tiên và tận mắt thấy trình biên dịch chặn một lỗi bộ nhớ mà C và C++ cho qua.

## Câu chuyện: con số 70%

Buổi họp rút kinh nghiệm sáng thứ Hai kéo dài hơn dự kiến. Minh trình bày nguyên nhân: thư viện phân tích dữ liệu thẻ viết bằng C cấp phát một bộ đệm 32 byte cho một trường mà tài liệu đặc tả nói "tối đa 32 ký tự". Ngân hàng đối tác cập nhật hệ thống, gửi 34 ký tự. Vòng lặp `strcpy` ghi tràn hai byte, đè lên phần thông tin quản lý của bộ cấp phát bộ nhớ ngay sau đó. Lần giải phóng tiếp theo, bộ cấp phát phát hiện cấu trúc heap bị hỏng và giết tiến trình.

— Vậy chỉ cần sửa thành 34 byte là xong? — anh Khoa hỏi.

Chị Lan lắc đầu, mở máy chiếu một trang web. Đó là bài viết năm 2019 của Trung tâm Ứng cứu An ninh Microsoft (MSRC): khoảng **70%** các lỗ hổng bảo mật mà Microsoft gán mã CVE mỗi năm là lỗi **an toàn bộ nhớ** ([MSRC, 2019](https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/)). Ngay bên dưới, chị dán thêm trang của nhóm Chromium: khoảng 70% lỗi bảo mật nghiêm trọng của trình duyệt Chrome cũng thuộc loại này ([Chromium Memory Safety](https://www.chromium.org/Home/chromium-security/memory-safety/)).

— Microsoft và Google có những kỹ sư giỏi nhất thế giới, có công cụ phân tích tĩnh, có fuzzing chạy hàng nghìn máy, có quy trình review nghiêm ngặt nhất. Vậy mà bảy trên mười lỗ hổng vẫn là cùng một loại lỗi. Mình sửa 34 byte hôm nay, tháng sau sẽ là chỗ khác. Vấn đề không nằm ở con người. Vấn đề nằm ở chỗ ngôn ngữ *cho phép* viết ra những dòng code như vậy, và trình biên dịch vui vẻ chấp nhận chúng.

Để hiểu vì sao lời giải của chị Lan lại là Rust, chúng ta cần quay ngược lại khá xa.

## Kiến thức

### 1. Sáu mươi năm đi tìm sự cân bằng

Lịch sử ngôn ngữ lập trình, nếu nhìn từ trên cao, là lịch sử của một cuộc giằng co giữa hai mong muốn: **kiểm soát máy tính thật chặt** để có tốc độ, và **được bảo vệ khỏi chính sai lầm của mình** để có sự an toàn. Mỗi thế hệ ngôn ngữ là một điểm cân bằng khác nhau.

**Những năm 1950–1960: thoát khỏi mã máy.** Lập trình viên đầu tiên viết thẳng mã máy và hợp ngữ. FORTRAN (1957, John Backus ở IBM) chứng minh rằng một trình biên dịch có thể sinh ra mã gần nhanh như hợp ngữ viết tay, và thế là lập trình "bậc cao" ra đời. COBOL (1959) mang lập trình vào thế giới kinh doanh — và đến hôm nay, nhiều hệ thống ngân hàng vẫn còn chạy COBOL.

**1972: C và thời đại của hệ thống.** Dennis Ritchie ở Bell Labs tạo ra C để viết lại hệ điều hành Unix. Triết lý của C là *tin tưởng lập trình viên*: bạn được cấp con trỏ trỏ vào bất kỳ đâu trong bộ nhớ, bạn tự cấp phát và tự giải phóng, trình biên dịch không hỏi han gì thêm. Triết lý ấy cho C một sức mạnh khổng lồ — gần như mọi hệ điều hành, cơ sở dữ liệu, trình thông dịch, firmware mà bạn dùng hôm nay đều được viết bằng C hoặc hậu duệ của nó. Nhưng nó cũng là nguồn gốc của con số 70% kia.

**1985: C++ và trừu tượng không mất phí.** Bjarne Stroustrup bổ sung lớp, template, và sau này là RAII (tự giải phóng tài nguyên khi đối tượng ra khỏi phạm vi) vào C. C++ mang lại nguyên tắc *zero-cost abstraction*: những gì bạn không dùng, bạn không phải trả giá; những gì bạn dùng, bạn không thể viết tay nhanh hơn. Game engine, trình duyệt, hệ thống giao dịch tài chính tần suất cao đều chọn C++. Nhưng C++ vẫn thừa hưởng toàn bộ con trỏ thô của C — và thêm vào đó vài chục cách mới để tự bắn vào chân mình.

**1991–1995: kỷ nguyên của bộ thu gom rác.** Python (1991, Guido van Rossum), Java (1995, James Gosling ở Sun Microsystems) và JavaScript (1995, Brendan Eich viết phiên bản đầu tiên trong mười ngày) cùng chọn một lời giải triệt để: **lấy quyền quản lý bộ nhớ khỏi tay lập trình viên**. Một bộ thu gom rác (*garbage collector* — GC) chạy song song với chương trình, tự tìm và giải phóng những vùng nhớ không còn ai dùng. Không còn con trỏ treo, không còn giải phóng hai lần. Đổi lại, chương trình cần một runtime lớn, tốn nhiều bộ nhớ hơn, và thỉnh thoảng phải dừng lại — có khi vài mili giây, có khi vài giây — để GC dọn dẹp. Với phần lớn ứng dụng doanh nghiệp và web, đó là cái giá rất đáng. Java thống trị doanh nghiệp, JavaScript thống trị trình duyệt, Python thống trị khoa học dữ liệu.

Năm 2009, Tony Hoare — người phát minh ra tham chiếu `null` năm 1965 — đứng trước khán giả hội thảo QCon và gọi phát minh đó là *"sai lầm tỉ đô của tôi"*. Lỗi `NullPointerException` và các họ hàng của nó, theo ông, đã gây ra thiệt hại không đếm xuể. Lời thú nhận ấy sẽ ảnh hưởng trực tiếp đến thiết kế của Rust: Rust không có `null`.

**2009: Go và sự đơn giản.** Robert Griesemer, Rob Pike và Ken Thompson (một trong những người tạo ra Unix và ngôn ngữ B — tiền thân của C) công bố Go tại Google. Go có GC, nhưng được thiết kế cho máy chủ mạng: biên dịch rất nhanh, goroutine nhẹ, cú pháp tối giản. Docker, Kubernetes và một thế hệ hạ tầng đám mây được viết bằng Go. Đây cũng là ngôn ngữ mà Minh dùng mỗi ngày.

Đến cuối những năm 2000, thế giới lập trình được chia làm hai: **ngôn ngữ nhanh nhưng nguy hiểm** (C, C++) cho hệ điều hành, trình duyệt, cơ sở dữ liệu, firmware; và **ngôn ngữ an toàn nhưng cần runtime** (Java, Go, Python, JavaScript, C#) cho mọi thứ còn lại. Ai cũng ngầm hiểu: muốn có cả hai là điều không thể.

{{fig:ch01-can-bang}}

### 2. Một chiếc thang máy hỏng và một ngôn ngữ ra đời

Năm 2006, Graydon Hoare, một lập trình viên 29 tuổi làm việc tại Mozilla, về đến căn hộ ở Vancouver và phát hiện thang máy của tòa nhà lại hỏng — lần thứ không biết bao nhiêu. Anh phải leo bộ hai mươi mốt tầng. Vừa leo, anh vừa bực bội nghĩ: phần mềm điều khiển thang máy gần như chắc chắn viết bằng C hoặc C++, và gần như chắc chắn lỗi là một lỗi bộ nhớ. *Chúng ta, những người làm máy tính, thậm chí không làm nổi một chiếc thang máy chạy ổn định mà không bị sập.* Câu chuyện này được chính Hoare kể lại trong bài phỏng vấn của MIT Technology Review năm 2023.

Tối hôm đó, anh bắt đầu viết một ngôn ngữ mới như dự án cá nhân và đặt tên là Rust — theo tên một loài nấm gỉ sắt (*rust fungi*), những sinh vật mà anh mô tả là "được thiết kế quá mức để sinh tồn".

Mozilla bắt đầu tài trợ cho Rust năm 2009 và công bố nó năm 2010. Mozilla có lý do rất thực tế: Firefox là hàng triệu dòng C++, và mỗi bản vá bảo mật là một lỗi bộ nhớ. Họ cần một ngôn ngữ để viết engine trình duyệt thế hệ mới — dự án Servo — vừa nhanh như C++, vừa tận dụng được CPU nhiều nhân mà không sợ data race.

Năm năm tiếp theo, ngôn ngữ thay đổi chóng mặt. Phiên bản đầu có bộ thu gom rác, có green thread như Go — và cả hai đều bị loại bỏ, vì nhóm phát triển dần nhận ra lời giải thật sự nằm ở chỗ khác: **một hệ thống kiểu có thể chứng minh, ngay lúc biên dịch, rằng chương trình không bao giờ dùng bộ nhớ sai cách**. Ý tưởng ấy, gọi là *ownership* và *borrowing*, là trái tim của Rust và là chủ đề của chương 4 và 5.

Ngày **15/5/2015**, Rust 1.0 được phát hành với một lời cam kết quan trọng: *ổn định không lùi bước* — code viết cho Rust 1.0 sẽ tiếp tục biên dịch với mọi phiên bản 1.x sau đó. Từ đó, Rust phát hành phiên bản mới đều đặn mỗi sáu tuần. Cuốn sách này dùng phiên bản 1.100.1, ra mắt cuối tháng 11/2026 — phiên bản thứ một trăm sau 1.0.

Để thay đổi cú pháp mà không phá vỡ cam kết, Rust dùng cơ chế **edition**: 2015, 2018, 2021 và 2024. Mỗi crate (gói thư viện) tự chọn edition của mình, và các crate khác edition vẫn dùng chung được với nhau. Bạn sẽ thấy dòng `edition = "2024"` trong mọi dự án của sách.

Năm 2021, Mozilla chuyển giao Rust cho **Rust Foundation**, một tổ chức phi lợi nhuận độc lập với các thành viên sáng lập gồm AWS, Google, Huawei, Microsoft và Mozilla. Rust không còn là ngôn ngữ của riêng một công ty nào.

{{fig:ch01-lich-su}}

### 3. Từ "ngôn ngữ được yêu thích" đến "ngôn ngữ được khuyến nghị"

Từ năm 2016, Rust liên tục đứng đầu hạng mục "ngôn ngữ được yêu thích/ngưỡng mộ nhất" trong khảo sát lập trình viên thường niên của Stack Overflow. Nhưng được yêu thích khác với được dùng trong production. Bước ngoặt thật sự đến khi những tổ chức lớn bắt đầu công bố kết quả:

- **2020–2022:** Discord công bố việc chuyển một dịch vụ từ Go sang Rust và loại bỏ các đợt tăng vọt độ trễ do GC. Cloudflare, Dropbox, Figma, npm lần lượt kể câu chuyện tương tự (chương 24).
- **12/2022:** Linux 6.1 trở thành phiên bản nhân Linux đầu tiên chấp nhận code Rust — sau ba mươi mốt năm chỉ có C và một chút hợp ngữ (chương 25).
- **2022–2023:** Cơ quan An ninh Quốc gia Mỹ (NSA) và Cơ quan An ninh Mạng và Hạ tầng Mỹ (CISA) phát hành hướng dẫn khuyến nghị các tổ chức chuyển sang ngôn ngữ an toàn bộ nhớ, trong đó Rust được nêu tên.
- **2/2024:** Văn phòng Giám đốc An ninh Mạng Quốc gia thuộc Nhà Trắng (ONCD) công bố báo cáo *"Back to the Building Blocks"*, kêu gọi ngành phần mềm giảm dần việc dùng ngôn ngữ không an toàn bộ nhớ.
- **9/2024:** Google công bố rằng tỉ lệ lỗ hổng an toàn bộ nhớ trong Android giảm từ **76% năm 2019 xuống 24% năm 2024**, chủ yếu nhờ viết code *mới* bằng ngôn ngữ an toàn như Rust và Kotlin, không cần viết lại code cũ ([Google Security Blog](https://security.googleblog.com/2024/09/eliminating-memory-safety-vulnerabilities-Android.html)).

Con số của Google đặc biệt đáng chú ý vì nó trả lời nỗi sợ lớn nhất của mọi CTO: *"chúng tôi có hàng triệu dòng code cũ, không thể viết lại hết."* Bạn không cần viết lại hết. Lỗ hổng tập trung trong code mới và code mới sửa; chỉ cần chặn dòng chảy đó, tỉ lệ lỗi giảm rất nhanh.

{{fig:ch01-android}}

:::hoi Nếu code cũ vẫn còn lỗi, vì sao chỉ viết code mới bằng Rust lại đủ?
Vì lỗ hổng có "tuổi thọ". Code càng cũ thì càng được chạy nhiều, fuzz nhiều, vá nhiều, nên lỗi còn sót lại thưa dần. Phần lớn lỗ hổng mới nằm trong những dòng vừa được viết hoặc vừa được sửa. Khi nguồn sinh lỗi ấy chuyển sang ngôn ngữ an toàn, lượng lỗi cũ giảm dần tự nhiên mà gần như không có lỗi mới bù vào. Google gọi đây là lý do ưu tiên *code mới* hơn là viết lại hàng loạt.
:::

### 4. Yếu tố mới: AI viết code

Đến đây, Vy chen vào buổi họp với câu hỏi mà chính cô cũng chưa chắc câu trả lời:

— Nhưng bây giờ em dùng AI agent viết code gần như mỗi ngày. Nếu AI viết code, thì ngôn ngữ nào còn quan trọng nữa không ạ?

Đây là câu hỏi đáng để dừng lại, vì câu trả lời có lẽ ngược với trực giác.

Khi AI viết phần lớn code, **điểm nghẽn không còn là việc gõ code, mà là việc kiểm chứng code đúng**. Một mô hình AI có thể sinh ra một nghìn dòng C trông rất hợp lý trong vài giây. Nhưng mô hình AI mắc đúng những lỗi mà con người mắc: quên giải phóng bộ nhớ ở một nhánh lỗi, dùng con trỏ sau khi vector bị cấp phát lại, truy cập biến dùng chung từ hai luồng mà không khóa. Với C, những dòng code ấy biên dịch êm ru. Người review phải tự tìm ra lỗi — và con người rất kém trong việc tìm lỗi bộ nhớ bằng mắt, nhất là trong code mình không tự viết.

Với Rust, phần lớn những lỗi đó **không biên dịch được**. Trình biên dịch trả về thông báo có mã lỗi, có vị trí chính xác, thường có cả gợi ý sửa. Thông báo đó lại chính là đầu vào hoàn hảo cho AI: agent đọc lỗi, sửa, biên dịch lại, lặp đến khi qua. Vòng lặp *AI sinh code → trình biên dịch Rust kiểm chứng → AI sửa* tự động loại bỏ cả một lớp lỗi trước khi con người phải nhìn vào. Con người được giải phóng để review những gì thật sự cần con người: logic nghiệp vụ, thiết kế, hiệu năng.

{{fig:ch01-vong-ai}}

Có thêm hai lý do khiến AI và Rust hợp nhau:

- **Hệ kiểu của Rust là tài liệu mà máy đọc được.** Chữ ký `fn tim(ds: &[GiaoDich]) -> Option<&GiaoDich>` nói cho AI (và người) biết chính xác: hàm chỉ đọc danh sách, có thể không tìm thấy, và kết quả trỏ vào chính danh sách đó. Một hàm C tương đương `GiaoDich* tim(GiaoDich* ds, int n)` để lại mọi câu hỏi cho tài liệu — mà tài liệu thì thường không có.
- **Chi phí viết lại giảm mạnh.** Lý do số một để không chuyển một hệ thống cũ sang ngôn ngữ mới luôn là "không đủ người, không đủ thời gian". AI không làm việc chuyển đổi trở nên miễn phí, nhưng nó biến bản nháp đầu tiên từ việc của nhiều tháng thành việc của nhiều ngày. Phần còn lại — kiểm chứng — chính là thứ Rust và bộ test của hệ thống cũ làm tốt.

Năm 2024, Cơ quan Dự án Nghiên cứu Tiên tiến Quốc phòng Mỹ (DARPA) khởi động chương trình **TRACTOR** — *Translating All C to Rust* — để nghiên cứu cách tự động dịch code C cũ sang Rust an toàn, kết hợp phân tích chương trình và mô hình ngôn ngữ lớn. Một chương trình nghiên cứu quốc phòng với cái tên tham vọng như vậy cho thấy hướng đi của cả ngành.

Chị Lan tóm lại cho Vy:

— AI làm cho việc *viết* code rẻ đi. Rust làm cho việc *tin* code rẻ đi. Kết hợp hai thứ đó, chuyện viết lại những phần quan trọng nhất của hệ thống, vốn trước đây chỉ là giấc mơ, trở thành một kế hoạch có thể làm.

Tất nhiên, câu chuyện không màu hồng hoàn toàn. AI viết Rust kém hơn viết Python hay JavaScript, vì có ít code Rust để học hơn; nó hay "đánh nhau" với borrow checker bằng cách thêm `.clone()` khắp nơi, hoặc tệ hơn, bọc mọi thứ trong `unsafe`. Người dùng AI vẫn cần hiểu Rust đủ sâu để nhận ra code tốt và code tệ. Đó là lý do cuốn sách này tồn tại.

### 5. Rust ở đâu trên bản đồ ngôn ngữ hôm nay

Bảng sau đặt Rust cạnh những ngôn ngữ mà bạn có thể đang dùng. Hãy đọc kỹ cả những dòng Rust không thắng:

| | C/C++ | Go | Java/C# | Python | **Rust** |
|---|---|---|---|---|---|
| Quản lý bộ nhớ | Thủ công | GC | GC | GC + đếm tham chiếu | **Ownership, kiểm tra lúc biên dịch** |
| An toàn bộ nhớ | Không đảm bảo | Có | Có | Có | **Có (ngoài khối `unsafe`)** |
| Data race | Không chặn | Phát hiện lúc chạy (race detector) | Không chặn | GIL che giấu | **Chặn lúc biên dịch** |
| `null` | Có | Có (`nil`) | Có | Có (`None`) | **Không — dùng `Option`** |
| Hiệu năng | Cao nhất | Cao | Cao (sau JIT) | Thấp | **Ngang C/C++** |
| Runtime đi kèm | Gần như không | Có (GC, scheduler) | JVM/CLR | Trình thông dịch | **Gần như không** |
| Chạy trong nhân/firmware | Có | Khó | Khó | Không | **Có (`no_std`)** |
| Tốc độ học | Trung bình/khó | Dễ | Trung bình | Dễ | **Khó lúc đầu** |
| Thời gian biên dịch | Trung bình | Rất nhanh | Nhanh | — | **Chậm** |

Hai dòng cuối là cái giá thật của Rust, và cuốn sách sẽ không giấu điều đó. Tuần đầu học Rust, bạn sẽ thấy trình biên dịch như một người kiểm duyệt khó tính, từ chối những đoạn code mà ở ngôn ngữ khác "chạy được mà". Những dự án lớn mất vài phút để biên dịch lại từ đầu. Nếu bài toán của bạn là một script xử lý dữ liệu chạy một lần, hay một ứng dụng CRUD nội bộ, Python hay Go vẫn có thể là lựa chọn tốt hơn. Chương 23 sẽ bàn kỹ khi nào *không nên* chuyển sang Rust.

### 6. Ba trụ cột của Rust

Mọi thứ bạn học trong cuốn sách này đều xoay quanh ba ý tưởng:

1. **Ownership và borrowing** (chương 4–5). Mỗi giá trị có đúng một chủ sở hữu; khi chủ ra khỏi phạm vi, giá trị được giải phóng — tự động, tất định, không cần GC. Bạn có thể cho mượn giá trị: nhiều người cùng mượn để *đọc*, hoặc đúng một người mượn để *ghi*, không bao giờ cả hai cùng lúc. Chỉ với quy tắc đó, trình biên dịch loại bỏ được con trỏ treo, giải phóng hai lần và data race.
2. **Hệ kiểu giàu biểu đạt** (chương 6–9). `enum` có thể mang dữ liệu; `Option<T>` thay cho `null`; `Result<T, E>` thay cho exception và mã lỗi; trait thay cho kế thừa. Trình biên dịch buộc bạn xử lý mọi trường hợp — kể cả trường hợp "không có giá trị" và "có lỗi".
3. **Trừu tượng không mất phí** (chương 11, 21). Iterator, closure, generic được biên dịch thành mã máy nhanh như vòng lặp viết tay. Bạn viết code bậc cao mà không phải hy sinh tốc độ.

### 7. Chương trình đầu tiên

Đủ lịch sử rồi. Hãy viết code. (Nếu bạn chưa cài Rust, chương 2 hướng dẫn chi tiết; bạn có thể đọc lướt phần này trước rồi quay lại chạy sau.)

{{bin:chapter-01/xin_chao}}

{{out:chapter-01/xin_chao}}

Mười mấy dòng code này đã chứa vài nét đặc trưng của Rust:

- `fn main()` là điểm bắt đầu của chương trình, giống C và Go.
- `println!` có dấu chấm than vì nó là **macro**, không phải hàm. Macro này kiểm tra chuỗi định dạng *ngay lúc biên dịch*: nếu bạn viết `{ten}` mà không có biến nào tên `ten`, chương trình không biên dịch được. Trong C, `printf("%s", 42)` biên dịch bình thường và có thể làm sập chương trình lúc chạy.
- `let` tạo biến **bất biến**. Muốn thay đổi giá trị, bạn phải nói rõ bằng `let mut`. Mặc định là an toàn; ngoại lệ phải được viết ra để người đọc nhìn thấy.
- `1..=10` là dãy số từ 1 đến 10, bao gồm cả 10. `iter().enumerate()` trả về từng cặp (chỉ số, phần tử). Đây là iterator — chủ đề của chương 11 — và chúng được biên dịch thành vòng lặp nhanh như C.

:::meo Chạy thử mà không cần cài gì
Trang <https://play.rust-lang.org> biên dịch và chạy Rust ngay trong trình duyệt. Dán ví dụ vào, sửa một dòng, bấm Run. Rất tiện khi bạn đang đọc sách trên điện thoại hoặc muốn gửi một đoạn code nhỏ cho đồng nghiệp.
:::

### 8. Trình biên dịch như một người review code

Bây giờ là ví dụ quan trọng nhất của chương: chính loại lỗi đã làm sập hệ thống của Minh, nhưng trong Rust.

{{bin:chapter-01/an_toan_bo_nho}}

{{out:chapter-01/an_toan_bo_nho}}

Chương trình tạo một vector chứa hai chuỗi, rồi lấy một **tham chiếu** (`&`) tới phần tử đầu tiên — tức là "mượn" nó để đọc. Sau đó vector được giải phóng bằng `drop`, nhưng chỉ *sau* lần cuối cùng tham chiếu được dùng. Mọi thứ hợp lệ.

Bây giờ hãy làm thí nghiệm: bỏ dấu comment ở hai dòng `drop(ban_ghi)` và `println!("{dau_tien}")`, để vector bị giải phóng *trước* khi tham chiếu được dùng. Chạy `cargo build`, và trình biên dịch trả lời:

```text
error[E0505]: cannot move out of `ban_ghi` because it is borrowed
  |     let dau_tien = &ban_ghi[0];
  |                    ------- borrow of `ban_ghi` occurs here
  |     drop(ban_ghi);
  |          ^^^^^^^ move out of `ban_ghi` occurs here
  |     println!("{dau_tien}");
  |               ---------- borrow later used here
```

Hãy đọc thông báo lỗi chậm rãi, vì bạn sẽ gặp nó rất nhiều lần. Trình biên dịch chỉ ra ba vị trí: nơi bạn mượn (`&ban_ghi[0]`), nơi bạn giải phóng trong lúc đang mượn (`drop`), và nơi bạn còn dùng thứ đã mượn (`println!`). Nó không chỉ nói "có lỗi" — nó kể lại câu chuyện của lỗi.

Trong C++, đoạn code tương đương — lấy `const std::string&` trỏ vào phần tử của một `std::vector`, rồi để vector bị hủy — biên dịch bình thường. Chương trình tạo ra một **con trỏ treo** (*dangling pointer*): nó có thể in đúng, có thể in ra rác, có thể làm sập chương trình, tùy vào việc vùng nhớ cũ đã bị ai đó dùng lại hay chưa. Tệ nhất là trường hợp đầu tiên: chương trình chạy đúng trên máy bạn, qua mọi bài test, rồi sập trên production vào một đêm thứ Bảy. Đó chính xác là loại lỗi mà chị Lan nói "ngôn ngữ cho phép xảy ra".

{{fig:ch01-con-tro-treo}}

:::can-than Biên dịch được chưa chắc là đúng
Ở ngôn ngữ nào câu này cũng đúng, kể cả Rust. Khác biệt nằm ở *loại* lỗi còn sót lại. Với Rust an toàn, thứ còn lại là lỗi bạn có thể tìm bằng test và đọc code: tính sai thuế, quên một điều kiện. Không còn loại lỗi lúc hiện lúc ẩn tùy theo bộ nhớ hôm đó được xếp thế nào.
:::

Mỗi lỗi biên dịch của Rust có một mã số. Chạy `rustc --explain E0505` để đọc giải thích đầy đủ, kèm ví dụ và cách sửa. Hãy tập thói quen đó ngay từ bây giờ.

## Góc chuyên sâu: "an toàn" nghĩa chính xác là gì?

Khi người ta nói "Rust an toàn", họ có ý rất cụ thể, và điều quan trọng là bạn hiểu đúng giới hạn của nó.

Rust đảm bảo rằng code **không dùng `unsafe`** không thể gây ra *hành vi không xác định* (undefined behavior — UB). Cụ thể: không đọc hay ghi ra ngoài vùng nhớ hợp lệ, không dùng bộ nhớ đã giải phóng, không giải phóng hai lần, không đọc bộ nhớ chưa khởi tạo, không có data race giữa các luồng.

Rust **không** đảm bảo:

- **Không panic.** Truy cập `v[100]` khi vector chỉ có ba phần tử sẽ làm chương trình *panic* — dừng lại có kiểm soát với thông báo rõ ràng. Đó là một lỗi, nhưng là lỗi an toàn: không có dữ liệu nào bị đọc sai, không có kẻ tấn công nào lợi dụng được. So sánh với C, nơi `v[100]` đọc một giá trị rác và chương trình tiếp tục chạy như không có gì.
- **Không rò rỉ bộ nhớ.** Rò rỉ là "an toàn" theo định nghĩa của Rust — nó lãng phí nhưng không gây UB. Thực tế rò rỉ hiếm khi xảy ra vô tình, nhưng bạn có thể cố tình gây ra (chương 14).
- **Không deadlock, không lỗi logic.** Rust không biết bạn muốn tính thuế 10% hay 8%.

{{fig:ch01-ranh-gioi}}

Bên trong thư viện chuẩn của Rust có rất nhiều `unsafe` — ví dụ, `Vec` phải tự thao tác con trỏ thô để quản lý vùng nhớ của nó. Ý tưởng của Rust không phải là cấm hoàn toàn những thao tác nguy hiểm, mà là **gói chúng trong một API an toàn đã được kiểm chứng kỹ**, để phần lớn code còn lại không cần đụng tới. Khi có lỗi bộ nhớ, bạn chỉ cần tìm trong những khối `unsafe` — thường là vài phần trăm codebase — thay vì toàn bộ. Chương 19 đi sâu vào chủ đề này.

## Lỗi thường gặp

- **Học Rust như học "C++ có thêm luật".** Nhiều người có nền C++ cố viết danh sách liên kết đôi bằng con trỏ ngay tuần đầu, rồi bỏ cuộc vì borrow checker. Hãy đi theo thứ tự các chương; những cấu trúc dữ liệu kiểu đó để sau chương 14 và 19.
- **Đánh nhau với borrow checker bằng `.clone()` khắp nơi.** Sao chép dữ liệu không sai, và đôi khi là lời giải đúng. Nhưng nếu bạn clone chỉ để "cho qua lỗi biên dịch", hãy đọc lại chương 4–5 — thường có một thiết kế tốt hơn. Điều này đặc biệt đúng với code do AI sinh ra.
- **Đọc lướt thông báo lỗi.** Thông báo lỗi Rust thường dài, nhưng đã chứa sẵn cách sửa trong dòng `help: ...`. Trình biên dịch Rust nổi tiếng là có thông báo lỗi tử tế nhất trong các ngôn ngữ hệ thống.
- **Kỳ vọng Rust giải quyết mọi vấn đề.** Rust loại bỏ một lớp lỗi rất lớn, nhưng không thay thế được test, review và hiểu biết về nghiệp vụ.

## Bài tập

1. Sửa `xin_chao.rs` để in tổng các số chẵn từ 1 đến 100.
2. Bỏ comment hai dòng trong `an_toan_bo_nho.rs`, đọc kỹ thông báo lỗi, rồi chạy `rustc --explain E0505`. Viết lại bằng lời của bạn: lỗi là gì, và vì sao nó nguy hiểm trong C++?
3. Viết lại `an_toan_bo_nho.rs` bằng C++ (`std::vector<std::string>`), biên dịch với `-fsanitize=address` và chạy. So sánh: lỗi được phát hiện lúc nào, và nếu không bật sanitizer thì sao?
4. Liệt kê ba phần mềm bạn dùng hằng ngày. Đoán xem chúng viết bằng ngôn ngữ gì, và nếu viết lại bằng Rust thì được gì, mất gì.
5. Nhờ một trợ lý AI viết một hàm C đảo ngược chuỗi tại chỗ, rồi một hàm Rust làm điều tương tự. Đọc kỹ cả hai: bản nào bạn tự tin hơn khi đưa vào production, và vì sao?

## Lời giải tham khảo

Bài 1 có thể viết bằng vòng lặp hoặc bằng iterator. Hai cách cho cùng kết quả; chương 11 giải thích vì sao cách thứ hai không chậm hơn.

{{bin:chapter-01/loi_giai_ch01}}

{{out:chapter-01/loi_giai_ch01}}

**Bài 2.** Trong C++, `drop` tương ứng với lúc vector bị hủy. Tham chiếu vẫn giữ địa chỉ cũ, còn bộ cấp phát có thể đã giao vùng đó cho người khác. Đọc qua tham chiếu là đọc dữ liệu của người lạ, và ghi qua nó là phá dữ liệu của người lạ. Rust từ chối vì phép mượn còn được dùng sau khi chủ đã giao giá trị cho `drop`.

**Bài 3.** AddressSanitizer báo `heap-use-after-free` *khi dòng lỗi thật sự chạy*. Nếu bài test không đi qua dòng đó, nó im lặng. Trình biên dịch Rust thì báo mà không cần chạy dòng nào.

**Bài 4 và 5** không có đáp án duy nhất. Với bài 5, hãy kiểm tra ba điểm ở bản C: chuỗi rỗng (`strlen(s) - 1` bị quay vòng), chuỗi tiếng Việt (đảo từng byte làm hỏng UTF-8), và người gọi truyền vào chuỗi hằng `"abc"` nằm ở vùng chỉ đọc.

## Tóm tắt

- Lịch sử ngôn ngữ lập trình là cuộc giằng co giữa tốc độ (C, C++) và an toàn (Java, Python, Go với GC). Rust là ngôn ngữ phổ biến đầu tiên đạt được cả hai mà không cần GC, nhờ kiểm tra ownership lúc biên dịch.
- Rust ra đời năm 2006 từ một chiếc thang máy hỏng, được Mozilla nuôi dưỡng, phát hành 1.0 năm 2015, và nay thuộc về Rust Foundation.
- Khoảng 70% lỗ hổng bảo mật ở Microsoft và Chrome là lỗi bộ nhớ. Từ 2022, chính phủ và các tập đoàn lớn khuyến nghị chuyển sang ngôn ngữ an toàn bộ nhớ; Android giảm tỉ lệ lỗi bộ nhớ từ 76% xuống 24% nhờ viết code mới bằng Rust và Kotlin.
- AI viết code làm việc viết lại rẻ hơn; trình biên dịch Rust làm việc kiểm chứng rẻ hơn. Đó là lý do làn sóng chuyển dịch đang tăng tốc.
- Giá phải trả: đường cong học tập dốc và thời gian biên dịch dài hơn. Trình biên dịch Rust là đồng nghiệp khó tính, nhưng mỗi lần nó từ chối code của bạn là một lần nó cứu bạn khỏi một đêm thứ Bảy mất ngủ.

---
chapter: 23
title: "Vì sao các tổ chức chuyển sang Rust"
part: 4
code: code/chapter-23
summary: "Trước khi hỏi chuyển thế nào, hãy trả lời được tại sao, và khi nào thì không. Bằng chứng, động lực và một khung để quyết định."
---

# Chương 23. Vì sao các tổ chức chuyển sang Rust

## Mục tiêu

Ba phần đầu dạy bạn *cách* viết Rust. Phần 4 trả lời câu hỏi mà mọi người quản lý kỹ thuật sẽ hỏi bạn trước khi duyệt bất kỳ dự án Rust nào: *tại sao?* Chương này đặt nền móng cho cả Phần 4. Đọc xong, bạn sẽ:

- nắm được bằng chứng công khai về chi phí của lỗi bộ nhớ, và tác động đo được của việc chuyển sang ngôn ngữ an toàn bộ nhớ;
- phân loại năm động lực chính khiến các tổ chức chuyển sang Rust;
- hiểu vì sao AI đang làm làn sóng này tăng tốc, và giới hạn của AI trong việc này;
- có một khung đánh giá để quyết định *có nên* và *chuyển thế nào* cho dự án của chính bạn — kể cả khi câu trả lời là "không".

## Câu chuyện: slide số bảy

Anh Khoa đứng trên sân khấu hội thảo, trước khoảng ba trăm kỹ sư. Slide số bảy của anh chỉ có một con số, viết rất to: **12**.

— Đây là số giao dịch trong ba mươi mốt ngày chạy song song mà bản Rust và bản C cho kết quả khác nhau, — anh nói. — Trên tổng số bốn mươi triệu giao dịch. Chúng tôi đã điều tra từng trường hợp một, và phát hiện ra một điều bất ngờ: cả mười hai trường hợp, bản *Rust* mới là bản đúng. Bản C đã sai suốt bảy năm qua — đọc lố hai byte rác ở cuối bộ đệm, và hầu hết thời gian hai byte đó tình cờ bằng không.

Khán phòng im lặng một lúc. Rồi một người ở hàng ghế đầu giơ tay:

— Anh có dùng AI để dịch không?

— Có, — anh Khoa trả lời. — Và đó là slide tiếp theo.

Slide số tám là một biểu đồ thời gian. Bản dịch đầu tiên của thư viện thẻ — chín nghìn dòng — do AI agent tạo ra trong một buổi chiều. Nó có 143 lỗi biên dịch. Sửa hết những lỗi đó mất hai tuần — và đó là hai tuần quý giá nhất của dự án, vì mỗi lỗi biên dịch là một chỗ mà bản C có giả định ngầm về bộ nhớ, và Rust buộc con người phải nói rõ giả định đó ra. Sau đó là sáu tuần viết test với dữ liệu vàng, một tháng chạy song song, và hai tuần review con người cho mọi khối `unsafe`.

{{fig:ch23-du-an}}

— Ba năm trước, — anh Khoa nói, — dự án này sẽ được ước tính một năm, và sẽ không bao giờ được duyệt. Năm nay nó mất bốn tháng. AI không làm phần khó. AI làm phần *tẻ nhạt*, và trả lại thời gian để con người làm phần khó.

## Kiến thức

### 1. Bằng chứng: lỗi bộ nhớ là gốc của phần lớn lỗ hổng

| Nguồn | Số liệu công bố |
|---|---|
| Microsoft MSRC (2019) | Khoảng 70% CVE mỗi năm là lỗi an toàn bộ nhớ ([MSRC](https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/)) |
| Chromium | Khoảng 70% lỗi bảo mật nghiêm trọng là lỗi an toàn bộ nhớ ([chromium.org](https://www.chromium.org/Home/chromium-security/memory-safety/)) |
| Google Android (2024) | Tỷ lệ lỗ hổng an toàn bộ nhớ trong Android giảm từ 76% (2019) xuống 24% (2024), chủ yếu nhờ viết **code mới** bằng ngôn ngữ an toàn bộ nhớ thay vì viết lại code cũ ([Google Security Blog, 9/2024](https://security.googleblog.com/2024/09/eliminating-memory-safety-vulnerabilities-Android.html)) |

Hai con số 70% đến từ hai tổ chức khác nhau, hai codebase khác nhau, hai phương pháp đếm khác nhau — và ra cùng một kết quả. Điều đó cho thấy đây không phải là đặc thù của một công ty, mà là một tính chất của cách phần mềm C và C++ được viết ở quy mô lớn. Những công ty này có đội ngũ kỹ sư giỏi nhất thế giới, có sanitizer, fuzzer, quy trình review nghiêm ngặt. Và họ vẫn không thoát được.

Phát hiện thứ ba — từ Android — có lẽ quan trọng nhất cho người ra quyết định. Nhóm bảo mật Android quan sát thấy lỗ hổng tập trung chủ yếu ở **code mới viết**. Code cũ, theo thời gian, được test, được fuzz, được vá, và "già" dần — tỷ lệ lỗi của nó giảm theo tuổi. Hệ quả: chiến lược hiệu quả nhất không phải là viết lại tất cả code C/C++ cũ, mà là **viết code mới bằng ngôn ngữ an toàn bộ nhớ**, và để code cũ tiếp tục ổn định dần. Android không viết lại hàng triệu dòng C++; họ chỉ ngừng viết thêm C++ ở những vùng mới. Kết quả là tỷ lệ lỗ hổng bộ nhớ giảm từ 76% xuống 24% trong năm năm.

Chiến lược này sẽ lặp lại trong gần như mọi case study ở các chương sau.

Các cơ quan chính phủ cũng đã lên tiếng. NSA công bố hướng dẫn về an toàn bộ nhớ tháng 11/2022. CISA cùng các đối tác quốc tế công bố "The Case for Memory Safe Roadmaps" tháng 12/2023 ([cisa.gov](https://www.cisa.gov/resources-tools/resources/case-memory-safe-roadmaps)), khuyến nghị các nhà sản xuất phần mềm lập lộ trình chuyển sang ngôn ngữ an toàn bộ nhớ. Văn phòng Giám đốc An ninh mạng Quốc gia Mỹ (ONCD) nhắc lại thông điệp này trong một báo cáo tháng 2/2024. Khi các cơ quan quản lý bắt đầu nói về ngôn ngữ lập trình, đó là dấu hiệu chủ đề đã vượt ra khỏi phạm vi kỹ thuật thuần túy.

### 2. Năm lớp lỗi và cách Rust xử lý

{{bin:chapter-23/loi_bo_nho_kinh_dien}}

{{out:chapter-23/loi_bo_nho_kinh_dien}}

Ví dụ tái hiện năm lớp lỗi kinh điển của C và C++ trong Rust, và cho thấy mỗi lỗi bị chặn ở đâu.

{{fig:ch23-nam-loi}}

**Tràn bộ đệm khi đọc** — lớp lỗi của Heartbleed. Năm 2014, lỗ hổng Heartbleed trong OpenSSL cho phép kẻ tấn công đọc tới 64 KB bộ nhớ máy chủ trong mỗi yêu cầu — bao gồm khóa riêng tư, mật khẩu, cookie phiên. Nguyên nhân: code tin vào độ dài mà chính kẻ tấn công khai báo trong gói tin, và sao chép bấy nhiêu byte từ một bộ đệm nhỏ hơn nhiều. Trong Rust, đọc một slice bằng `get` trả về `None` khi vượt biên; đọc bằng `[]` gây panic có kiểm soát. Không có cách nào trong safe Rust để đọc ra ngoài vùng nhớ được cấp — **không bao giờ lộ bộ nhớ**.

**Use-after-free** — dùng con trỏ tới vùng nhớ đã giải phóng — không biên dịch được (lỗi E0505, E0382). Chương 4 và 5 đã giải thích tại sao.

**Null** — "sai lầm tỷ đô" của Tony Hoare. Không có con trỏ null trong safe Rust; giá trị có thể vắng mặt phải được bọc trong `Option`, và trình biên dịch buộc bạn xử lý trường hợp `None`.

**Data race** không biên dịch được (lỗi E0277, E0499), nhờ trait `Send` và `Sync` của chương 15.

**Tràn số khi tính kích thước cấp phát** là một lớp lỗi tinh vi hơn. Trong C, `malloc(n * sizeof(int))` với `n` rất lớn có thể làm phép nhân tràn số và quay vòng thành một số nhỏ — chương trình cấp phát một bộ đệm bé xíu rồi ghi `n` phần tử vào đó. Trong Rust, `checked_mul` trả về `None` khi tràn, và `Vec::with_capacity` panic với thông báo `capacity overflow` thay vì cấp phát thiếu.

Lưu ý rằng Rust không ngăn được *mọi* lỗi: một panic vẫn làm dừng chương trình, và một lỗi logic vẫn là lỗi logic. Nhưng sự khác biệt giữa "chương trình dừng với thông báo rõ ràng" và "chương trình tiếp tục chạy với bộ nhớ hỏng, có thể bị kẻ tấn công điều khiển" là khác biệt giữa một sự cố và một thảm họa.

### 3. Năm động lực chuyển sang Rust

| Động lực | Ngôn ngữ cũ gặp gì | Ví dụ (chương) |
|---|---|---|
| **An toàn bộ nhớ** | C/C++: lỗ hổng, chi phí vá, sanitizer chậm | Android, Windows, nhân Linux, Chromium (25) |
| **Độ trễ dự đoán được** | Ngôn ngữ có GC (Go, Java): độ trễ đột biến | Discord (24) |
| **Chi phí hạ tầng** | CPU và RAM cao ở quy mô lớn | Cloudflare Pingora (24) |
| **Tốc độ cho người dùng** | Công cụ Python/JS viết bằng chính Python/JS chậm | Ruff, uv, SWC, Turbopack, Biome (26) |
| **Song song hóa an toàn** | Data race, khóa sai | Firefox Stylo, Rayon (26–27), GPU (Phần 5) |

Mỗi động lực tương ứng với một chương trong Phần 4. Đáng chú ý là chỉ động lực đầu tiên liên quan đến bảo mật. Bốn động lực còn lại là về *hiệu năng*, *chi phí* và *năng suất* — những thứ mà ban giám đốc hiểu ngay lập tức. Nhiều dự án Rust thành công nhất không bắt đầu từ đội bảo mật, mà từ một kỹ sư mệt mỏi vì biểu đồ độ trễ có những gai nhọn không giải thích được.

### 4. Yếu tố mới: AI làm cho việc viết lại rẻ hơn

Trong nhiều thập kỷ, lý do phổ biến nhất để từ chối viết lại một hệ thống là chi phí. Joel Spolsky từng viết một bài luận nổi tiếng năm 2000 gọi việc viết lại từ đầu là "sai lầm chiến lược tồi tệ nhất mà một công ty phần mềm có thể mắc phải". Lập luận của ông: code cũ chứa hàng năm kiến thức ẩn — những bản vá cho các trường hợp đặc biệt mà không ai còn nhớ — và viết lại nghĩa là đánh mất tất cả.

Lập luận đó vẫn đúng một phần. Nhưng hai thứ đã thay đổi.

**Thứ nhất, chi phí của bản dịch đầu tiên đã giảm mạnh.** AI agent có thể đọc hàng nghìn dòng C, Go hay Python và tạo ra bản Rust tương ứng nhanh hơn con người hàng chục lần. Bản dịch đó không hoàn hảo — câu chuyện 143 lỗi biên dịch là điển hình — nhưng nó là một điểm khởi đầu, và nó giữ lại phần lớn "kiến thức ẩn" của code gốc vì nó dịch từng dòng một.

**Thứ hai, và quan trọng hơn: Rust là ngôn ngữ đích lý tưởng cho code do AI sinh ra.** Khi AI dịch sang Python hay JavaScript, lỗi trong bản dịch thường chỉ lộ ra lúc chạy — có khi sau nhiều tháng. Khi AI dịch sang Rust, trình biên dịch đóng vai một người review không bao giờ mệt mỏi: mọi chỗ mà bản dịch có vấn đề về quyền sở hữu, về lifetime, về đồng thời, về xử lý lỗi — đều bị bắt ngay. Những gì còn lại — lỗi logic — được bắt bởi bộ test của hệ thống cũ, chạy lại trên hệ thống mới. Đó là "ba cửa kiểm tra" mà chương 13 đã mô tả: trình biên dịch, test dữ liệu vàng, và con người review.

Cơ quan nghiên cứu quốc phòng Mỹ DARPA đã khởi động chương trình **TRACTOR** (*Translating All C to Rust*) năm 2024 để nghiên cứu chính hướng đi này: tự động hóa việc dịch code C cũ sang Rust an toàn, với chất lượng ngang lập trình viên giỏi. Bản thân việc một cơ quan như DARPA đầu tư vào đây đã nói lên điều gì đó về hướng đi của ngành.

Nhưng có ba giới hạn cần nói rõ:

- **AI không hiểu hệ thống của bạn.** Nó không biết rằng trường 39 của gói ISO 8583 có ba ý nghĩa khác nhau tùy theo ngân hàng phát hành. Con người phải biết.
- **AI thích dùng `unsafe` để "giải quyết" lỗi borrow checker.** Một bản dịch chạy được nhưng đầy `unsafe` thì chẳng an toàn hơn bản C. Mọi khối `unsafe` phải được con người review (chương 19).
- **Bản dịch máy móc giữ lại kiến trúc của ngôn ngữ gốc.** Code C dịch sang Rust trông như C viết bằng cú pháp Rust — đầy chỉ số mảng, con trỏ thô, biến toàn cục. Biến nó thành Rust thành ngữ — với enum, iterator, trait, ownership rõ ràng — vẫn cần con người, và đó là nơi giá trị thật sự được tạo ra.

### 5. Khi nào **không** nên chuyển

Một cuốn sách về Rust nói về khi nào không nên dùng Rust có vẻ lạ. Nhưng một kỹ sư đề xuất Rust cho *mọi thứ* sẽ nhanh chóng mất uy tín.

- **Đội không có thời gian học.** Thường mất vài tuần để quen với borrow checker, vài tháng để thật sự thành thạo. Một dự án gấp với một đội chưa biết Rust là rủi ro — kể cả khi có AI hỗ trợ, vì ai đó vẫn phải hiểu và review code.
- **Code cũ ổn định, ít thay đổi, ít bề mặt tấn công.** Viết lại tốn kém và có thể *thêm* lỗi logic. Dữ liệu Android ủng hộ việc để code cũ yên.
- **Bài toán hợp hơn với ngôn ngữ khác.** Ví dụ nổi tiếng: năm 2025, Microsoft chọn **Go** — không phải Rust — cho bản port gốc của trình biên dịch TypeScript, vì cấu trúc code Go gần với code TypeScript gốc nhất, và bài toán là chuyển đổi cơ học một codebase lớn vốn dựa nhiều vào bộ thu gom rác với các cấu trúc dữ liệu có vòng tham chiếu ([TypeScript blog, 3/2025](https://devblogs.microsoft.com/typescript/typescript-native-port/)). Đó là một quyết định hợp lý. Lựa chọn đúng phụ thuộc vào bài toán, không phải vào xu hướng.
- **Thời gian biên dịch.** Đây là vấn đề thật với codebase Rust lớn. Cần đầu tư vào chia crate hợp lý, cache trong CI (sccache), và máy build mạnh.

### 6. Khung đánh giá cho dự án của bạn

1. **Đo nỗi đau hiện tại.** Bao nhiêu sự cố trong năm qua đến từ lỗi bộ nhớ, lỗi đồng thời, độ trễ GC? Chi phí máy chủ là bao nhiêu? Đừng bắt đầu bằng ngôn ngữ; bắt đầu bằng vấn đề.
2. **Chọn một ranh giới nhỏ có giá trị cao.** Một module phân tích đầu vào không tin cậy, một dịch vụ nóng, một thư viện dùng chung. Thư viện thẻ của nhóm Minh hội tụ đủ cả ba.
3. **Chọn cơ chế tích hợp.** Dịch vụ riêng qua mạng (dễ nhất), thư viện qua FFI (chương 20 và 25), hay module Python/Node qua PyO3/napi-rs.
4. **Chuẩn bị đáp án trước khi dịch.** Thu thập dữ liệu vàng: đầu vào thật và đầu ra mong đợi từ hệ thống cũ. Đây là thứ cho phép bạn tin tưởng bản dịch — dù do người hay AI viết.
5. **Chạy song song và so sánh.** Shadow traffic, A/B, đo độ trễ p99, CPU, bộ nhớ, tỷ lệ lỗi. Mọi khác biệt đều phải được giải thích.
6. **Đặt quy tắc cho code mới.** Một khi đã có nền tảng, code mới ở vùng đó viết bằng Rust. Đây là chiến lược Android.

{{fig:ch23-quyet-dinh}}

:::thuc-te Câu hỏi của người giữ ngân sách
Sau buổi hội thảo, giám đốc tài chính hỏi anh Khoa đúng một câu: "Nếu thất bại thì sao?". Điều thuyết phục được người hỏi không phải là số liệu của Google, mà là câu trả lời này: "Bản C vẫn chạy song song suốt thời gian thử. Nếu bản Rust sai, khách hàng không thấy gì, và chúng ta tắt nó trong một phút."
:::

## Góc chuyên sâu: "an toàn bộ nhớ" có phải chỉ là chuyện bảo mật?

Không. Lỗi bộ nhớ còn là nguồn của những sự cố khó tái hiện nhất: crash ngẫu nhiên, dữ liệu hỏng âm thầm, những "heisenbug" biến mất ngay khi bạn bật log để tìm chúng. Lỗi đè khóa mã hóa trong firmware POS ở chương 22 mất gần một năm để tái hiện. Mười hai giao dịch sai trong bản C của thư viện thẻ đã tồn tại bảy năm mà không ai biết.

Các nhóm chuyển sang Rust thường báo cáo lợi ích về **năng suất bảo trì** nhiều hơn về bảo mật: refactor một cách tự tin vì trình biên dịch bắt lỗi, ít thời gian gỡ lỗi những sự cố không giải thích được, ít cuộc gọi lúc hai giờ sáng. Các bài viết của Google về Rust trong Android cũng nhấn mạnh tỷ lệ thay đổi bị rollback thấp hơn và thời gian review ngắn hơn với code Rust. Hãy đọc trực tiếp các bài trên Google Security Blog để có số liệu chính xác và cập nhật nhất.

## Lỗi thường gặp (khi thuyết phục tổ chức)

- **Dùng số liệu của Google hay Microsoft như lời hứa cho dự án của mình.** Họ là họ. Đo trên bài toán của bạn.
- **Đề xuất "viết lại toàn bộ".** Gần như luôn bị từ chối — và nên bị từ chối. Đề xuất một lát cắt nhỏ, có số đo trước và sau.
- **Hứa rằng AI sẽ làm hết.** AI làm bản nháp. Con người vẫn phải hiểu, kiểm chứng và chịu trách nhiệm.
- **Bỏ qua chi phí đào tạo, công cụ và tuyển dụng.** Nói thẳng về chúng làm đề xuất của bạn đáng tin hơn.

## Bài tập

1. Đọc bài viết Android tháng 9/2024. Tóm tắt trong năm câu vì sao "code mới bằng Rust" hiệu quả hơn "viết lại code cũ".
2. Liệt kê ba module trong một hệ thống bạn biết có xử lý đầu vào không tin cậy. Đánh giá mức rủi ro bộ nhớ của từng module.
3. Chọn một hàm C khoảng 100 dòng. Nhờ một AI agent dịch sang Rust. Đếm số lỗi biên dịch, phân loại chúng, và ghi lại mỗi lỗi tiết lộ giả định ngầm nào của code C.
4. Viết một trang "đề xuất thử nghiệm Rust" cho đội của bạn theo khung sáu bước ở trên.

## Lời giải tham khảo

Bài tập chương này không có đáp án duy nhất. Dưới đây là điểm cần có trong câu trả lời tốt.

**Bài 1.** Lỗ hổng tập trung ở code mới và giảm dần theo tuổi của code. Vì vậy, chỉ cần ngừng tạo thêm code không an toàn, tổng số lỗ hổng sẽ tự giảm. Viết lại code cũ thì vừa tốn kém, vừa thay phần đã ổn định bằng phần chưa được thử thách.

**Bài 2.** Ba nơi thường gặp: phân tích file người dùng tải lên, giải mã gói tin mạng, xử lý ảnh hoặc font. Hãy chấm từng nơi theo hai trục: dữ liệu đến từ ai, và module chạy với quyền gì.

**Bài 3.** Hãy thử xếp lỗi vào bốn nhóm: con trỏ có thể null mà không ai ghi lại, vùng nhớ được hai nơi cùng giữ, độ dài đi rời khỏi bộ đệm, và biến toàn cục được sửa từ nhiều chỗ. Mỗi lỗi là một câu hỏi cho người còn nhớ code C.

**Bài 4.** Một khung đủ dùng cho một trang (các con số chỉ là ví dụ, hãy thay bằng số của bạn):

```text
Vấn đề:      3 sự cố trong 12 tháng do lỗi bộ nhớ ở module X, 9 giờ ngừng dịch vụ
Lát cắt:     module X, 2 000 dòng, giao diện C gồm 6 hàm
Cách làm:    thay sau giao diện cũ; chạy bóng 30 ngày; so từng kết quả
Thành công:  0 khác biệt không giải thích được; p99 không tăng
Quay lui:    tắt bằng cờ cấu hình, dưới 1 phút; bản C giữ thêm 2 quý
Chi phí:     2 người, 8 tuần, trong đó 2 tuần học
Dừng khi:    quá 10 tuần mà chưa chạy bóng được
```

Dòng cuối hay bị bỏ quên nhất, và là dòng làm người duyệt yên tâm nhất.

## Tóm tắt

- Khoảng 70% lỗ hổng nghiêm trọng trong các sản phẩm C/C++ lớn là lỗi bộ nhớ. Android giảm tỷ lệ này từ 76% xuống 24% chủ yếu nhờ viết code mới bằng ngôn ngữ an toàn bộ nhớ.
- Năm động lực chuyển sang Rust: an toàn bộ nhớ, độ trễ không GC, chi phí hạ tầng, tốc độ công cụ, và song song hóa an toàn.
- AI làm bản dịch đầu tiên rẻ đi nhiều; Rust — với trình biên dịch nghiêm khắc — là ngôn ngữ đích lý tưởng để kiểm chứng bản dịch đó. Nhưng con người vẫn phải hiểu hệ thống và review `unsafe`.
- Chuyển dần, đo lường, chuẩn bị dữ liệu vàng, và biết khi nào một ngôn ngữ khác là lựa chọn tốt hơn.

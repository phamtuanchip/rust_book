---
chapter: 24
title: "Dịch vụ mạng không GC: Discord, Cloudflare, Figma, npm, Dropbox"
part: 4
code: code/chapter-24
summary: "Những chiếc gai độ trễ cứ vài phút một lần, và cách Discord, Cloudflare, Figma, npm, Dropbox gỡ những nỗi đau tương tự."
---

# Chương 24. Dịch vụ mạng không GC: Discord, Cloudflare, Figma, npm, Dropbox

## Mục tiêu

Chương này kể câu chuyện của những dịch vụ mạng lớn nhất từng chuyển sang Rust — và giải thích cơ chế kỹ thuật đằng sau mỗi quyết định. Đọc xong, bạn sẽ:

- hiểu vì sao bộ thu gom rác gây ra những đột biến độ trễ ở dịch vụ giữ nhiều trạng thái trong bộ nhớ, và vì sao điều đó quan trọng hơn bạn nghĩ;
- phân tích năm case study: Discord (Go → Rust), Cloudflare Pingora (NGINX → Rust), Figma (TypeScript → Rust), npm và Dropbox;
- chạy hai ví dụ thu nhỏ: một cache LRU một triệu phần tử có đo phân vị độ trễ, và một reverse proxy bất đồng bộ.

## Câu chuyện: những chiếc gai mỗi hai phút

Hãy quay lại câu chuyện của Minh ở chương 1: biểu đồ độ trễ của dịch vụ trạng thái giao dịch viết bằng Go có những chiếc gai đều đặn — cứ vài phút một lần, độ trễ p99 nhảy từ 8 ms lên hơn 60 ms trong vài giây rồi trở lại bình thường. Minh đã thử mọi cách tinh chỉnh `GOGC`, `GOMEMLIMIT`, giảm số đối tượng, dùng `sync.Pool`. Những chiếc gai nhỏ đi, nhưng không biến mất.

Một buổi tối, khi tìm kiếm trên mạng, Minh tìm thấy một bài viết năm 2020 của Discord với tiêu đề "Why Discord is switching from Go to Rust" ([discord.com/blog](https://discord.com/blog/why-discord-is-switching-from-go-to-rust)). Biểu đồ trong bài viết giống biểu đồ của anh đến mức đáng sợ.

Dịch vụ của Discord tên là **Read States**: nó theo dõi, với mỗi người dùng và mỗi kênh, tin nhắn cuối cùng mà người đó đã đọc. Dịch vụ được gọi mỗi khi người dùng kết nối, gửi tin, hay đọc tin — tức là liên tục, với lưu lượng khổng lồ. Để nhanh, bản Go giữ một cache LRU rất lớn trong bộ nhớ.

Theo bài viết, cứ khoảng **hai phút** độ trễ lại tăng vọt. Nguyên nhân: runtime Go thời đó buộc phải chạy bộ thu gom rác tối thiểu hai phút một lần, kể cả khi không có nhiều rác. Và mỗi lần chạy, nó phải quét *toàn bộ* cache — hàng triệu đối tượng còn sống — chỉ để xác nhận rằng gần như không có gì để thu gom. Đội ngũ Discord đã tinh chỉnh Go theo nhiều cách, nhưng không loại bỏ được những chiếc gai.

Bản viết lại bằng Rust không có bộ thu gom rác. Khi một phần tử bị đẩy ra khỏi LRU, nó được giải phóng **ngay lúc đó**, đúng một lần, mà không cần quét gì cả. Discord báo cáo rằng bản Rust tốt hơn bản Go đã được tối ưu kỹ trên mọi chỉ số họ theo dõi — độ trễ, CPU, bộ nhớ — và những chiếc gai hai phút biến mất hoàn toàn.

Minh in bài viết ra, đặt lên bàn anh Khoa. Đó là lần đầu tiên chữ "Rust" xuất hiện trong một cuộc họp của công ty.

## Kiến thức

### 1. Vì sao GC gây đột biến với cache lớn

Bộ thu gom rác theo dõi (*tracing GC*) — loại mà Go, Java, C#, JavaScript dùng — hoạt động theo nguyên lý: bắt đầu từ các "gốc" (biến toàn cục, biến trên stack), đi theo mọi con trỏ để tìm ra tất cả đối tượng còn có thể truy cập được. Những gì không tìm thấy là rác.

Chú ý điều trớ trêu ở đây: **chi phí của GC tỷ lệ với số đối tượng *còn sống*, không phải với lượng rác**. Một cache lớn nghĩa là hàng triệu đối tượng còn sống. Mỗi lần thu gom, GC phải duyệt qua tất cả chúng, dù chỉ có vài nghìn đối tượng thật sự là rác. Đó là công sức bỏ ra chủ yếu để xác nhận rằng "vâng, những thứ này vẫn đang được dùng".

{{fig:ch24-gc}}

GC hiện đại — Go từ phiên bản 1.5, ZGC và Shenandoah của Java — chạy phần lớn công việc đồng thời với chương trình, nên những lần "dừng thế giới" hoàn toàn đã ngắn đi rất nhiều. Nhưng chúng vẫn có cái giá:

- **Tốn CPU**: trong khi GC chạy đồng thời, nó chiếm một phần CPU mà lẽ ra dành cho xử lý yêu cầu.
- **Tốn băng thông bộ nhớ**: duyệt hàng triệu đối tượng làm đầy cache CPU bằng dữ liệu của GC, đẩy dữ liệu của chương trình ra ngoài.
- **Cần dư bộ nhớ**: để GC không phải chạy quá thường xuyên, heap phải lớn hơn đáng kể so với dữ liệu thật — thường gấp đôi. Đó là đổi bộ nhớ lấy độ trễ.

Trong Rust, thời điểm giải phóng là **xác định**: khi chủ sở hữu bị drop. Chi phí giải phóng nằm ngay tại thao tác gây ra nó — khi một phần tử bị đẩy khỏi cache — chứ không tích lũy rồi dồn vào một thời điểm khác. Không có gì phải quét.

### 2. Ví dụ: cache Read States thu nhỏ

{{bin:chapter-24/read_state_cache}}

{{out:chapter-24/read_state_cache}}

Ví dụ mô phỏng dịch vụ Read States: một cache LRU giữ một triệu phần tử, chịu năm triệu thao tác cập nhật, và đo độ trễ của từng lô một nghìn thao tác.

Thiết kế của cache đáng để nghiên cứu kỹ:

**LRU = `HashMap` + danh sách liên kết đôi lưu bằng chỉ số trong một `Vec`.** Cache LRU cổ điển cần một danh sách liên kết đôi để biết phần tử nào được dùng lâu nhất. Trong C, đó là các con trỏ `prev` và `next`. Trong Rust, như chương 14 đã thảo luận, danh sách liên kết đôi bằng con trỏ cần `Rc<RefCell<...>>` và `Weak` — phức tạp và chậm. Thay vào đó, ta dùng mẫu **"arena cộng chỉ số"**: mọi nút nằm trong một `Vec`, và `prev`, `next` là chỉ số `u32` vào vector đó. Không có con trỏ, không có `Rc`, không có `unsafe` — và borrow checker hài lòng, vì chỉ có một chủ sở hữu duy nhất là chiếc `Vec`.

{{fig:ch24-lru}}

**Dùng lại ô nhớ tại chỗ.** Khi cache đầy và cần thêm phần tử mới, phần tử cũ nhất không bị giải phóng rồi cấp phát lại — ô nhớ của nó được ghi đè bằng dữ liệu mới. Sau giai đoạn làm nóng, vòng lặp chính gần như không cấp phát gì cả. Đây là điều mà một chương trình có GC khó làm được, vì GC không cho bạn kiểm soát vòng đời của từng đối tượng một cách chính xác như vậy.

**Đo theo phân vị.** Output báo p50 (trung vị), p99, p99.9 và max của độ trễ mỗi lô. Khoảng cách giữa p50 và max đến từ những nguồn mà mọi chương trình đều gặp: cache CPU miss, page fault khi hệ điều hành cấp trang nhớ mới, và hệ điều hành chen ngang để chạy tiến trình khác. Điều quan trọng là **không có thành phần "dừng để thu gom" nào**, và không có đột biến theo chu kỳ.

Bài tập 4 mời bạn viết cùng logic bằng Go hoặc Java, nạp một triệu phần tử, và vẽ độ trễ theo thời gian để tự mình so sánh. Đó là cách tốt nhất để hiểu sự khác biệt — tốt hơn bất kỳ con số nào trong sách.

### 3. Cloudflare Pingora: thay NGINX

Năm 2022, Cloudflare — một trong những mạng phân phối nội dung lớn nhất thế giới — công bố rằng họ đã thay proxy dựa trên NGINX (viết bằng C) bằng **Pingora**, một proxy HTTP tự viết bằng Rust, xử lý hơn một nghìn tỷ yêu cầu mỗi ngày ([Cloudflare blog, 9/2022](https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/)).

Câu chuyện của Cloudflare khác Discord ở một điểm quan trọng: NGINX không có GC. Lý do chuyển của họ không phải độ trễ do GC, mà là **kiến trúc**, **khả năng mở rộng** và **an toàn**.

- **Kiến trúc.** NGINX dùng mô hình nhiều tiến trình worker, mỗi tiến trình độc lập. Mỗi worker có pool kết nối riêng tới máy chủ gốc (*origin*), và không chia sẻ được với worker khác. Khi một yêu cầu đến worker A, nó không thể dùng lại kết nối mà worker B đã mở. Kết quả: tỷ lệ tái sử dụng kết nối thấp, và mỗi kết nối mới tốn một lần bắt tay TCP và TLS — hàng chục mili giây. Pingora dùng mô hình đa luồng với một pool kết nối dùng chung. Trong C, chia sẻ trạng thái giữa các luồng là nguồn lỗi kinh điển. Trong Rust, `Send` và `Sync` biến điều đó thành an toàn.
{{fig:ch24-pingora}}

- **Mở rộng tính năng.** Thêm logic tùy biến vào NGINX nghĩa là viết module C hoặc script Lua — cả hai đều khó, và module C dễ gây lỗi bộ nhớ làm sập cả proxy.
- **Kết quả họ công bố:** so với hệ thống cũ, Pingora dùng ít hơn khoảng **70% CPU** và **67% bộ nhớ** với cùng lưu lượng.

Ở quy mô của Cloudflare, 70% CPU nghĩa là hàng nghìn máy chủ. Pingora được mở mã nguồn năm 2024 ([Cloudflare blog, 2/2024](https://blog.cloudflare.com/pingora-open-source/)), và bạn có thể dùng nó làm nền cho proxy của riêng mình.

### 4. Ví dụ: reverse proxy bất đồng bộ

{{bin:chapter-24/mini_proxy}}

{{out:chapter-24/mini_proxy}}

Ví dụ dựng một máy chủ "backend" giả, một proxy đứng trước nó, và một trăm client gửi yêu cầu qua proxy. Cấu trúc của nó giống mọi proxy thật:

1. `accept` một kết nối mới từ client;
2. khởi chạy một task async nhẹ cho kết nối đó (chương 16);
3. mở một kết nối tới upstream;
4. `copy_bidirectional` chuyển byte theo cả hai chiều cho tới khi một bên đóng.

{{fig:ch24-proxy}}

Toàn bộ chỉ vài chục dòng, và nó xử lý một trăm kết nối đồng thời trên vài luồng. Pingora xây trên cùng nền tảng đó và thêm rất nhiều thứ: pool kết nối upstream dùng chung, parser HTTP/1 và HTTP/2, cân bằng tải, kiểm tra sức khỏe backend, TLS, và *graceful reload* — nạp lại cấu hình mà không làm rớt kết nối đang mở. Bài tập 3 gợi ý bạn thêm bước đầu tiên: một pool kết nối.

### 5. Các case study khác

**Figma (2018).** Máy chủ *multiplayer* của Figma — thành phần đồng bộ chỉnh sửa thời gian thực giữa nhiều người cùng làm việc trên một bản thiết kế — được viết lại từ TypeScript sang Rust. Bản TypeScript chạy trên Node.js đơn luồng gặp giới hạn hiệu năng khi xử lý những tài liệu lớn: một tài liệu nặng có thể làm chậm mọi tài liệu khác trên cùng tiến trình ([Figma blog](https://www.figma.com/blog/rust-in-production-at-figma/)). Rust cho họ cả tốc độ lẫn mức dùng bộ nhớ thấp hơn đáng kể.

**npm (2019).** Dịch vụ phân quyền của registry npm — nơi phục vụ hàng tỷ lượt tải gói JavaScript — được viết bằng Rust. Nhóm nêu hai lý do: công việc chủ yếu gắn với CPU, và họ muốn một dịch vụ "triển khai rồi quên" — chạy ổn định nhiều tháng không cần ai chăm sóc ([Rust npm whitepaper (PDF)](https://www.rust-lang.org/static/pdfs/Rust-npm-Whitepaper.pdf)). Có một sự mỉa mai dễ thương ở đây: hệ sinh thái JavaScript lớn nhất thế giới dựa một phần vào Rust.

**Dropbox (2020).** Dropbox viết lại *Nucleus* — engine đồng bộ file, trái tim của sản phẩm — bằng Rust. Bài viết của họ nhấn mạnh hai điều: dùng hệ kiểu của Rust để mã hóa những bất biến phức tạp của thuật toán đồng bộ (trạng thái nào được phép chuyển sang trạng thái nào), và kiểm thử ngẫu nhiên tất định để tái hiện được mọi lỗi ([dropbox.tech](https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine)). Đây là ví dụ về Rust được chọn vì *tính đúng đắn* hơn là tốc độ.

### 6. Mẫu chung

| | Discord | Cloudflare | Figma | npm |
|---|---|---|---|---|
| Ngôn ngữ cũ | Go | C (NGINX) và Lua | TypeScript (Node) | Node.js |
| Nỗi đau chính | Đột biến độ trễ do GC | Kiến trúc, chi phí, an toàn | Hiệu năng đơn luồng | Hiệu năng CPU |
| Rust mang lại | Giải phóng tất định | Đa luồng an toàn, chia sẻ pool | Nhanh, bộ nhớ thấp | Nhanh, ổn định |

Có một mẫu rõ ràng: **không ai chuyển sang Rust chỉ vì Rust**. Mỗi tổ chức có một nỗi đau cụ thể, đo được, và đã thử giải quyết bằng ngôn ngữ cũ trước. Rust được chọn khi các cách khác đã cạn.

Dịch vụ trạng thái giao dịch của nhóm Minh đi theo đúng mẫu này. Bản Rust, triển khai sau ba tháng, có độ trễ p99 ổn định ở mức 4 ms, không còn gai, và dùng khoảng một phần ba bộ nhớ so với bản Go.

## Góc chuyên sâu: tail latency quan trọng thế nào

Vì sao những chiếc gai p99 lại quan trọng đến vậy, khi 99% yêu cầu vẫn nhanh?

Hãy tưởng tượng một trang web mà để hiển thị, phải gọi năm mươi dịch vụ con song song — thông tin tài khoản, số dư, lịch sử giao dịch, khuyến mãi, thông báo... Trang chỉ hiển thị được khi *mọi* lời gọi đã xong, nên nó chậm bằng dịch vụ chậm nhất. Nếu mỗi dịch vụ có 1% yêu cầu chậm (tức p99 của nó chậm), xác suất để ít nhất một trong năm mươi lời gọi bị chậm là:

```text
1 − 0,99^50 ≈ 39%
```

Gần bốn mươi phần trăm số lần tải trang sẽ gặp độ trễ p99 của *một* dịch vụ nào đó. Ở hệ thống phân tán lớn, "trường hợp hiếm" của mỗi dịch vụ trở thành "trường hợp thường" của người dùng. Đó là lý do các công ty lớn quan tâm đến p99 và p99.9 hơn là trung bình, và lý do những đột biến định kỳ — do GC, do compaction cơ sở dữ liệu — là kẻ thù. Đây cũng là lý do ví dụ `read_state_cache` báo cáo độ trễ theo phân vị, không phải trung bình.

{{fig:ch24-duoi}}

:::meo Vẽ độ trễ theo thời gian, đừng chỉ nhìn một con số
Trung bình giấu được mọi thứ, và cả p99 tính trên một ngày cũng giấu được một cái gai dài mười giây. Hãy vẽ p50, p99 và max theo từng phút. Gai *đều đặn* thường là việc định kỳ: GC, compaction, cron. Gai *theo tải* thường là hàng đợi hoặc khóa. Hình dạng của biểu đồ cho bạn biết phải tìm ở đâu.
:::

## Lỗi thường gặp

- **Kết luận "Rust luôn nhanh hơn Go" từ case Discord.** Runtime Go đã cải tiến GC rất nhiều kể từ 2020, và hàng nghìn dịch vụ Go chạy rất tốt. Case Discord là về một trường hợp cụ thể: *cache rất lớn, sống rất lâu*. Nếu dịch vụ của bạn không giống vậy, Go có thể là lựa chọn tốt hơn.
- **Viết lại cả hệ thống cùng lúc.** Tất cả các case trên đều bắt đầu từ **một** dịch vụ có nỗi đau đo được.
- **Đặt `Arc<Mutex<HashMap>>` vào đường nóng của dịch vụ nhiều luồng.** Mọi luồng tranh nhau một khóa. Cân nhắc *sharding* — chia thành nhiều map nhỏ, mỗi map một khóa — hoặc dùng cấu trúc dữ liệu đồng thời chuyên dụng như `dashmap`.

## Bài tập

1. Thêm phương thức `doc(&mut self, khoa) -> Option<u64>` cho `Lru`, và đo độ trễ với hỗn hợp 80% đọc và 20% ghi.
2. Chia cache thành 16 shard theo `khoa % 16`, mỗi shard một `Mutex<Lru>`, rồi chạy 8 luồng song song. Đo throughput và so sánh với một `Mutex` duy nhất.
3. Thêm vào `mini_proxy` một pool kết nối upstream (`Mutex<Vec<TcpStream>>`), và đo số kết nối được tái sử dụng.
4. Viết cùng cache LRU bằng Go hoặc Java. Ghi độ trễ mỗi lô vào file, vẽ biểu đồ theo thời gian, và so sánh với bản Rust.

## Lời giải tham khảo

{{bin:chapter-24/loi_giai_ch24}}

{{out:chapter-24/loi_giai_ch24}}

{{fig:ch24-manh}}

- **Bài 1.** `doc` cần `&mut self`, vì đọc cũng thay đổi thứ tự. Đây là lý do `RwLock` không giúp gì cho LRU: người đọc nào cũng là người ghi.
- **Bài 2.** Chia mảnh không làm từng thao tác nhanh hơn; nó làm cho các luồng ít gặp nhau hơn. Cái giá là LRU chỉ còn đúng *trong từng mảnh*, điều mà hầu hết cache đều chấp nhận được.
- **Bài 3.** Một kết nối chỉ được trả về kho khi phản hồi trước đã đọc *trọn vẹn*. Trả về sớm thì yêu cầu sau sẽ nhận nhầm phần đuôi của phản hồi trước: dữ liệu của người này lọt sang người khác.

## Tóm tắt

- Tracing GC phải quét đồ thị đối tượng còn sống, nên cache lớn gây đột biến độ trễ dù có ít rác; Rust giải phóng tất định ngay khi drop.
- Discord, Cloudflare, Figma, npm và Dropbox chuyển sang Rust vì độ trễ, chi phí, hiệu năng và tính đúng đắn — mỗi nơi có một nỗi đau cụ thể và số đo công khai.
- Các mẫu kỹ thuật lặp lại: arena cộng chỉ số thay cho con trỏ, task async nhẹ, dùng lại bộ nhớ, và đo bằng phân vị thay vì trung bình.
- Ở hệ thống phân tán, p99 của từng dịch vụ trở thành trải nghiệm thường gặp của người dùng.

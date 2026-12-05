---
chapter: 24
title: "Dịch vụ mạng không GC: Discord, Cloudflare, Figma, npm, Dropbox"
part: 4
code: code/chapter-24
---

# Chương 24. Dịch vụ mạng không GC: Discord, Cloudflare, Figma, npm, Dropbox

## Mục tiêu
- Hiểu vì sao bộ thu gom rác gây đột biến độ trễ ở dịch vụ có trạng thái lớn trong bộ nhớ.
- Phân tích các case study: Discord (Go → Rust), Cloudflare Pingora (NGINX → Rust), Figma (TypeScript → Rust), npm, Dropbox.
- Chạy hai ví dụ thu nhỏ: cache LRU một triệu phần tử đo phân vị độ trễ, và reverse proxy bất đồng bộ.

## Câu chuyện
Năm 2020, Discord viết bài "Why Discord is switching from Go to Rust" ([discord.com/blog](https://discord.com/blog/why-discord-is-switching-from-go-to-rust)). Dịch vụ **Read States** theo dõi mỗi người dùng đã đọc tới tin nhắn nào trong mỗi kênh — được gọi mỗi lần kết nối, mỗi lần gửi tin, mỗi lần đọc tin. Bản Go giữ một cache LRU khổng lồ trong bộ nhớ. Theo bài viết, cứ khoảng **2 phút** độ trễ lại tăng vọt: runtime Go thời điểm đó buộc chạy GC tối thiểu mỗi 2 phút, và mỗi lần GC phải quét toàn bộ cache dù gần như không có gì là rác. Đội đã tinh chỉnh Go nhiều cách nhưng không loại bỏ được đột biến.

Bản viết lại bằng Rust không có GC: phần tử bị đẩy ra khỏi LRU được giải phóng **ngay lúc đó**, đúng một lần, không cần quét. Discord báo cáo bản Rust tốt hơn bản Go đã tối ưu trên mọi chỉ số họ theo dõi (độ trễ, CPU, bộ nhớ), và đột biến 2 phút biến mất.

## Kiến thức

### 1. Vì sao GC gây đột biến với cache lớn
- GC theo dõi (tracing GC) phải **duyệt đồ thị đối tượng còn sống** để biết cái gì là rác. Cache lớn = nhiều đối tượng sống = mỗi lần thu gom tốn nhiều công, dù rác rất ít.
- GC hiện đại (Go, Java ZGC/Shenandoah) chạy phần lớn đồng thời với chương trình, nhưng vẫn tốn CPU, băng thông bộ nhớ, và thường cần **dư bộ nhớ** (heap headroom) — đổi bộ nhớ lấy độ trễ.
- Rust: thời điểm giải phóng là **xác định** (khi owner bị drop). Chi phí giải phóng nằm ngay tại thao tác gây ra nó, không dồn lại.

### 2. Ví dụ: cache Read States thu nhỏ

{{bin:chapter-24/read_state_cache}}

{{out:chapter-24/read_state_cache}}

Thiết kế đáng chú ý:
- LRU = `HashMap<khóa, chỉ số>` + **danh sách liên kết đôi lưu bằng chỉ số trong một `Vec`**. Không con trỏ, không `Rc<RefCell>`, không `unsafe` — mẫu "arena + chỉ số" đã nhắc ở chương 14.
- Khi đầy, phần tử cũ nhất bị thay **tại chỗ**: dùng lại ô nhớ của nó → sau khi làm nóng, vòng lặp chính gần như không cấp phát.
- Đo độ trễ theo lô 1.000 thao tác, báo p50/p99/p99.9/max. Khoảng cách giữa p50 và max đến từ cache CPU miss, page fault, và hệ điều hành lập lịch — không có thành phần "dừng để thu gom".

Bạn có thể viết cùng logic bằng Go/Java, nạp 1 triệu phần tử, và vẽ độ trễ theo thời gian để so sánh trên máy mình.

### 3. Cloudflare Pingora: thay NGINX
Cloudflare công bố năm 2022 rằng họ đã thay proxy dựa trên NGINX (C) bằng **Pingora**, proxy HTTP tự viết bằng Rust, xử lý hơn một nghìn tỷ yêu cầu mỗi ngày ([Cloudflare blog, 9/2022](https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/)). Lý do họ nêu:
- **Kiến trúc**: mô hình worker-process của NGINX khiến các tiến trình không chia sẻ được pool kết nối tới origin → tỉ lệ tái sử dụng kết nối thấp. Pingora dùng mô hình đa luồng chia sẻ pool → tỉ lệ tái sử dụng tăng mạnh, giảm thời gian bắt tay TCP/TLS.
- **Mở rộng tính năng**: thêm logic vào NGINX (C + Lua) khó và dễ lỗi bộ nhớ.
- **Kết quả họ công bố**: so với hệ thống cũ, Pingora dùng ít hơn khoảng **70% CPU** và **67% bộ nhớ** với cùng lưu lượng.
- Pingora được mở mã nguồn năm 2024 ([Cloudflare blog, 2/2024](https://blog.cloudflare.com/pingora-open-source/)).

### 4. Ví dụ: reverse proxy bất đồng bộ

{{bin:chapter-24/mini_proxy}}

{{out:chapter-24/mini_proxy}}

Cấu trúc giống mọi proxy thật: `accept` → mỗi kết nối một task nhẹ (chương 16) → mở kết nối upstream → `copy_bidirectional` chuyển byte hai chiều. Pingora thêm: pool kết nối upstream dùng chung, HTTP/1/2 parser, cân bằng tải, health check, TLS, graceful reload. Bài tập cuối chương gợi ý thêm pool.

### 5. Các case study khác
- **Figma** (2018): máy chủ *multiplayer* (đồng bộ chỉnh sửa thời gian thực) viết lại từ TypeScript sang Rust vì giới hạn hiệu năng của bản cũ — đặc biệt là xử lý tài liệu lớn trên một tiến trình đơn luồng ([Figma blog](https://www.figma.com/blog/rust-in-production-at-figma/)).
- **npm** (2019): dịch vụ phân quyền của registry npm viết bằng Rust; nhóm nêu lý do là hiệu năng gắn với CPU và việc triển khai "chạy rồi quên" ([Rust npm whitepaper (PDF)](https://www.rust-lang.org/static/pdfs/Rust-npm-Whitepaper.pdf)).
- **Dropbox** (2020): viết lại engine đồng bộ file *Nucleus* bằng Rust, nhấn mạnh việc dùng hệ kiểu để mã hóa các bất biến phức tạp và kiểm thử ngẫu nhiên tất định ([dropbox.tech](https://dropbox.tech/infrastructure/rewriting-the-heart-of-our-sync-engine)).

### 6. Mẫu chung
| | Discord | Cloudflare | Figma | npm |
|---|---|---|---|---|
| Ngôn ngữ cũ | Go | C (NGINX) + Lua | TypeScript (Node) | Node.js |
| Nỗi đau chính | Đột biến độ trễ do GC | Kiến trúc + chi phí + an toàn | Hiệu năng đơn luồng | Hiệu năng CPU |
| Rust mang lại | Giải phóng tất định | Đa luồng an toàn, chia sẻ pool | Nhanh, bộ nhớ thấp | Nhanh, ổn định |

## Góc chuyên sâu: tail latency quan trọng thế nào
Một trang web gọi 50 dịch vụ con song song sẽ chậm bằng **dịch vụ chậm nhất**. Nếu mỗi dịch vụ có 1% yêu cầu chậm (p99), xác suất ít nhất một trong 50 lời gọi chậm là `1 − 0.99^50 ≈ 39%`. Vì vậy ở hệ thống phân tán lớn, **p99/p99.9 quan trọng hơn trung bình**, và các đột biến định kỳ (GC, compaction) là kẻ thù. Đây là lý do số liệu trong `read_state_cache` được báo theo phân vị.

## Lỗi thường gặp
- Kết luận "Rust luôn nhanh hơn Go" từ case Discord. Runtime Go đã cải tiến GC nhiều kể từ 2020; nhiều dịch vụ Go chạy tốt. Case Discord là về *cache rất lớn, sống lâu*.
- Viết lại cả hệ thống cùng lúc. Các case trên đều bắt đầu từ **một** dịch vụ có nỗi đau đo được.
- Mang `Arc<Mutex<HashMap>>` vào đường nóng của dịch vụ nhiều luồng → tranh chấp khóa; cân nhắc sharding (nhiều map nhỏ) hoặc cấu trúc đồng thời chuyên dụng.

## Bài tập
1. Thêm phương thức `doc(&mut self, khoa) -> Option<u64>` cho `Lru` và đo độ trễ hỗn hợp 80% đọc / 20% ghi.
2. Chia cache thành 16 shard theo `khoa % 16`, mỗi shard một `Mutex<Lru>`, chạy 8 thread; đo throughput.
3. Thêm vào `mini_proxy` một pool kết nối upstream (`Mutex<Vec<TcpStream>>`) và đo số kết nối được tái sử dụng.
4. Viết cùng cache LRU bằng Go hoặc Java, ghi độ trễ mỗi lô vào file, vẽ biểu đồ theo thời gian và so sánh.

## Tóm tắt
- GC quét đồ thị đối tượng sống → cache lớn gây đột biến độ trễ; Rust giải phóng tất định ngay khi drop.
- Discord, Cloudflare, Figma, npm, Dropbox chuyển vì độ trễ, chi phí, hiệu năng và tính đúng đắn — mỗi nơi có số đo cụ thể.
- Mẫu kỹ thuật lặp lại: arena + chỉ số, task async nhẹ, dùng lại bộ nhớ, đo bằng phân vị.

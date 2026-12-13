---
title: "Lời tựa"
summary: "Vì sao có cuốn sách này, nó dành cho ai, và nên đọc theo thứ tự nào."
---

# Lời tựa

Tôi viết dòng code đầu tiên của mình bằng Pascal, trên một chiếc máy tính mà ổ cứng còn được tính bằng megabyte. Từ đó đến nay, tôi đã đi qua C, C++, Java, JavaScript, Python, Go — mỗi ngôn ngữ đến với tôi như một lời hứa: *lần này, lập trình sẽ dễ hơn, nhanh hơn, an toàn hơn*. Lời hứa nào cũng đúng một phần. Và lời hứa nào cũng để lại một hóa đơn mà ai đó, ở một thời điểm nào đó — thường là hai giờ sáng, khi hệ thống production sập — phải trả.

Cuốn sách này kể về ngôn ngữ đầu tiên, trong suốt mấy chục năm làm nghề của tôi, khiến tôi cảm thấy hóa đơn ấy được **trả trước**, ngay trên bàn phím, trước khi chương trình kịp chạy. Đó là Rust.

## Vì sao lại là một cuốn sách, vào lúc này

Năm 2026, có một điều kỳ lạ đang xảy ra trong ngành phần mềm. Những hệ thống từng được coi là "không bao giờ đụng vào" — nhân hệ điều hành, trình duyệt, hạ tầng mạng của các công ty lớn nhất thế giới — đang được viết lại, từng phần một, bằng Rust. Google viết code mới của Android bằng Rust và thấy tỉ lệ lỗ hổng bộ nhớ giảm từ 76% xuống 24% trong năm năm. Microsoft đưa Rust vào nhân Windows. Nhân Linux, sau ba mươi năm chỉ có C, đã chấp nhận ngôn ngữ thứ hai. Cloudflare thay NGINX bằng một proxy viết bằng Rust và tiết kiệm hai phần ba lượng CPU. Công cụ lập trình cho Python và JavaScript — những ngôn ngữ chẳng liên quan gì đến Rust — được viết lại bằng Rust và nhanh hơn hàng chục, hàng trăm lần.

Và rồi có thêm một yếu tố mà năm năm trước chưa ai tính đến: **AI viết code**. Khi một trợ lý AI có thể đọc mười nghìn dòng C và đề xuất bản Rust tương đương trong vài phút, chi phí của việc "viết lại" — thứ từng là lý do số một để không bao giờ viết lại — bỗng giảm đi rất nhiều. Nhưng AI cũng sai. Nó bịa ra hàm không tồn tại, quên giải phóng bộ nhớ, tạo ra data race mà không ai thấy. Và ở đây Rust có một lợi thế mà không ngôn ngữ phổ biến nào khác có: **trình biên dịch của nó là một người kiểm duyệt không biết mệt**. Code do AI viết bằng C có thể biên dịch mà vẫn đầy lỗi; code do AI viết bằng Rust, nếu biên dịch được, thì cả một lớp lỗi khổng lồ đã bị loại bỏ. Sự kết hợp giữa *AI tạo code* và *Rust kiểm chứng code* là một trong những lý do lớn nhất khiến làn sóng chuyển dịch đang tăng tốc.

Cuốn sách này được viết cho những người đứng giữa làn sóng đó — dù bạn là sinh viên muốn học một ngôn ngữ có tương lai, là kỹ sư Go/Java/Python được giao nhiệm vụ "thử Rust cho dịch vụ này xem sao", hay là trưởng nhóm đang phải quyết định có nên đặt cược vào nó không.

## Một câu chuyện xuyên suốt

Học một ngôn ngữ qua danh sách cú pháp thì nhanh quên. Vì vậy, song song với kiến thức, cuốn sách theo chân một nhóm kỹ sư ở một công ty thanh toán Việt Nam — **Minh**, kỹ sư backend quen Go và Python; **chị Lan**, trưởng nhóm hạ tầng từng viết C cho thiết bị nhúng mười năm; **anh Khoa**, CTO luôn hỏi "chi phí bao nhiêu, rủi ro bao nhiêu"; và **Vy**, kỹ sư trẻ nhất nhóm, người dùng AI agent để viết code nhiều hơn ai hết. Họ bắt đầu từ một sự cố lúc nửa đêm, và qua từng chương, họ học Rust, tranh cãi về nó, mắc lỗi với nó, và cuối cùng chuyển dần những phần quan trọng nhất của hệ thống sang Rust — kể cả một mô hình phát hiện gian lận chạy trên GPU.

Nhóm kỹ sư và công ty của họ là **hư cấu**. Nhưng mọi sự cố họ gặp đều là những loại sự cố có thật, đã xảy ra ở rất nhiều công ty; và mọi dự án thật được nhắc tới trong sách — Discord, Cloudflare, Android, Linux, Windows, Firecracker, Zed... — đều kèm đường dẫn tới bài viết gốc của chính những người làm ra nó.

## Cấu trúc sách

- **Phần 1 — Nền tảng** (chương 1–6): từ lịch sử các ngôn ngữ lập trình đến ownership và borrowing — trái tim của Rust.
- **Phần 2 — Trung cấp** (chương 7–13): lỗi, collections, trait, lifetime, iterator, module, kiểm thử — những thứ bạn dùng mỗi ngày.
- **Phần 3 — Nâng cao** (chương 14–22): smart pointer, đồng thời, async, macro, `unsafe`, FFI, hiệu năng, lập trình nhúng.
- **Phần 4 — Dự án thực tế** (chương 23–27): vì sao và bằng cách nào các tổ chức lớn chuyển sang Rust, kèm ví dụ thu nhỏ chạy được.
- **Phần 5 — Rust và GPU** (chương 28–31): từ kiến trúc GPU đến compute shader, CUDA, và các dự án dùng GPU trực tiếp từ Rust.
- **Phần 6 — Phụ lục** (chương 32): lộ trình học tiếp, cheat sheet, và đoạn kết của câu chuyện.

Nếu bạn đã biết Rust cơ bản, có thể bắt đầu từ Phần 3. Nếu bạn là người ra quyết định và chỉ muốn biết "có nên chuyển không", hãy đọc chương 1, rồi cả Phần 4.

:::nho Một chương gồm những gì
Chương nào cũng đi theo cùng một nhịp: **câu chuyện** (nền hồng) đặt ra vấn đề, **kiến thức** và ví dụ chạy thật giải quyết nó, **góc chuyên sâu** dành cho người muốn biết bên dưới có gì, rồi **lỗi thường gặp**, **bài tập** và **lời giải tham khảo** được gập lại để bạn tự làm trước. Đọc lần đầu, bạn có thể bỏ qua góc chuyên sâu mà không mất mạch.
:::

## Phiên bản

Sách viết cho **Rust 1.100.1** (phát hành 27/11/2026) và **Edition 2024**. Rust ra phiên bản mới mỗi sáu tuần, và mỗi tính năng mới trong sách đều được ghi "có từ Rust 1.xx" để bạn biết khi đọc code cũ. Một số cột mốc bạn sẽ gặp:

| Phiên bản | Tính năng dùng trong sách |
|-----------|---------------------------|
| 1.85 | Edition 2024, async closure |
| 1.86 | Trait upcasting |
| 1.88 | Let chains (`if let ... && let ...`) |
| 1.93–1.94 | `as_array`, `pop_front_if`, `array_windows` |
| 1.95 | `cfg_select!`, if-let guard, `Vec::push_mut`, `Atomic*::update` |
| 1.96–1.97 | `assert_matches!`, `bit_width`; target CUDA nâng tối thiểu lên `sm_70` |
| 1.98 | `algebraic_add`, `format_into`, `strip_circumfix` |
| 1.99 | Định nghĩa hàm C-variadic bằng Rust, `Vec::into_parts` |
| 1.100 | Kiểu never `!`, trait `Allocator`, `DropGuard`, `Box::map`, `Vec::from_fn` |

Nguồn: các bài "Announcing Rust 1.xx" tại <https://blog.rust-lang.org/>.

## Code mẫu

Mọi ví dụ trong sách đều nằm trong thư mục `code/` của repo, được biên dịch và chạy thật trước khi đưa vào sách. Bạn sẽ không thấy đoạn code nào được dán tay: công cụ build chèn đúng file nguồn, và phần "Kết quả chạy" là output thật trên máy của tôi (Windows 11, CPU 8 luồng, GPU tích hợp Intel Iris Xe). Con số thời gian trên máy bạn sẽ khác — điều đáng chú ý là tỉ lệ và xu hướng.

```bash
git clone https://github.com/phamtuanchip/rust_book
cd rust_book/code
cargo run --release --bin xin_chao        # chạy một ví dụ
cargo test --workspace                    # chạy toàn bộ test
```

Thư mục gốc có file `rust-toolchain.toml` khóa phiên bản 1.100.1: lần đầu bạn chạy `cargo`, `rustup` tự cài đúng bản.

Các đoạn code minh họa cần phần cứng hoặc công cụ đặc biệt (vi điều khiển, GPU NVIDIA) được ghi rõ là *minh họa* kèm yêu cầu phần cứng.

## Quy ước

Thuật ngữ tiếng Anh được giữ nguyên — ownership, borrow, trait, lifetime, warp, kernel... — vì đó là những từ bạn sẽ gặp trong thông báo lỗi, tài liệu và buổi phỏng vấn. Lần đầu xuất hiện, chúng được giải thích bằng tiếng Việt. Tên biến và hàm trong ví dụ dùng tiếng Việt không dấu, để bạn phân biệt ngay đâu là từ khóa của Rust và đâu là tên do chúng ta tự đặt.

Số liệu về các dự án thật đều là số do chính tổ chức đó công bố, trong bối cảnh của họ. Chúng là bằng chứng, không phải lời hứa cho dự án của bạn.

## Lời cảm ơn

Cảm ơn cộng đồng Rust — những người viết ra trình biên dịch có thông báo lỗi tử tế nhất mà tôi từng thấy, và những tài liệu miễn phí tuyệt vời mà cuốn sách này đứng trên vai. Cảm ơn những người bạn đã đọc bản nháp và hỏi "nhưng tại sao?" ở mọi chỗ tôi tưởng là hiển nhiên.

Khi trình biên dịch từ chối code của bạn — và nó sẽ từ chối, rất nhiều lần — hãy nhớ: nó đang làm công việc mà ở ngôn ngữ khác, bạn phải tự làm lúc hai giờ sáng.

*Tommy Pham*

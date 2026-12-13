---
chapter: 2
title: "Cài đặt, Cargo và bộ công cụ"
part: 1
code: code/chapter-02
summary: "Một bộ công cụ chuẩn cho mọi dự án: cài bằng rustup, làm việc hằng ngày với Cargo, và vì sao không bao giờ được đo tốc độ bằng bản debug."
---

# Chương 2. Cài đặt, Cargo và bộ công cụ

## Mục tiêu

Một ngôn ngữ dù hay đến mấy cũng sẽ bị bỏ rơi nếu việc cài đặt và bắt đầu một dự án là cực hình. Chương này đưa bạn qua mọi thứ cần có trước khi viết dòng Rust nghiêm túc đầu tiên:

- cài Rust bằng `rustup`, hiểu thế nào là toolchain, channel (stable, beta, nightly) và target;
- dùng Cargo để tạo dự án, biên dịch, chạy, thêm thư viện, chạy test và sinh tài liệu;
- làm quen với bốn công cụ bạn sẽ dùng mỗi ngày: `rustfmt`, `clippy`, `rust-analyzer` và `cargo doc`;
- hiểu sự khác biệt giữa bản build debug và release — điều mà rất nhiều người mới đo sai hiệu năng vì không biết.

## Câu chuyện: một tuần để build được dự án C

Ngày đầu tiên chị Lan nhận lại thư viện phân tích thẻ viết bằng C, chị mất gần một tuần chỉ để build được nó trên máy mình. Dự án dùng Makefile viết tay từ tám năm trước, phụ thuộc vào một phiên bản OpenSSL cụ thể phải tự biên dịch, một thư viện XML được chép thẳng mã nguồn vào thư mục `vendor/` và đã bị ai đó sửa vài dòng không ghi lại, cùng một script shell chỉ chạy được trên đúng một phiên bản CentOS. Không có công cụ format chung, nên mỗi file có một kiểu thụt lề khác nhau tùy người viết. Không có lệnh chạy test thống nhất — vì gần như không có test.

Khi Minh mở dự án Rust đầu tiên của nhóm, anh chỉ gõ:

```bash
git clone ...
cd card-parser
cargo build
```

Rustup tự chọn và, nếu thiếu, tải toolchain được ghi trong dự án. Cargo tải mọi thư viện phụ thuộc với phiên bản chính xác từng chữ số, biên dịch song song trên tất cả các nhân CPU, và hai phút sau, mọi thứ sẵn sàng. `cargo test` chạy toàn bộ test. `cargo fmt` định dạng code theo một chuẩn mà cả cộng đồng Rust dùng chung.

— Cái này mà có từ mười năm trước thì chị đã đỡ được bao nhiêu đêm, — chị Lan nói, nửa đùa nửa thật.

Đây là một lợi thế của Rust mà người ta ít nói tới, nhưng ai từng làm việc với C hay C++ đều trân trọng: **Rust đi kèm một bộ công cụ chuẩn duy nhất**, và mọi dự án Rust trên thế giới đều dùng nó.

## Kiến thức

### 1. Cài đặt bằng rustup

Cách duy nhất được khuyến nghị để cài Rust là dùng `rustup` — trình quản lý phiên bản chính thức.

```bash
# Linux/macOS
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# Windows: tải rustup-init.exe từ https://rustup.rs (cần Visual Studio Build Tools cho linker MSVC)

rustc --version          # rustc 1.100.1 (...)
cargo --version
rustup update            # lên bản stable mới nhất
rustup toolchain install nightly   # cài thêm nightly để thử tính năng chưa ổn định
rustup target add wasm32-unknown-unknown   # thêm target biên dịch chéo
```

Trên Windows, Rust dùng linker của Microsoft, nên bạn cần cài "Visual Studio Build Tools" với gói "Desktop development with C++". Trình cài đặt `rustup-init.exe` sẽ nhắc bạn nếu chưa có. Trên Linux và macOS, bạn cần một trình biên dịch C (gcc hoặc clang) cho bước liên kết — gần như máy nào cũng có sẵn.

Sau khi cài, bạn có ba chương trình chính: `rustc` (trình biên dịch), `cargo` (hệ thống build và quản lý gói) và `rustup` (quản lý chính chúng). Trong thực tế bạn sẽ hiếm khi gọi `rustc` trực tiếp; Cargo gọi nó cho bạn.

{{fig:ch02-ba-cong-cu}}

**Toolchain và channel.** `rustup` có thể giữ nhiều bộ công cụ (toolchain) cùng lúc. Rust có ba "kênh" (channel) phát hành:

- **stable**: phiên bản chính thức, mỗi sáu tuần một bản. Code production luôn dùng kênh này.
- **beta**: bản stable tiếp theo, đang được kiểm thử. Hữu ích để kiểm tra dự án của bạn có bị ảnh hưởng gì bởi phiên bản sắp tới không.
- **nightly**: build mỗi đêm từ nhánh phát triển, có những tính năng thử nghiệm phải bật bằng `#![feature(...)]`. Dùng để thử nghiệm, không dùng cho production.

Cơ chế "đoàn tàu" (*release train*) này là lý do Rust có thể ra phiên bản đều như vắt chanh: một tính năng hoàn thiện sẽ lên tàu nightly, sáu tuần sau chuyển sang beta, sáu tuần sau nữa thành stable. Không có tính năng nào làm trễ cả đoàn tàu.

{{fig:ch02-doan-tau}}

**Khóa phiên bản cho dự án.** Một dự án có thể ghi rõ nó cần toolchain nào bằng file `rust-toolchain.toml` ở thư mục gốc. Khi bất kỳ ai chạy `cargo` trong thư mục đó, `rustup` tự cài và dùng đúng phiên bản. Sách này làm vậy:

{{code:../rust-toolchain.toml}}

Nhờ file này, dù bạn đọc sách vào năm 2028 khi Rust đã lên 1.130, các ví dụ vẫn biên dịch với đúng phiên bản 1.100.1 mà chúng được viết. (Tất nhiên, nhờ cam kết ổn định, chúng gần như chắc chắn cũng biên dịch được với phiên bản mới hơn.)

**Target.** Một target là bộ ba "kiến trúc–nhà cung cấp–hệ điều hành" mà trình biên dịch sinh mã cho, ví dụ `x86_64-pc-windows-msvc`, `aarch64-apple-darwin`, `wasm32-unknown-unknown` (WebAssembly) hay `thumbv7em-none-eabihf` (vi điều khiển ARM Cortex-M4). Cài thêm target bằng `rustup target add` là bạn biên dịch chéo được, không cần cài cả một bộ công cụ riêng như với C. Chương 22 dùng điều này để đưa code Rust lên vi điều khiển và trình duyệt.

### 2. Cargo: một dự án tối thiểu

**Muốn chạy code của sách ngay?** Chạy trong thư mục `code` của repo đã clone, không phải trong dự án `hello` tự tạo ở ví dụ bên dưới:

```bash
git clone https://github.com/phamtuanchip/rust_book.git
cd rust_book/code
rustup show active-toolchain
cargo run --locked -p chapter-01 --bin xin_chao
```

Lần đầu có thể cần mạng để tải toolchain và dependency. Nếu gặp “could not find Cargo.toml”, kiểm tra lại thư mục hiện tại. Nếu `cargo` chưa có sau khi cài rustup, mở terminal mới. Các ví dụ Chương 1–6 không cần GPU.

```bash
cargo new hello        # tạo binary; cargo new --lib ten cho thư viện
cd hello
cargo run              # build (debug) + chạy
cargo build --release  # build tối ưu -> target/release/
cargo check            # chỉ kiểm tra kiểu, không sinh mã: nhanh nhất khi đang code
cargo test             # chạy test
cargo doc --open       # sinh tài liệu HTML cho dự án và mọi dependency
```

`cargo new hello` tạo ra một cấu trúc tối giản: file `Cargo.toml` mô tả dự án, thư mục `src/` với `main.rs` chứa một chương trình "Hello, world!", và một repo git đã khởi tạo sẵn kèm `.gitignore`. Không có gì thừa.

Hãy để ý lệnh `cargo check`. Nó chạy toàn bộ phần phân tích của trình biên dịch — kiểm tra kiểu, kiểm tra ownership và borrowing — nhưng không sinh mã máy, nên nhanh hơn `cargo build` nhiều lần. Khi đang viết code và chỉ muốn biết "có lỗi không", hãy dùng `cargo check`. Thực tế, rust-analyzer trong trình soạn thảo của bạn chạy đúng phần việc này mỗi khi bạn lưu file.

{{fig:ch02-rustc}}

:::meo Vòng lặp làm việc trong ngày
Mở một cửa sổ terminal bên cạnh trình soạn thảo, gõ `cargo check` sau mỗi thay đổi nhỏ, và chỉ chạy `cargo test` khi `check` đã sạch. Sửa *lỗi đầu tiên* rồi chạy lại: nhiều lỗi phía sau chỉ là hệ quả và sẽ tự biến mất.
:::

**Cargo.toml.** File `Cargo.toml` (định dạng TOML, dễ đọc như INI nhưng có cấu trúc) mô tả một *package*: tên, phiên bản, edition, các thư viện phụ thuộc. Package của chương này dùng lại cấu hình chung từ workspace:

{{code:chapter-02/Cargo.toml}}

Toàn bộ code trong sách được tổ chức thành một **workspace** — một nhóm package dùng chung file khóa phiên bản và thư mục build. Đây là file gốc của workspace:

{{code:Cargo.toml}}

{{fig:ch02-workspace}}

Ba dòng đáng chú ý:

- `edition = "2024"`: phiên bản ngôn ngữ. Edition quyết định một số quy tắc cú pháp và hành vi mặc định. Mọi dự án mới nên dùng edition mới nhất.
- `rust-version = "1.100"`: phiên bản Rust tối thiểu. Nếu ai đó dùng toolchain cũ hơn, Cargo báo lỗi rõ ràng ngay từ đầu, thay vì để họ gặp một lỗi biên dịch khó hiểu ở giữa chừng.
- `resolver = "3"`: thuật toán chọn phiên bản thư viện phụ thuộc. Phiên bản 3 (mặc định của edition 2024) biết tôn trọng `rust-version`: nó sẽ ưu tiên những phiên bản thư viện còn tương thích với toolchain bạn khai báo.

### 3. Thêm thư viện

Thư viện trong Rust được gọi là **crate**. Kho crate công cộng là <https://crates.io>, với hơn trăm nghìn crate. Mỗi crate được đăng lên đều tự động có trang tài liệu ở <https://docs.rs>, sinh từ chính comment trong mã nguồn.

```bash
cargo add rayon                       # thêm vào [dependencies]
cargo add tokio --features full
cargo add --dev criterion             # chỉ dùng khi test/bench
cargo tree                            # xem cây phụ thuộc
cargo update                          # cập nhật trong phạm vi semver cho phép
```

Phiên bản crate tuân theo **semver** (*semantic versioning*): `MAJOR.MINOR.PATCH`. Khi bạn ghi `rayon = "1"`, Cargo hiểu là "bất kỳ phiên bản nào từ 1.0.0 trở lên nhưng dưới 2.0.0", vì theo quy ước, phiên bản MINOR và PATCH không được phá vỡ API. Phiên bản chính xác mà Cargo chọn được ghi vào file `Cargo.lock`.

Đọc yêu cầu phiên bản là kỹ năng nhỏ nhưng dùng cả đời:

| Viết trong `Cargo.toml` | Cargo chấp nhận | Khi nào dùng |
|---|---|---|
| `"1"` hoặc `"1.0"` | từ 1.0.0 tới trước 2.0.0 | mặc định, phù hợp với đa số crate |
| `"1.4.2"` | từ 1.4.2 tới trước 2.0.0 | bạn cần một tính năng có từ 1.4.2 |
| `"0.8"` | từ 0.8.0 tới trước **0.9.0** | crate chưa tới 1.0: đổi số giữa cũng có thể phá API |
| `"=1.4.2"` | đúng 1.4.2 | hiếm: hai crate phải khớp nhau từng bản |

:::can-than `"1.4.2"` không có nghĩa là đúng bản 1.4.2
Nhiều người mới đọc dòng này như một phiên bản cố định. Nó là *mức tối thiểu*. Thứ cố định là `Cargo.lock`. Vì vậy, trên máy CI hãy chạy `cargo build --locked`: nếu file khóa không khớp `Cargo.toml`, lệnh sẽ báo lỗi thay vì âm thầm chọn lại phiên bản.
:::

Quy tắc về `Cargo.lock` rất đơn giản: với **ứng dụng** (chương trình chạy được), hãy commit nó vào git, để mọi máy — máy bạn, máy đồng nghiệp, máy CI, máy production — build ra đúng cùng một bộ thư viện. Với **thư viện**, việc commit là tùy chọn, vì người dùng thư viện của bạn sẽ có `Cargo.lock` riêng của họ.

Một lời cảnh báo nhỏ: dễ dàng thêm thư viện cũng có nghĩa là dễ dàng có cây phụ thuộc hàng trăm crate. Mỗi crate là một đoạn code bạn tin tưởng chạy trên máy mình. Với dự án nghiêm túc, hãy dùng `cargo tree` để biết mình đang phụ thuộc vào những gì, và cân nhắc các công cụ như `cargo audit` (kiểm tra lỗ hổng đã biết) và `cargo deny` (kiểm soát giấy phép và nguồn gốc).

### 4. Cargo truyền thông tin vào chương trình

Cargo không chỉ build. Nó còn truyền thông tin về dự án vào chương trình thông qua biến môi trường lúc biên dịch:

{{bin:chapter-02/cargo_info}}

{{out:chapter-02/cargo_info}}

`env!("CARGO_PKG_VERSION")` đọc biến môi trường **lúc biên dịch** và nhúng giá trị vào chương trình như một hằng chuỗi. Nếu biến không tồn tại, chương trình không biên dịch được. Đây là cách các công cụ dòng lệnh viết bằng Rust in ra phiên bản của mình khi bạn gõ `--version`: số phiên bản chỉ cần sửa ở một chỗ duy nhất là `Cargo.toml`.

`cfg!(debug_assertions)` trả về `true` nếu đang build ở chế độ debug. Bạn có thể dùng nó để bật thêm log hoặc kiểm tra chỉ trong lúc phát triển.

Dòng cuối in kích thước của `usize` — kiểu số nguyên có kích thước bằng con trỏ của máy: 8 byte trên máy 64 bit, 4 byte trên máy 32 bit. Hàm `size_of` không cần `std::mem::` phía trước vì từ Rust 1.80 nó đã nằm trong *prelude* — tập những thứ được tự động đưa vào mọi chương trình.

### 5. Bộ công cụ hằng ngày

| Công cụ | Lệnh | Việc |
|---|---|---|
| rustfmt | `cargo fmt` | Định dạng code theo một chuẩn chung. Không còn tranh luận dấu ngoặc. |
| clippy | `cargo clippy -- -D warnings` | Hơn 700 lint: code chưa đúng phong cách Rust, lỗi tiềm ẩn, hiệu năng. CI của sách chạy clippy với cảnh báo = lỗi. |
| rust-analyzer | (extension VS Code, Zed, JetBrains RustRover, Neovim...) | Gợi ý, hiển thị kiểu suy luận, nhảy định nghĩa, refactor. |
| cargo doc | `cargo doc --open` | Tài liệu từ comment `///`. |
| miri | `cargo +nightly miri test` | Thông dịch code để phát hiện UB trong `unsafe` (chương 19). |

**rustfmt** giải quyết một cuộc chiến đã kéo dài hàng chục năm: tab hay dấu cách, dấu ngoặc nhọn cùng dòng hay xuống dòng. Câu trả lời của cộng đồng Rust là: *không quan trọng, miễn là tất cả giống nhau*. Chạy `cargo fmt` trước mỗi commit, và code review sẽ không bao giờ phải bàn về định dạng nữa.

**clippy** — đặt theo tên trợ lý chiếc kẹp giấy nổi tiếng của Microsoft Office — là người hướng dẫn tận tâm nhất bạn có thể có khi học Rust. Nó không chỉ bắt lỗi; nó dạy bạn cách viết Rust "đúng chất". Viết `if x == true`, nó gợi ý `if x`. Viết vòng lặp `for i in 0..v.len()` để đọc `v[i]`, nó gợi ý dùng iterator. Viết `x % 2 == 0`, nó gợi ý `x.is_multiple_of(2)`. Hãy coi mỗi cảnh báo của clippy là một bài học nhỏ.

**rust-analyzer** là "bộ não" cung cấp tính năng thông minh cho trình soạn thảo: tự động hoàn thành, hiển thị kiểu mà trình biên dịch suy luận ra ngay trên dòng code, nhảy đến định nghĩa, đổi tên biến trên toàn dự án. Với Rust — một ngôn ngữ suy luận kiểu mạnh — việc *nhìn thấy* kiểu của từng biến giúp bạn học nhanh hơn rất nhiều.

Đây cũng là bộ công cụ mà AI agent dùng khi viết Rust. Khi Vy giao việc cho agent, cô yêu cầu rõ: "sau mỗi thay đổi, chạy `cargo check`, `cargo clippy -- -D warnings` và `cargo test`; chỉ báo xong khi cả ba đều sạch." Ba lệnh đó biến những tiêu chuẩn mơ hồ như "code tốt" thành những điều kiện mà máy kiểm tra được.

### 6. Debug và release khác nhau thế nào

| | `cargo build` (dev) | `cargo build --release` |
|---|---|---|
| Tối ưu | `opt-level = 0` | `opt-level = 3` |
| Tràn số nguyên | **panic** | quay vòng (wrapping) |
| `debug_assert!` | chạy | bỏ |
| Tốc độ | chậm hơn có khi 10–50 lần | nhanh |

Bản debug biên dịch nhanh, giữ đủ thông tin cho trình gỡ lỗi, và kiểm tra thêm nhiều thứ — ví dụ, phép cộng số nguyên bị tràn sẽ làm chương trình panic, giúp bạn phát hiện lỗi sớm. Bản release bật mọi tối ưu của LLVM, bỏ các kiểm tra chỉ dành cho lúc phát triển, và có thể nhanh hơn hàng chục lần.

Đây là cái bẫy kinh điển của người mới: viết một chương trình Rust, chạy bằng `cargo run`, thấy nó chậm hơn bản Go hay thậm chí bản Python, rồi kết luận "Rust cũng chẳng nhanh lắm". **Đừng bao giờ đo hiệu năng bằng bản debug.** Mọi con số thời gian trong cuốn sách này đều đo bằng `--release`.

## Góc chuyên sâu: Cargo làm gì khi bạn gõ `cargo build`

Hiểu Cargo làm gì bên dưới giúp bạn tổ chức dự án lớn tốt hơn:

1. Đọc `Cargo.toml`, giải quyết phiên bản các thư viện phụ thuộc, ghi kết quả vào `Cargo.lock`.
2. Tải mã nguồn các crate về bộ nhớ đệm `~/.cargo/registry`.
3. Chạy `build.rs` nếu có — một script build viết bằng Rust, ví dụ để biên dịch code C đi kèm hoặc sinh code tự động.
4. Gọi `rustc` cho từng crate theo thứ tự phụ thuộc, song song hết mức có thể. Mỗi crate là một **đơn vị biên dịch**.
5. Lưu kết quả trung gian trong thư mục `target/` để lần build sau chỉ biên dịch lại phần thay đổi (*incremental compilation*).

{{fig:ch02-cargo-build}}

Điểm khác biệt lớn so với C là đơn vị biên dịch. Trong C, mỗi file `.c` được biên dịch độc lập. Trong Rust, cả một crate được biên dịch cùng lúc. Điều này cho phép trình biên dịch tối ưu xuyên suốt các file, nhưng cũng có nghĩa là một crate rất lớn sẽ biên dịch chậm. Lời khuyên thực tế: khi dự án lớn dần, hãy chia nó thành nhiều crate nhỏ trong một workspace. Cargo sẽ biên dịch chúng song song, và khi bạn sửa một crate, chỉ crate đó và những crate phụ thuộc vào nó phải biên dịch lại. Chương 12 nói kỹ hơn về cách tổ chức này.

Thời gian biên dịch là phàn nàn phổ biến nhất về Rust, và nhóm phát triển đang làm việc liên tục để cải thiện nó: biên dịch song song phần frontend, backend Cranelift cho bản debug nhanh hơn, linker nhanh hơn được bật mặc định trên Linux. Nhưng ở thời điểm sách viết, Rust vẫn biên dịch chậm hơn Go đáng kể.

## Lỗi thường gặp

- **Windows thiếu Visual Studio Build Tools.** Lỗi `link.exe not found`. Cài gói "Desktop development with C++", hoặc dùng toolchain `x86_64-pc-windows-gnu`.
- **Cài Rust bằng trình quản lý gói của bản phân phối Linux** (`apt install rustc`). Phiên bản thường cũ cả năm. Hãy dùng rustup.
- **Không commit `Cargo.lock` cho ứng dụng.** Mỗi máy build một bộ phiên bản khác nhau, và lỗi "chạy trên máy tôi" quay trở lại.
- **Đo hiệu năng bằng `cargo run`** không có `--release`.
- **Xóa thư mục `target/` mỗi lần build** vì nghĩ nó là "rác". Đó là bộ nhớ đệm giúp build lại nhanh. Nó có thể rất lớn (vài GB), nhưng đừng xóa trừ khi cần giải phóng ổ đĩa.

## Bài tập

1. Tạo dự án `cargo new dem_tu`, thêm crate `regex` bằng `cargo add`, viết chương trình đếm số từ trong một chuỗi.
2. Chạy `cargo clippy` trên dự án đó và sửa mọi cảnh báo. Đọc giải thích của từng lint bằng đường dẫn mà clippy in ra.
3. Thêm `rust-toolchain.toml` khóa phiên bản 1.100.1. Chạy `rustup show` để thấy toolchain nào đang được chọn và vì sao.
4. Viết vòng lặp tính tổng 10⁹ số nguyên. So sánh thời gian chạy giữa `cargo run` và `cargo run --release`.
5. Chạy `cargo tree` trên một dự án dùng `tokio` với feature `full`. Có bao nhiêu crate? Crate nào bạn chưa từng nghe tên?

## Lời giải tham khảo

**Bài 1.** Không cần `regex` vẫn đếm được từ, và đó là một bài học riêng: trước khi thêm crate, hãy xem thư viện chuẩn đã có gì. Bản dưới đây dùng `split_whitespace` và trả lời luôn bài 4.

{{bin:chapter-02/loi_giai_ch02}}

{{out:chapter-02/loi_giai_ch02}}

Nếu vẫn muốn dùng `regex`, phần lõi là `Regex::new(r"\w+")?.find_iter(s).count()`. `\w` của crate này hiểu Unicode, nên "Việt" được tính là một từ.

**Bài 4.** Ở bản release bạn có thể thấy vòng lặp chạy trong 0 giây. LLVM nhận ra tổng 1 + 2 + … + n có công thức và thay cả vòng lặp bằng một phép nhân. Hàm `black_box` trong lời giải che giá trị `n` khỏi trình tối ưu, nhưng nó không cấm tối ưu phần thân vòng lặp. Đây là bài học đầu tiên về đo hiệu năng, và chương 21 sẽ quay lại.

**Bài 5.** Số crate thay đổi theo phiên bản và hệ điều hành. Đếm bằng `cargo tree --prefix none --no-dedupe | sort -u`.

## Tóm tắt

- `rustup` quản lý toolchain, channel và target; `rust-toolchain.toml` khóa phiên bản cho từng dự án.
- Cargo là hệ build, trình quản lý gói, công cụ chạy test và sinh tài liệu trong một. Mọi dự án Rust đều bắt đầu bằng `cargo build`.
- `cargo fmt`, `cargo clippy` và rust-analyzer là bộ ba bạn nên dùng từ ngày đầu — và cũng là "luật chơi" để kiểm tra code do AI viết.
- Luôn đo hiệu năng bằng `--release`. Bản debug có thể chậm hơn hàng chục lần.

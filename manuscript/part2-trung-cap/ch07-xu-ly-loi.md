---
chapter: 7
title: "Xử lý lỗi: Result, Option, panic và kiểu never"
part: 2
code: code/chapter-07
summary: "Lỗi nằm ngay trong kiểu trả về, nên không ai quên được nó. Khi nào trả Result, khi nào panic, và làm sao để lỗi tự kể lại câu chuyện của mình."
---

# Chương 7. Xử lý lỗi: Result, Option, panic và kiểu never

## Mục tiêu

Mọi chương trình thật đều phải đối mặt với lỗi: file không tồn tại, mạng chập chờn, người dùng nhập "abc" vào ô số tiền, ngân hàng đối tác trả về một mã lỗi chưa từng thấy. Cách một ngôn ngữ xử lý lỗi định hình toàn bộ phong cách code viết bằng nó. Đọc xong chương này, bạn sẽ:

- phân biệt **lỗi có thể phục hồi** (dùng `Result`) với **lỗi lập trình** (dùng `panic!`), và biết khi nào chọn cái nào;
- dùng thành thạo toán tử `?`, `map_err`, `ok_or`, và chuyển đổi lỗi tự động qua `From`;
- thiết kế kiểu lỗi riêng; biết khi nào dùng `Box<dyn Error>`, `thiserror` hay `anyhow`;
- hiểu kiểu never `!` — một trong những tính năng chờ đợi lâu nhất của Rust, chính thức ổn định ở **Rust 1.100**.

## Câu chuyện: dòng `err` bị bỏ qua

Khi nhóm của Minh bắt đầu viết lại thư viện thẻ, việc đầu tiên Vy làm là đưa toàn bộ mã C cho AI agent và yêu cầu một bản Rust. Như đã kể ở phần mở đầu, bản nháp đầu tiên có 143 lỗi biên dịch. Khoảng một phần ba trong số đó có chung một nguồn gốc: mã C trả về mã lỗi dạng số nguyên — `-1` nghĩa là "dữ liệu ngắn quá", `-2` là "sai checksum", `-3` là "không nhận ra loại thẻ" — và ở rất nhiều chỗ, mã C *không kiểm tra* giá trị trả về. Agent dịch sang Rust trung thành đến mức gọi hàm trả về `Result` rồi bỏ qua nó, và trình biên dịch Rust cảnh báo ở từng chỗ một.

Minh nhận ra vấn đề này không chỉ có ở mã C. Anh mở dịch vụ trạng thái giao dịch viết bằng Go và tìm kiếm mẫu `_ = ` và `, _ :=`. Ba mươi bảy kết quả — ba mươi bảy chỗ lỗi bị lờ đi một cách có chủ đích hoặc vô tình. Một trong số đó là lời gọi ghi log kiểm toán; nếu ổ đĩa đầy, giao dịch vẫn được xử lý nhưng không có dấu vết nào được ghi lại.

Mỗi ngôn ngữ có một triết lý xử lý lỗi riêng, và mỗi triết lý có một điểm mù:

- **C** trả mã lỗi qua giá trị trả về hoặc biến toàn cục `errno`. Bỏ qua chúng là việc dễ nhất trên đời — chỉ cần không viết gì cả.
- **Java** dùng exception. Chữ ký `int parse(String s)` không cho bạn biết nó có thể ném gì. Checked exception được thiết kế để giải quyết điều đó, nhưng phần lớn code né tránh chúng bằng cách bọc thành `RuntimeException`.
- **Go** trả lỗi như một giá trị thứ hai: `v, err := parse(s)`. Rất rõ ràng — bạn nhìn thấy lỗi ngay. Nhưng nếu bạn quên viết `if err != nil`, chương trình vẫn biên dịch và dùng `v` với giá trị mặc định.

Rust chọn một cách khác: **lỗi nằm trong kiểu trả về**, và bạn không thể lấy giá trị ra mà không đối diện với khả năng có lỗi.

## Kiến thức

### 1. `Result` và toán tử `?`

Như bạn đã thấy ở chương 6, `Result<T, E>` là một enum với hai biến thể: `Ok(T)` chứa giá trị khi thành công, `Err(E)` chứa lỗi khi thất bại. Một hàm phân tích số có chữ ký:

```rust
fn parse(s: &str) -> Result<u32, ParseIntError>
```

Chữ ký này nói với người gọi mọi điều họ cần biết: hàm có thể thất bại, và nếu thất bại thì lỗi có kiểu `ParseIntError`. Muốn lấy `u32` ra, bạn **phải** làm một trong ba việc:

- Xử lý cả hai trường hợp bằng `match` hoặc `if let`.
- Đẩy lỗi lên cho người gọi mình bằng toán tử `?`.
- Gọi `.unwrap()` hoặc `.expect("...")` — tuyên bố công khai rằng "tôi chấp nhận chương trình dừng lại nếu có lỗi ở đây".

Không có lựa chọn thứ tư là "quên". Ngoài ra, `Result` được đánh dấu `#[must_use]`: nếu bạn gọi một hàm trả về `Result` và không dùng kết quả, trình biên dịch sẽ cảnh báo. Đó chính là những cảnh báo mà agent của Vy nhận được.

{{bin:chapter-07/xu_ly_loi}}

{{out:chapter-07/xu_ly_loi}}

Ví dụ này đọc cấu hình từ một đoạn văn bản dạng `khoa=gia_tri`. Hãy đi qua từng phần.

**Kiểu lỗi riêng.** `LoiCauHinh` là một enum với ba loại lỗi: thiếu khóa, giá trị không phải số, và giá trị nằm ngoài khoảng cho phép. Mỗi loại mang đúng thông tin cần thiết để hiểu lỗi — tên khóa, lỗi gốc từ việc phân tích số, giá trị vi phạm. Vì là enum, người gọi có thể `match` từng loại để xử lý khác nhau: thiếu khóa thì dùng giá trị mặc định, sai số thì báo người dùng sửa file.

Để kiểu lỗi hòa nhập với hệ sinh thái Rust, ta cài đặt hai trait. `Display` quy định cách lỗi được in ra cho *con người* đọc. `std::error::Error` đánh dấu đây là một kiểu lỗi, cho phép nó được dùng ở mọi nơi chấp nhận "một lỗi bất kỳ".

**Toán tử `?`.** Trong hàm `doc_cau_hinh`, dòng `let luong = doc_so(van_ban, "luong")?;` làm hai việc: nếu `doc_so` trả về `Ok(v)`, nó lấy `v` ra và gán cho `luong`; nếu trả về `Err(e)`, nó **thoát khỏi hàm ngay lập tức** và trả về `Err(e)` cho người gọi.

Chính xác hơn, `expr?` tương đương với:

```rust
match expr {
    Ok(v) => v,
    Err(e) => return Err(From::from(e)),
}
```

Phần `From::from(e)` là chìa khóa: lỗi được **tự động chuyển đổi** sang kiểu lỗi của hàm hiện tại, nếu có một cài đặt `From` phù hợp. Đó là lý do trong `main` — hàm trả về `Result<(), Box<dyn Error>>` — ta có thể dùng `?` trên một `Result<CauHinh, LoiCauHinh>`: thư viện chuẩn có sẵn cài đặt chuyển bất kỳ kiểu nào implement `Error` thành `Box<dyn Error>`.

{{fig:ch07-dau-hoi}}

So với Go, nơi mỗi lời gọi hàm có thể lỗi cần ba dòng `if err != nil { return err }`, toán tử `?` gói tất cả vào một ký tự — nhưng vẫn *hiển thị* trong code. Người đọc thấy `?` và biết ngay: "chỗ này có thể thoát sớm vì lỗi".

**Chuyển đổi giữa `Option` và `Result`.** Hàm `doc_so` dùng `find_map` để tìm dòng có khóa cần thiết. Kết quả là một `Option` — có thể không tìm thấy. `.ok_or(LoiCauHinh::ThieuKhoa(khoa))` biến `Option` thành `Result`: `Some(v)` thành `Ok(v)`, `None` thành `Err(...)` với lỗi bạn chỉ định. Sau đó `?` đẩy lỗi lên nếu có.

**Thêm ngữ cảnh cho lỗi.** `.map_err(|e| LoiCauHinh::SaiSo { khoa, nguon: e })` biến `ParseIntError` thành lỗi của chúng ta, và quan trọng hơn, gắn thêm *tên khóa* bị lỗi. Một lỗi "invalid digit found in string" không cho bạn biết gì; một lỗi "'luong' khong phai so: invalid digit found in string" chỉ ngay chỗ cần sửa. Đừng bao giờ để lỗi mất ngữ cảnh trên đường đi lên.

{{fig:ch07-ngu-canh}}

**`?` trên `Option`.** Trong closure của `find_map`, `l.strip_prefix(khoa)?` dùng `?` trên một `Option`: nếu `None`, closure trả về `None` ngay. Cùng một toán tử, hoạt động trên cả hai kiểu.

Khi đọc code Rust của người khác, bạn sẽ gặp một nhóm phương thức lặp đi lặp lại. Chúng chỉ là những `match` được đặt tên:

| Viết | Nghĩa là |
|---|---|
| `r.map_err(f)?` | đổi lỗi rồi đẩy lên |
| `o.ok_or(e)?` | vắng mặt thì coi là lỗi `e` |
| `o.ok_or_else(\|\| tao_loi())?` | như trên, nhưng chỉ tạo lỗi khi thật sự cần |
| `r.ok()` | bỏ thông tin lỗi, chỉ giữ "có hay không" |
| `r.unwrap_or_else(\|e\| ...)` | có lỗi thì tính một giá trị thay thế |
| `r.inspect_err(\|e\| ghi_log(e))?` | ngó lỗi một cái để ghi log, rồi vẫn đẩy lên |

:::can-than Log *hoặc* trả lỗi, đừng làm cả hai ở mọi tầng
Nếu mỗi tầng đều ghi log rồi trả lỗi lên, một sự cố sẽ hiện thành năm dòng log giống nhau và người trực đêm tưởng có năm sự cố. Hãy để tầng *xử lý* lỗi ghi log. Các tầng giữa chỉ thêm ngữ cảnh và đẩy lên.
:::

**`main` trả về `Result`.** Nếu `main` trả về `Err`, Rust in lỗi ra stderr và thoát với mã khác 0 — đúng hành vi mà các script shell và hệ thống CI mong đợi.

### 2. `panic!` dành cho bug, không dành cho người dùng

{{bin:chapter-07/panic_demo}}

{{out:chapter-07/panic_demo}}

`panic!` — và những thứ gây panic như `assert!`, `unwrap()`, `expect()`, truy cập chỉ số vượt biên — dừng luồng hiện tại. Trên đường thoát, Rust "tháo" stack (*unwinding*) và chạy destructor của mọi giá trị đang sống, để file được đóng và khóa được nhả. Sau đó nó in thông báo cùng vị trí chính xác trong mã nguồn, và chương trình thoát với mã 101.

Panic dành cho tình huống **bất biến của chương trình bị vi phạm** — nói cách khác, khi có *bug*. Nó không dành cho những lỗi có thể dự đoán được như người dùng nhập sai hay mạng mất kết nối.

Làm sao phân biệt? Hãy tự hỏi: *"nếu điều này xảy ra, ai phải sửa?"* Nếu câu trả lời là "người dùng phải nhập lại" hoặc "hệ thống phải thử lại", đó là lỗi phục hồi được — dùng `Result`. Nếu câu trả lời là "lập trình viên phải sửa code", đó là bug — `panic!` là hợp lý.

{{fig:ch07-chon}}

Một vài quy tắc thực dụng:

- **Thư viện** gần như luôn trả `Result`. Chỉ panic khi người gọi vi phạm một hợp đồng đã ghi rõ trong tài liệu, như hàm `chia_deu` nhận `so_nguoi = 0` trong ví dụ.
- **Ứng dụng** có thể dùng `expect("lý do")` ở những chỗ mà thất bại có nghĩa là triển khai sai — ví dụ, thiếu biến môi trường bắt buộc lúc khởi động. Dừng ngay với thông báo rõ ràng tốt hơn là chạy tiếp với cấu hình sai.
- **Test và ví dụ** có thể dùng `unwrap()` thoải mái.
- **`v.get(i)` hay `v[i]`?** `get` trả về `Option`, còn `[]` panic khi vượt biên. Nếu chỉ số đến từ dữ liệu không tin cậy (gói tin mạng, input người dùng), dùng `get`. Nếu chỉ số đã được kiểm tra hoặc do chính logic của bạn tạo ra, `[]` gọn hơn và panic là đúng nếu có bug.

Trong `Cargo.toml`, bạn có thể thêm `[profile.release] panic = "abort"` để bỏ cơ chế unwinding: khi panic, cả tiến trình dừng ngay lập tức. Binary nhỏ hơn và đơn giản hơn. Cấu hình này phổ biến với firmware và WebAssembly (chương 22).

### 3. Kiểu never `!` (Rust 1.100)

{{bin:chapter-07/never_type}}

{{out:chapter-07/never_type}}

Có những biểu thức **không bao giờ trả về giá trị**: `panic!()`, một `loop {}` không có `break`, `std::process::exit()`, và cả `return`, `break`, `continue`. Rust gán cho chúng một kiểu đặc biệt: kiểu never, viết là `!`.

Vì không tồn tại giá trị nào có kiểu `!`, một biểu thức kiểu `!` có thể được coi là thuộc *bất kỳ kiểu nào* — giống như một lời hứa không bao giờ phải thực hiện. Đó là lý do trong ví dụ, nhánh `Err(_) => tu_choi("...")` hợp lệ bên trong một `match` mà các nhánh khác trả về `u32`: hàm `tu_choi` có kiểu trả về `!`, nên nó "khớp" với `u32`.

Kiểu `!` đã tồn tại trong Rust từ trước 1.0, nhưng chỉ được dùng ở vị trí kiểu trả về của hàm. Việc cho phép dùng nó như một kiểu thông thường ở *mọi* chỗ — tính năng có tên `never_type` — đã nằm trên nightly gần mười năm, vì những vấn đề tương thích tinh tế. **Rust 1.100** cuối cùng đã ổn định nó, và điều này mở ra vài khả năng mới:

- **`Result<T, !>` nghĩa là "thao tác này không thể lỗi".** Hàm `tach_tu` trong ví dụ trả về `Result<Vec<&str>, !>`. Nhờ vậy, `let Ok(tu) = tach_tu(...);` không cần nhánh `else` — trình biên dịch biết `Err(!)` không thể tồn tại, nên pattern `Ok(tu)` luôn khớp. Điều này hữu ích khi bạn cài đặt một trait yêu cầu trả về `Result` (ví dụ `TryFrom`), nhưng cài đặt cụ thể của bạn không bao giờ thất bại.
- **`std::convert::Infallible` giờ là bí danh của `!`.** Trước 1.100, thư viện chuẩn định nghĩa `Infallible` như một enum rỗng để làm việc thay cho `!`. Giờ nó chỉ là một tên khác của `!`, và code cũ dùng `Infallible` tiếp tục chạy bình thường.
- **Lưu ý tương thích.** Với code ở edition 2015, 2018 và 2021, một cơ chế suy luận kiểu nội bộ gọi là "never type fallback" đổi từ `()` sang `!`. Một số đoạn code hiếm gặp dựa vào hành vi cũ có thể cần chỉnh sửa nhỏ. Nhóm phát triển Rust đã cảnh báo trước nhiều phiên bản qua lint, nên phần lớn dự án không bị ảnh hưởng.

### 4. Thư viện lỗi phổ biến

Viết tay `Display` và `Error` cho mỗi kiểu lỗi như trong ví dụ là cách tốt để hiểu cơ chế, nhưng trong thực tế, cộng đồng Rust dùng hai crate gần như là tiêu chuẩn:

- **`thiserror`** — cho **thư viện**. Bạn khai báo enum lỗi, đánh dấu thông điệp cho từng biến thể bằng thuộc tính, và `#[derive(Error)]` sinh ra mọi thứ:

  ```rust
  #[derive(Debug, thiserror::Error)]
  enum LoiCauHinh {
      #[error("thieu khoa '{0}'")]
      ThieuKhoa(&'static str),
      #[error("'{khoa}' khong phai so")]
      SaiSo { khoa: &'static str, #[source] nguon: ParseIntError },
  }
  ```

- **`anyhow`** — cho **ứng dụng**. `anyhow::Result<T>` chứa một lỗi bất kỳ, và `.context("đọc file cấu hình")` gắn thêm ngữ cảnh ở mỗi tầng. Khi in ra, bạn thấy cả chuỗi nguyên nhân: "không khởi động được dịch vụ → đọc file cấu hình → không tìm thấy file /etc/app.toml".

Quy tắc chung: **thư viện dùng enum lỗi cụ thể** (vì người gọi cần phân biệt từng loại lỗi để xử lý), **ứng dụng dùng `anyhow`** (vì ở tầng cao nhất, người cuối chỉ cần đọc hiểu lỗi). Thư viện thẻ của nhóm Minh dùng `thiserror`; dịch vụ gọi nó dùng `anyhow`.

## Góc chuyên sâu: chi phí của `Result`

`Result<u32, LoiCauHinh>` chỉ là một enum bình thường. Nó được trả về qua thanh ghi hoặc stack như mọi giá trị khác. Không có bảng exception, không có cơ chế tháo stack cho đường lỗi. Đường thành công và đường lỗi tốn chi phí gần như ngang nhau, và hoàn toàn dự đoán được.

So sánh với exception trong C++ hay Java: chúng được thiết kế "miễn phí khi không ném", nhưng *rất đắt* khi ném — phải tìm kiếm trong bảng, tháo từng khung stack. Exception cũng làm luồng điều khiển trở nên vô hình: bất kỳ lời gọi hàm nào cũng có thể nhảy ra khỏi hàm hiện tại. Đó là lý do nhiều codebase C++ lớn — Google, nhiều game engine, phần lớn firmware — cấm hoàn toàn exception. Rust không gặp vấn đề này.

Có một điểm cần lưu ý: vì `Result<T, E>` phải đủ lớn để chứa cả `T` lẫn `E`, một kiểu lỗi lớn sẽ làm mọi lời gọi hàm đều phải sao chép nhiều byte hơn, kể cả khi thành công. Hãy giữ kiểu lỗi nhỏ gọn; nếu cần mang nhiều thông tin, đóng hộp nó (`Box<LoiChiTiet>`). Clippy có lint `result_large_err` để nhắc bạn.

## Lỗi thường gặp

- **`unwrap()` khắp nơi trong code production.** Dùng `?` để đẩy lỗi lên, và chỉ dùng `expect("lý do cụ thể")` ở những ranh giới có lý do rõ ràng. Đây là dấu hiệu phổ biến thứ hai của code Rust do AI viết, sau `.clone()`.
- **Dùng `?` trong hàm trả về `()`.** Lỗi `E0277`. Đổi kiểu trả về thành `Result<(), ...>`.
- **Nuốt lỗi bằng `let _ = ghi_log();`.** Mất dấu vết hoàn toàn. Nếu thật sự không thể xử lý, ít nhất hãy ghi log lỗi.
- **Mất ngữ cảnh.** Trả nguyên `io::Error` "No such file or directory" mà không nói file nào. Dùng `map_err` hoặc `.context(...)`.
- **Dùng `panic!` cho lỗi người dùng.** Một dịch vụ web panic vì người dùng gửi JSON sai là một lỗ hổng từ chối dịch vụ.

## Bài tập

1. Viết lại `LoiCauHinh` bằng crate `thiserror`. So sánh số dòng với bản viết tay.
2. Viết hàm đọc file `cau_hinh.txt`, trả về `anyhow::Result<CauHinh>`, với `.context(...)` ở mỗi bước. Cố tình làm hỏng file theo ba cách khác nhau và xem chuỗi lỗi được in ra.
3. Viết `fn chuan_hoa(s: &str) -> Result<String, !>` và gọi nó mà không có nhánh `Err`.
4. Thêm `panic = "abort"` vào profile release, chạy lại `panic_demo`. So sánh output và mã thoát.
5. Lấy một hàm Go (hoặc C) có nhiều chỗ kiểm tra lỗi từ dự án của bạn, viết lại bằng Rust với `?` và kiểu lỗi riêng. Bạn có phát hiện chỗ nào bản gốc quên kiểm tra không?

## Lời giải tham khảo

Lời giải dưới đây tự viết một bản thu nhỏ của `anyhow::Context` chỉ bằng thư viện chuẩn. Đọc nó, bạn sẽ thấy crate nổi tiếng ấy không có phép màu nào: một trait mở rộng cho `Result`, và một struct giữ lỗi gốc trong `source()`.

{{bin:chapter-07/loi_giai_ch07}}

{{out:chapter-07/loi_giai_ch07}}

- **Bài 1.** Với `thiserror`, phần `impl Display` và `impl Error` biến mất, còn lại enum và mỗi biến thể một dòng `#[error("...")]`. Mã sinh ra tương đương bản viết tay.
- **Bài 3.** `let Ok(s) = chuan_hoa(...);` không cần `else`, vì trình biên dịch biết nhánh `Err` không thể xảy ra.
- **Bài 4.** Với `panic = "abort"`, thông báo lỗi vẫn được in, nhưng không có destructor nào chạy. Mã thoát không còn là 101 mà là mã của hệ điều hành cho tiến trình bị hủy (trên Linux là 134, ứng với SIGABRT).

## Tóm tắt

- `Result` dành cho lỗi phục hồi được, `panic!` dành cho bug. Lỗi nằm ngay trong kiểu trả về, và `#[must_use]` đảm bảo bạn không thể vô tình bỏ qua.
- Toán tử `?` đẩy lỗi lên và tự chuyển đổi kiểu lỗi qua `From`. `map_err` và `context` giữ lại ngữ cảnh.
- Thư viện dùng enum lỗi cụ thể (`thiserror`); ứng dụng dùng `anyhow`.
- Kiểu never `!`, ổn định ở Rust 1.100, diễn đạt "không bao giờ trả về" và "không thể lỗi"; `Infallible` giờ là bí danh của nó.
- `Result` không có chi phí ẩn: đường lỗi và đường thành công tốn ngang nhau.

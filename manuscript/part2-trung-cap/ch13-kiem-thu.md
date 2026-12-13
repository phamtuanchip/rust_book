---
chapter: 13
title: "Kiểm thử, tài liệu và chất lượng code"
part: 2
code: code/chapter-13
summary: "Trình biên dịch không biết thuế là 8% hay 10%. Test, property test và mutation testing lo phần còn lại, nhất là khi AI viết code."
---

# Chương 13. Kiểm thử, tài liệu và chất lượng code

## Mục tiêu

Hệ kiểu và borrow checker của Rust loại bỏ cả một lớp lỗi lớn. Nhưng chúng không biết thuế VAT là 8% hay 10%, không biết phí giao dịch phải làm tròn lên hay xuống, không biết bạn viết nhầm `<` thành `<=`. Những lỗi logic đó vẫn cần test — và trong thời đại AI viết code, test còn quan trọng hơn bao giờ hết. Đọc xong chương này, bạn sẽ:

- viết unit test, integration test và doc test; kiểm tra panic bằng `#[should_panic]`;
- dùng `assert_matches!`, macro mới ổn định ở **Rust 1.96**;
- hiểu *property-based testing* — kiểm tra tính chất thay vì ví dụ;
- biết bộ công cụ chất lượng đi xa hơn test thông thường: clippy, miri, fuzzing, benchmark, đo độ phủ, mutation testing.

## Câu chuyện: ba cửa kiểm duyệt

Phần mở đầu đã kể rằng khi Vy đề xuất dùng AI agent để dịch thư viện thẻ từ C sang Rust, chị Lan đặt ra điều kiện "ba cửa": trình biên dịch Rust, bộ test chạy trên dữ liệu thật, và mắt người. Chương này nói về cửa thứ hai.

{{fig:ch13-ba-cua}}

Bản C không có test. Vì vậy, việc đầu tiên nhóm làm — trước cả khi viết dòng Rust nào — là tạo ra một bộ "dữ liệu vàng": lấy một triệu gói tin giao dịch thật từ log, ẩn danh hóa số thẻ, cho chạy qua bản C và ghi lại kết quả. Bộ dữ liệu này trở thành đáp án. Bản Rust, dù do người hay AI viết, phải cho ra cùng kết quả với từng gói tin.

Rồi chị Lan thêm một lớp nữa. Có một hàm chia số tiền quyết toán cho nhiều bên — ngân hàng phát hành, ngân hàng thanh toán, công ty, đối tác — theo tỷ lệ. Bản C có một lỗi kinh điển: chia số tiền 100 đồng cho ba bên thì ra 33 + 33 + 33 = 99 đồng, một đồng biến mất. Lỗi nhỏ, nhưng nhân với hàng triệu giao dịch mỗi tháng thì kế toán không thể đối soát được.

— Mình không thể viết test cho từng con số, — chị nói. — Mình phải test *tính chất*: chia bao nhiêu cho bao nhiêu bên đi nữa, tổng các phần phải bằng đúng số tiền ban đầu. Không thừa, không thiếu một đồng.

Đó là ý tưởng của *property-based testing*, và nó là một trong những công cụ mạnh nhất bạn có thể dùng — đặc biệt để kiểm tra code mà bạn không tự viết.

Tin tốt là Rust làm cho việc viết test rẻ đến mức không còn lý do để bỏ qua: không cần cài framework, không cần cấu hình, `cargo test` là chạy.

## Kiến thức

### 1. Ba loại test

Đây là thư viện của chương, gồm hàm tính trung vị, hàm chia phần (phiên bản *không* làm mất đồng nào), và hàm kiểm tra mật khẩu, cùng các test của chúng:

{{code:chapter-13/src/lib.rs}}

**Unit test** nằm ngay trong cùng file với code, trong một module `tests` được đánh dấu `#[cfg(test)]`. Thuộc tính này có nghĩa là module chỉ được biên dịch khi chạy test — nó không bao giờ vào binary release. Vì `tests` là module con, nó truy cập được cả những hàm riêng tư của module cha thông qua `use super::*`. Đặt test ngay cạnh code cũng có nghĩa là khi đọc một hàm, bạn thấy ngay những ví dụ về cách nó được dùng và những trường hợp biên đã được nghĩ tới.

**Doc test** là khối code nằm trong comment tài liệu `///`. Khi chạy `cargo test`, Rust trích chúng ra, biên dịch và chạy như những test thật. Hệ quả là tài liệu của bạn **không thể lỗi thời mà không ai biết**: nếu bạn đổi chữ ký hàm mà quên cập nhật ví dụ trong tài liệu, test sẽ thất bại. Mọi ví dụ bạn thấy trên docs.rs cho các crate phổ biến đều đã được kiểm tra theo cách này.

**Integration test** là các file trong thư mục `tests/` ở gốc package. Mỗi file được biên dịch thành một crate riêng, và chỉ thấy được API `pub` của thư viện — đúng như một người dùng bên ngoài. Integration test kiểm tra thư viện từ góc nhìn của người dùng nó.

{{code:chapter-13/tests/tich_hop.rs}}

{{fig:ch13-ba-loai}}

Một vài lệnh hữu ích:

```bash
cargo test -p chapter-13              # chạy tất cả test của package
cargo test -p chapter-13 chia_phan    # chỉ chạy test có tên chứa "chia_phan"
cargo test -- --nocapture             # hiện output println! trong test
cargo test --doc                      # chỉ chạy doc test
```

Kết quả thật trên CI của sách: 5 unit test, 1 integration test và 1 doc test đều đạt.

### 2. Các macro kiểm tra

- **`assert!(dieu_kien, "thông báo {}", x)`** — kiểm tra một điều kiện, với thông báo tùy chỉnh khi sai.
- **`assert_eq!(a, b)`** và **`assert_ne!(a, b)`** — kiểm tra bằng hoặc khác, và khi sai, in ra giá trị của cả hai vế. Đây là macro bạn sẽ dùng nhiều nhất.
- **`#[should_panic(expected = "n phai > 0")]`** — đặt trên hàm test, nghĩa là test đạt khi và chỉ khi hàm panic với thông báo chứa chuỗi đó. Dùng để kiểm tra rằng hàm từ chối đúng những đầu vào vi phạm hợp đồng.
- **`assert_matches!(bieu_thuc, PATTERN if guard)`** — ổn định từ **Rust 1.96**. Kiểm tra một giá trị có khớp pattern hay không, và in ra giá trị thật khi không khớp. Rất tiện khi kiểm tra enum: `assert_matches!(ket_qua, Err(Loi::SaiChecksum { .. }))` rõ ràng hơn nhiều so với một `match` lồng `panic!`. Macro này không nằm trong prelude; bạn cần `use std::assert_matches;`.
- **Test trả về `Result<(), E>`** — cho phép dùng `?` bên trong test. Nếu có lỗi, test thất bại và in lỗi ra.

### 3. Thuộc tính và cách test chạy

- **`#[ignore]`** đánh dấu những test chậm (ví dụ chạy trên một triệu gói tin vàng). Chúng bị bỏ qua mặc định, và chỉ chạy khi bạn gọi `cargo test -- --ignored`. CI của nhóm Minh chạy test nhanh trên mỗi commit, và chạy cả test chậm mỗi đêm.
- Test chạy **song song** theo mặc định, mỗi test trên một luồng. Điều này giúp bộ test lớn chạy nhanh, nhưng cũng có nghĩa là những test dùng chung tài nguyên bên ngoài — cùng một file, cùng một cổng mạng, cùng một bảng cơ sở dữ liệu — có thể giẫm chân nhau. Hãy để mỗi test dùng tài nguyên riêng (ví dụ crate `tempfile` tạo thư mục tạm riêng), hoặc chạy tuần tự với `-- --test-threads=1`.

**Đặt tên test như một câu khẳng định.** Khi test thất bại lúc nửa đêm, thứ đầu tiên bạn thấy là tên của nó. So sánh hai dòng log:

```text
test tests::test_chia_3 ... FAILED
test tests::chia_phan_bao_toan_tong ... FAILED
```

Dòng thứ hai nói cho bạn biết *điều gì* vừa hỏng mà chưa cần mở code. Cách đặt tên hữu ích: `<hàm>_<điều phải đúng>`, hoặc `<hàm>_<tình huống>_<kết quả>`.

:::meo Mỗi lỗi ngoài production là một test
Quy trình của nhóm Minh khi có sự cố: viết test tái hiện lỗi *trước*, thấy nó đỏ, rồi mới sửa, rồi thấy nó xanh. Test đỏ chứng minh bạn đã hiểu đúng nguyên nhân. Và lỗi đó không bao giờ quay lại mà không ai biết.
:::

### 4. Chương trình dùng thư viện đã được test

{{bin:chapter-13/test_demo}}

{{out:chapter-13/test_demo}}

Hãy nhìn dòng thứ hai: 100 chia cho 7 phần cho ra hai phần 15 và năm phần 14. Tổng bằng đúng 100. Phần dư 2 đồng được chia cho hai phần đầu tiên, mỗi phần thêm một đồng. Đây là thuật toán mà bản C cũ lẽ ra phải dùng.

### 5. Bộ công cụ chất lượng

Test thông thường chỉ là điểm khởi đầu. Hệ sinh thái Rust có một bộ công cụ phong phú để đi xa hơn:

| Công cụ | Việc | Ghi chú |
|---|---|---|
| `cargo clippy -- -D warnings` | Lint | CI của sách bật cho mọi ví dụ |
| `cargo fmt --check` | Kiểm tra định dạng | |
| `cargo +nightly miri test` | Thông dịch, phát hiện UB trong `unsafe` | Bắt buộc với crate có `unsafe` (chương 19) |
| `cargo fuzz` (libFuzzer) | Fuzzing dẫn hướng theo độ phủ | Chương 25 có ví dụ fuzz thủ công |
| `proptest`, `quickcheck` | Property-based testing | Kiểm tra tính chất với đầu vào ngẫu nhiên |
| `criterion`, `divan` | Benchmark có thống kê | Thay cho đo thời gian thủ công |
| `cargo llvm-cov` | Đo độ phủ code | |
| `cargo audit`, `cargo deny` | Lỗ hổng và giấy phép trong thư viện phụ thuộc | |
| `cargo-mutants` | Mutation testing | Kiểm tra bộ test có thật sự bắt được lỗi không |

Hai công cụ cuối đáng được nhắc thêm trong bối cảnh code do AI viết.

**Mutation testing** với `cargo-mutants` tự động "phá" code của bạn theo nhiều cách nhỏ — đổi `<` thành `<=`, đổi `+` thành `-`, thay thân hàm bằng `Default::default()` — rồi chạy bộ test. Nếu một thay đổi như vậy mà test vẫn đạt, nghĩa là bộ test của bạn không thật sự kiểm tra đoạn code đó. Khi AI sinh cả code lẫn test, mutation testing là cách để biết test có thật sự có giá trị, hay chỉ là những dòng `assert!(true)` trá hình.

**Fuzzing** với `cargo fuzz` sinh ra hàng triệu đầu vào ngẫu nhiên, theo dõi xem đầu vào nào làm chương trình đi vào nhánh code mới, và tập trung biến đổi những đầu vào đó. Nó cực kỳ hiệu quả trong việc tìm ra những trường hợp biên mà con người không nghĩ tới. Với một parser xử lý dữ liệu từ bên ngoài — như thư viện thẻ — fuzzing là bắt buộc. Trong Rust, fuzzing thường tìm ra panic (ví dụ chỉ số vượt biên) thay vì lỗi bộ nhớ, vì code an toàn không thể gây lỗi bộ nhớ — nhưng một panic trong dịch vụ thanh toán vẫn là một sự cố.

## Góc chuyên sâu: property test thay cho ví dụ

Hãy nhìn lại test `chia_phan_bao_toan_tong` trong thư viện. Nó không kiểm tra một ví dụ cụ thể như "100 chia 3 bằng [34, 33, 33]". Nó kiểm tra một **tính chất**: với mọi `tong` từ 0 đến 49 và mọi `n` từ 1 đến 6, tổng các phần bằng `tong`, và hai phần bất kỳ chênh nhau không quá 1.

Test theo ví dụ trả lời câu hỏi "hàm có đúng với những trường hợp tôi nghĩ ra không?". Test theo tính chất trả lời câu hỏi "hàm có đúng với *mọi* trường hợp không?" — hoặc ít nhất là với một không gian đầu vào rất lớn.

Các thư viện như `proptest` đẩy ý tưởng này xa hơn: chúng sinh đầu vào *ngẫu nhiên* theo chiến lược bạn chỉ định, chạy hàng nghìn lần, và khi tìm thấy một đầu vào làm test thất bại, chúng tự động *thu nhỏ* (*shrink*) nó về phản ví dụ đơn giản nhất. Thay vì nhận về "test thất bại với `tong = 8 472 951, n = 37`", bạn nhận về "test thất bại với `tong = 1, n = 2`" — dễ hiểu và dễ sửa hơn nhiều.

{{fig:ch13-thu-nho}}

Một số tính chất phổ biến đáng kiểm tra:

- **Bảo toàn:** tổng các phần bằng tổng ban đầu (chia tiền), số phần tử không đổi (sắp xếp).
- **Khứ hồi:** mã hóa rồi giải mã cho lại giá trị ban đầu (serialize/deserialize, nén/giải nén).
- **Bất biến:** sau mỗi thao tác, cấu trúc dữ liệu vẫn hợp lệ (cây vẫn cân bằng, heap vẫn đúng thứ tự).
- **Đối chiếu:** phiên bản mới cho cùng kết quả với phiên bản cũ hoặc một phiên bản đơn giản hơn. Đây chính là cách nhóm Minh so sánh bản Rust với bản C.

Rust đặc biệt hợp với property test, vì code Rust thường có nhiều *hàm thuần* — hàm chỉ phụ thuộc vào tham số và không có tác dụng phụ — nhờ quy tắc ownership khuyến khích truyền dữ liệu tường minh thay vì dùng trạng thái toàn cục.

## Lỗi thường gặp

- **Test phụ thuộc thứ tự duyệt `HashMap`.** Lúc đạt lúc trượt. Sắp xếp kết quả trước khi so sánh, hoặc dùng `BTreeMap`.
- **Test chạy song song cùng ghi một file tạm.** Kết quả ngẫu nhiên. Dùng `tempfile` hoặc đặt tên file riêng cho mỗi test.
- **Doc test thiếu `use ten_crate::...`.** Doc test được biên dịch như một crate bên ngoài, nên phải import như người dùng thật.
- **So sánh `f64` bằng `assert_eq!` sau nhiều phép tính.** Sai số làm tròn khiến test thất bại. So sánh với dung sai: `assert!((a - b).abs() < 1e-9)`.
- **Để AI viết cả code lẫn test rồi tin vào kết quả.** Nếu cả hai cùng hiểu sai yêu cầu, test sẽ đạt và code vẫn sai. Ít nhất hãy tự viết những test cho tính chất quan trọng nhất, hoặc dùng dữ liệu vàng từ hệ thống cũ.

## Bài tập

1. Thêm doc test cho hàm `mat_khau_manh`, có cả trường hợp mật khẩu yếu.
2. Dùng `proptest` viết property test cho `trung_vi`: kết quả luôn nằm giữa giá trị nhỏ nhất và lớn nhất của dữ liệu.
3. Dùng `criterion` viết benchmark so sánh `trung_vi` cài bằng `sort_by` với phiên bản dùng `select_nth_unstable_by`.
4. Cố ý làm sai `chia_phan` — bỏ phần chia phần dư — và xem test nào bắt được lỗi.
5. Cài `cargo-mutants` và chạy trên chapter-13. Có mutant nào sống sót không? Nếu có, viết thêm test để giết nó.

## Lời giải tham khảo

Để thấy property testing không phải phép màu, lời giải bài 4 viết tay một bản thu nhỏ: bộ sinh số giả ngẫu nhiên, vòng thử, và bước thu nhỏ phản ví dụ. Nó bắt đúng lỗi "một đồng biến mất" của bản C.

{{bin:chapter-13/loi_giai_ch13}}

{{out:chapter-13/loi_giai_ch13}}

Từ một cặp số bảy chữ số, bộ thu nhỏ tự tìm về trường hợp đơn giản nhất: chia 1 đồng cho 2 người. Nhìn phản ví dụ này, ai cũng hiểu ngay lỗi ở đâu.

**Bài 1.** Doc test cho `mat_khau_manh`:

```rust
/// assert!(mat_khau_manh("Rust2026!"));
/// assert!(!mat_khau_manh("rust2026")); // thiếu chữ hoa
/// assert!(!mat_khau_manh("Rust26"));   // quá ngắn
```

**Bài 2.** Hãy để ý trường hợp `NaN`. Nếu chiến lược sinh số thực có cả `NaN`, tính chất "nằm giữa nhỏ nhất và lớn nhất" sẽ sai theo cách thú vị. Dùng `-1e9..1e9` để loại nó ra, và quyết định riêng xem `trung_vi` nên làm gì với `NaN`.

**Bài 3.** `select_nth_unstable_by` là O(n) còn sắp xếp là O(n log n). Với vài chục phần tử, bạn gần như không thấy khác biệt; benchmark ở nhiều kích thước khác nhau mới cho câu trả lời có ích.

## Tóm tắt

- `cargo test` chạy unit test, integration test và doc test mà không cần framework hay cấu hình nào.
- Unit test nằm cạnh code và thấy được hàm riêng tư; integration test kiểm tra API công khai từ góc nhìn người dùng; doc test giữ tài liệu luôn đúng.
- `assert_matches!` (1.96) giúp kiểm tra enum gọn gàng.
- Property test kiểm tra tính chất thay vì ví dụ, và đặc biệt hiệu quả với hàm thuần.
- Kết hợp clippy, miri, fuzzing, mutation testing và benchmark để đi xa hơn những gì hệ kiểu đảm bảo — đặc biệt khi kiểm duyệt code do AI viết.

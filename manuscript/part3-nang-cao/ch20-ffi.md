---
chapter: 20
title: "FFI: Rust nói chuyện với C (và mọi ngôn ngữ khác)"
part: 3
code: code/chapter-20
summary: "Thay động cơ khi máy bay đang bay: một thư viện Rust đứng sau đúng giao diện C cũ, và bảy dịch vụ không hay biết."
---

# Chương 20. FFI: Rust nói chuyện với C (và mọi ngôn ngữ khác)

## Mục tiêu

Không tổ chức nào viết lại toàn bộ hệ thống sang Rust trong một đêm. Con đường thực tế luôn là *chuyển dần*: thay từng thành phần một, trong khi phần còn lại — viết bằng C, C++, Go, Java, Python — vẫn tiếp tục chạy. Điều đó chỉ khả thi nếu Rust nói chuyện được với các ngôn ngữ khác. Chương này dạy bạn cách. Đọc xong, bạn sẽ:

- gọi hàm C từ Rust, và truyền callback Rust cho C;
- xuất hàm Rust theo C ABI để C, C++, Python, Node.js hay Go gọi được;
- làm việc với chuỗi C (`CString`, `CStr`, literal `c"..."`), hàm `safe` trong khối extern, và hàm C-variadic viết bằng Rust — tính năng mới của **Rust 1.99**;
- biết bộ công cụ cầu nối: `bindgen`, `cbindgen`, `cxx`, PyO3, napi-rs, UniFFI.

## Câu chuyện: thay động cơ khi máy bay đang bay

Thư viện thẻ bằng C được gọi bởi bảy dịch vụ khác nhau: ba dịch vụ Go qua cgo, hai dịch vụ Java qua JNI, một công cụ Python qua ctypes, và chính dịch vụ C cũ. Nếu việc chuyển sang Rust đòi hỏi sửa cả bảy dịch vụ, dự án sẽ không bao giờ được duyệt.

Kế hoạch của chị Lan là: thư viện Rust mới sẽ **xuất ra đúng giao diện C** của thư viện cũ — cùng tên hàm, cùng chữ ký, cùng mã lỗi. Với bảy dịch vụ kia, không có gì thay đổi; họ chỉ liên kết với một file `.so` khác. Trong một tháng, cả hai thư viện chạy song song: mỗi gói tin được gửi tới cả hai, và kết quả được so sánh. Khi đủ tin tưởng, công tắc được bật, và bản C được gỡ bỏ.

Ở chiều ngược lại, dịch vụ trạng thái mới bằng Rust phải gọi thư viện C do nhà cung cấp module mã hóa phần cứng (HSM) cung cấp — một file `.so` đóng, chỉ có header `.h`, không có mã nguồn.

Cả hai chiều đều đi qua cùng một cánh cửa: **C ABI** — "ngôn ngữ chung" ở cấp nhị phân mà gần như mọi ngôn ngữ lập trình đều hiểu. Đây cũng chính là cánh cửa mà Firefox dùng để đưa bộ máy CSS Stylo viết bằng Rust vào giữa hàng triệu dòng C++, mà Android dùng để thêm Rust bên cạnh C và C++, và mà các công cụ như Ruff, Polars hay pydantic-core dùng để xuất hiện trong thế giới Python dưới dạng một lệnh `pip install` đơn giản.

{{fig:ch20-kien-truc}}

## Kiến thức

### 1. Ví dụ

{{bin:chapter-20/ffi_c}}

{{out:chapter-20/ffi_c}}

Ví dụ gọi bốn hàm từ thư viện C chuẩn — `strlen`, `atoi`, `abs`, `qsort` — truyền một callback viết bằng Rust cho `qsort`, định nghĩa một hàm variadic bằng Rust, và chuyển đổi chuỗi giữa hai thế giới.

### 2. Gọi C từ Rust

Để gọi một hàm C, bạn khai báo chữ ký của nó trong một khối `extern`:

```rust
unsafe extern "C" {
    fn strlen(s: *const c_char) -> usize;
    safe fn abs(x: c_int) -> c_int;
}
```

**Vì sao `unsafe extern`?** Edition 2024 bắt buộc từ khóa `unsafe` trước `extern`. Lý do: khi viết khối này, bạn đang *hứa* với trình biên dịch rằng chữ ký bạn khai báo khớp chính xác với hàm thật. Trình biên dịch không thể kiểm tra điều đó — nó chưa bao giờ thấy mã nguồn C. Nếu bạn khai báo sai, ví dụ hàm C nhận `long` mà bạn khai báo `i32`, kết quả là hành vi không xác định âm thầm.

**Hàm `safe`.** Mặc định, mọi hàm trong khối extern đều là `unsafe` để gọi, vì chúng có thể có điều kiện tiên quyết mà Rust không biết. `strlen` chẳng hạn yêu cầu con trỏ phải trỏ tới một chuỗi kết thúc bằng `\0` — truyền con trỏ sai là đọc lung tung trong bộ nhớ. Nhưng `abs` nhận một số nguyên và trả về một số nguyên; không có cách nào gọi nó sai. Từ Rust 1.82, bạn có thể đánh dấu những hàm như vậy là `safe fn`, và gọi chúng như hàm Rust bình thường, không cần khối `unsafe`. Output cho thấy dòng `abs(-7) = 7` được gọi trực tiếp.

**Kiểu dữ liệu C.** Đừng đoán `int` là `i32`. Dùng các kiểu trong `std::ffi` — `c_int`, `c_long`, `c_char`, `c_void` — chúng tự khớp với kích thước của nền tảng đích. Struct truyền qua FFI phải có `#[repr(C)]` để Rust bố trí các trường theo đúng quy tắc của C; bố cục mặc định của Rust có thể sắp xếp lại các trường để tiết kiệm bộ nhớ.

**Liên kết.** Các hàm C chuẩn như `strlen` hay `qsort` đã có sẵn trong thư viện C của hệ thống. Với thư viện khác — như thư viện HSM của nhà cung cấp — dùng thuộc tính `#[link(name = "hsm")]`, hoặc một script `build.rs` để chỉ cho Cargo nơi tìm file `.so`. Nếu bạn có mã nguồn C và muốn biên dịch nó cùng dự án Rust, crate `cc` trong `build.rs` làm việc đó chỉ với vài dòng.

### 3. Callback và quy tắc về panic

`qsort` của C nhận một con trỏ hàm để so sánh hai phần tử. Trong ví dụ, ta truyền `so_sanh_giam` — một hàm Rust được khai báo `unsafe extern "C" fn` để có cùng quy ước gọi với C. Code C sẽ gọi ngược vào Rust mỗi khi cần so sánh. Mảng được sắp xếp giảm dần như mong đợi.

Có một quy tắc quan trọng: **panic không được vượt qua biên FFI**. Nếu hàm Rust được C gọi mà panic, và quá trình "tháo stack" cố đi xuyên qua các khung stack của C — vốn không biết gì về cơ chế đó — kết quả là thảm họa. Từ Rust 1.81, với ABI `"C"`, một panic chạm tới biên FFI sẽ làm chương trình **abort** ngay lập tức — an toàn hơn UB, nhưng vẫn là dừng cả tiến trình.

Nếu API callback có cách báo lỗi và bản build dùng unwinding, có thể bọc phần thân bằng `std::panic::catch_unwind`. Nó không bắt được panic khi build dùng `panic = "abort"`. Với callback so sánh của `qsort`, giá trị trả về mô tả thứ tự, không phải mã lỗi; hãy thiết kế comparator không panic thay vì trả mã lỗi tùy ý. Nếu cả hai phía đều hỗ trợ unwinding (ví dụ C++ với exception), có ABI `"C-unwind"` cho phép panic đi qua một cách có kiểm soát.

### 4. Chuỗi: hai thế giới khác nhau

| Rust | C | Chuyển đổi |
|---|---|---|
| `String` / `&str` (UTF-8, có độ dài, có thể chứa `\0`) | `char*` kết thúc bằng `\0` | `CString::new(s)?` (lỗi nếu `s` chứa `\0`) → `.as_ptr()` |
| `&CStr` | `const char*` mượn | `CStr::from_ptr(p)` (unsafe) → `.to_str()?` |
| `c"..."` (literal, từ 1.77) | hằng chuỗi | kiểu `&'static CStr` |

Chuỗi của Rust và C khác nhau ở hai điểm căn bản. Chuỗi Rust lưu độ dài riêng và có thể chứa byte `\0` ở giữa; chuỗi C không lưu độ dài mà dùng `\0` để đánh dấu kết thúc. Chuỗi Rust luôn là UTF-8 hợp lệ; chuỗi C chỉ là một dãy byte.

{{fig:ch20-chuoi}}

`CString` là chuỗi do Rust sở hữu, có `\0` ở cuối, sẵn sàng để truyền cho C. `CString::new` trả về lỗi nếu chuỗi Rust chứa `\0` ở giữa — vì C sẽ hiểu nhầm đó là điểm kết thúc. `CStr` là chuỗi C *mượn*, thường nhận từ một hàm C trả về; `.to_str()` kiểm tra nó có phải UTF-8 hợp lệ không trước khi cho bạn một `&str`.

**Bẫy kinh điển:** lưu con trỏ bằng `let p = CString::new(s)?.as_ptr();` rồi gọi C ở câu lệnh sau. `CString` tạm đã bị hủy ở dấu chấm phẩy, dù `p` vẫn còn. Nếu truyền giá trị tạm trực tiếp vào một lời gọi, nó sống đến hết câu lệnh, nhưng cách đó chỉ dùng được nếu phía C không giữ con trỏ sau khi hàm trả về. Cách dễ kiểm tra hơn là giữ `let c = CString::new(s)?;`, truyền `c.as_ptr()`, và bảo đảm `c` còn sống trong toàn bộ thời gian phía C sử dụng con trỏ.

### 5. Xuất hàm Rust cho C gọi

Chiều ngược lại — để C, Go, Java hay Python gọi Rust — là chìa khóa cho kế hoạch của chị Lan:

```rust
#[unsafe(no_mangle)]
pub extern "C" fn tinh_tong(a: i32, b: i32) -> i32 { a + b }
```

- `extern "C"` yêu cầu hàm dùng quy ước gọi của C.
- `#[unsafe(no_mangle)]` giữ nguyên tên ký hiệu `tinh_tong` trong file nhị phân. Mặc định, Rust "trộn" (*mangle*) tên hàm thành một chuỗi dài chứa cả đường dẫn module và mã băm, để tránh trùng tên. Edition 2024 yêu cầu viết `unsafe(...)` quanh thuộc tính này, vì hai hàm cùng tên không trộn trong cùng một chương trình sẽ gây ra lỗi liên kết khó hiểu hoặc tệ hơn.

Trong `Cargo.toml`, khai báo `[lib] crate-type = ["cdylib"]` để tạo thư viện động (`.so`, `.dll`, `.dylib`), hoặc `"staticlib"` để tạo thư viện tĩnh (`.a`, `.lib`). Công cụ `cbindgen` đọc mã nguồn Rust và tự động sinh file header `.h` cho phía C. Chương 25 có ví dụ đầy đủ về cách thiết kế một API C cho một đối tượng Rust: con trỏ "mờ", hàm tạo, hàm hủy, và mã lỗi.

{{fig:ch20-tra-nha}}

**Danh sách kiểm tra trước khi công bố một hàm `extern "C"`.** Nhóm Minh dán danh sách này vào mẫu pull request:

1. Mọi con trỏ nhận vào đều được kiểm tra null.
2. Không panic nào lọt ra ngoài.
3. Lỗi trả về bằng mã số, và mã được ghi trong file header.
4. Mỗi hàm `..._tao` có đúng một hàm `..._huy`.
5. Tài liệu nói rõ hàm có gọi được từ nhiều luồng hay không.
6. Struct đi qua biên có `#[repr(C)]`, và có một test so kích thước với phía C.

**Hàm C-variadic viết bằng Rust — mới ở 1.99.** Nhiều thư viện C có API kiểu `printf`, nhận số lượng đối số thay đổi: `log_printf(const char* fmt, ...)`. Từ lâu Rust đã *gọi* được những hàm như vậy, nhưng không *định nghĩa* được chúng. Từ **Rust 1.99**, bạn có thể viết:

```rust
#[unsafe(no_mangle)]
pub unsafe extern "C" fn tong_bien_doi(n: usize, mut args: ...) -> i64 {
    let mut tong = 0;
    for _ in 0..n {
        tong += unsafe { args.next_arg::<i64>() };
    }
    tong
}
```

`args` có kiểu `VaList`; mỗi lần gọi `next_arg::<T>()` lấy ra một đối số. Hàm là `unsafe`, vì Rust không thể biết C đã truyền bao nhiêu đối số và kiểu gì — đọc quá số đối số là UB. Đây là mảnh ghép cuối cùng cho phép một thư viện Rust thay thế *hoàn toàn* một thư viện C mà không cần thay đổi bất kỳ chữ ký nào.

### 6. Công cụ theo ngôn ngữ

Viết khai báo FFI bằng tay dễ sai. Hệ sinh thái Rust có công cụ cho gần như mọi ngôn ngữ:

| Ngôn ngữ | Công cụ | Ví dụ dùng thật |
|---|---|---|
| C → Rust | `bindgen` (sinh khai báo từ header) | Bindings cho OpenSSL, SQLite |
| Rust → C | `cbindgen` (sinh header) | Thư viện Rust dùng trong ứng dụng C |
| C++ ↔ Rust | `cxx`, `autocxx` | Chromium dùng `cxx` |
| Python | PyO3 + maturin | Ruff, Polars, pydantic-core, tokenizers của Hugging Face |
| Node.js | napi-rs | SWC, Rspack, Biome |
| Swift/Kotlin | UniFFI | Các thành phần Rust trong Firefox cho di động |
| WebAssembly | wasm-bindgen | Chương 22 |

`bindgen` là công cụ nhóm Minh dùng cho thư viện HSM: nó đọc file header của nhà cung cấp và sinh ra khai báo Rust chính xác, kể cả những kiểu struct phức tạp. Không ai phải đoán `long` là bao nhiêu bit.

**PyO3** đáng được nhắc riêng. Nó cho phép viết module Python bằng Rust với rất ít code kết nối, và `maturin` đóng gói thành wheel cài bằng `pip`. Đây là con đường mà một thế hệ công cụ Python hiệu năng cao đã đi — chương 26 sẽ kể chuyện Ruff và uv. Nhóm phân tích dữ liệu của công ty dùng cách này để gọi chính thư viện thẻ Rust từ notebook Python.

## Góc chuyên sâu: ABI là gì, và vì sao Rust không có ABI ổn định

ABI (*Application Binary Interface*) là hợp đồng ở cấp mã máy giữa hai đoạn code biên dịch riêng: tham số được truyền qua thanh ghi nào, ai dọn dẹp stack sau lời gọi, struct được bố trí trong bộ nhớ ra sao, tên ký hiệu trông thế nào trong file nhị phân.

Rust **không có ABI ổn định** cho các kiểu của chính nó. Bố cục mặc định của struct (`repr(Rust)`) có thể thay đổi giữa các phiên bản trình biên dịch — ví dụ, để sắp xếp lại trường cho gọn hơn. Hệ quả là hai thư viện động viết bằng Rust, biên dịch bằng hai phiên bản `rustc` khác nhau, không thể truyền một `Vec` hay `String` cho nhau một cách an toàn.

Đây là lựa chọn có chủ đích: một ABI ổn định sẽ khóa chặt trình biên dịch, ngăn nó cải thiện bố cục và tối ưu trong tương lai. C++ đã trả giá cho việc này — nhiều cải tiến hiệu năng cho `std::string` hay `std::unordered_map` bị từ chối vì chúng "phá ABI". Hệ quả thực tế của lựa chọn của Rust:

- Ranh giới giữa các thành phần được biên dịch riêng luôn dùng `extern "C"` cùng `#[repr(C)]`.
- Hệ sinh thái Rust ưa liên kết tĩnh: toàn bộ chương trình được biên dịch cùng một lúc bằng cùng một trình biên dịch.

## Lỗi thường gặp

- **Khai báo chữ ký sai.** Dùng `i32` cho `long` trên nền tảng mà `long` là 64 bit — UB âm thầm. Dùng `bindgen` thay vì viết tay.
- **Truyền `&str` cho C.** Không có `\0` ở cuối; C sẽ đọc tràn. Dùng `CString`.
- **Giải phóng bộ nhớ ở sai phía.** Bộ nhớ do Rust cấp phát phải được Rust giải phóng, và ngược lại. Gọi `free()` của C trên một `Box` của Rust là UB, vì hai bên có thể dùng hai bộ cấp phát khác nhau. Hãy luôn cung cấp một hàm `..._free` từ phía Rust cho mỗi đối tượng trao cho C.
- **Để panic vượt biên FFI.** Dùng `catch_unwind`.
- **Giữ `CString` tạm.** Con trỏ treo.

## Bài tập

1. Dùng crate `cc` trong `build.rs` để biên dịch một file C chứa hàm `int nhan_doi(int x)`, và gọi nó từ Rust.
2. Biến `chapter-25` thành `cdylib`. Viết một chương trình C nhỏ gọi các hàm `bo_dem_tao`, `bo_dem_them` và `bo_dem_huy`.
3. Viết một module Python bằng PyO3 xuất hàm `dem_tu(s: str) -> dict`. So sánh tốc độ với một phiên bản Python thuần trên một file văn bản lớn.
4. Gọi `getenv` từ thư viện C chuẩn qua FFI và chuyển kết quả thành `Option<String>`.
5. Viết một hàm Rust `extern "C"` có thể panic, gọi nó từ C mà không bọc `catch_unwind`, và quan sát điều gì xảy ra. Rồi sửa lại.

## Lời giải tham khảo

{{bin:chapter-20/loi_giai_ch20}}

{{out:chapter-20/loi_giai_ch20}}

- **Bài 4.** Kiểm tra null *trước* khi tạo `CStr`, rồi sao chép ngay thành `String`. Con trỏ mà `getenv` trả về thuộc thư viện C, và có thể đổi ở lần gọi sau.
- **Bài 5.** Không có `catch_unwind`, tiến trình bị abort ngay tại biên FFI. Có nó, phép chia cho 0 trở thành mã lỗi `-2`. Dù vậy, hãy kiểm tra `n` từ đầu; `catch_unwind` là lưới an toàn cuối cùng, không phải cách xử lý lỗi hằng ngày.

## Tóm tắt

- `unsafe extern "C"` để gọi C — bạn hứa chữ ký đúng; `safe fn` cho những hàm không có điều kiện tiên quyết.
- `extern "C" fn` cùng `#[unsafe(no_mangle)]` để C (và mọi ngôn ngữ khác) gọi Rust. Đây là nền tảng của chiến lược "thay từng thành phần" ở Phần 4.
- Chuỗi đi qua `CString` và `CStr`; panic không được vượt biên FFI; bộ nhớ ai cấp phát thì người đó giải phóng.
- Rust 1.99 cho phép định nghĩa hàm C-variadic; hệ sinh thái có công cụ cầu nối cho C++, Python, Node.js, Swift và Kotlin.
- Rust không có ABI ổn định cho kiểu Rust — ranh giới giữa các thành phần biên dịch riêng luôn dùng C ABI.

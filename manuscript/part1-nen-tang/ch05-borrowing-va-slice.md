---
chapter: 5
title: "Borrowing, tham chiếu và slice"
part: 1
code: code/chapter-05
---

# Chương 5. Borrowing, tham chiếu và slice

## Mục tiêu
- Dùng `&T` và `&mut T` để cho mượn mà không chuyển quyền sở hữu.
- Thuộc **quy tắc mượn**: nhiều người đọc *hoặc* một người ghi.
- Hiểu slice `&[T]`, `&str` — "cửa sổ" nhìn vào dữ liệu người khác sở hữu.

## Câu chuyện: iterator invalidation
Đoạn C++ sau biên dịch được và là lỗi kinh điển:
```cpp
std::vector<int> v = {1, 2, 3};
for (int& x : v) {
    v.push_back(x * 10);   // push_back có thể cấp phát lại -> x và iterator trỏ vào vùng đã giải phóng
}
```
Vấn đề cốt lõi: **vừa có người đọc (iterator), vừa có người ghi (push_back) cùng lúc**. Quy tắc mượn của Rust cấm đúng tình huống này — lúc biên dịch.

## Kiến thức

### 1. Tham chiếu
- `&x` tạo tham chiếu chỉ đọc (*shared reference*), kiểu `&T`.
- `&mut x` tạo tham chiếu ghi (*mutable/exclusive reference*), kiểu `&mut T`; `x` phải khai báo `mut`.
- Tham chiếu **luôn hợp lệ**: không có tham chiếu null, không có tham chiếu treo.

### 2. Quy tắc mượn
Tại mỗi thời điểm, với một giá trị, bạn có:
- **hoặc** bất kỳ số lượng `&T`,
- **hoặc** đúng một `&mut T`,

và tham chiếu không được sống lâu hơn giá trị gốc.

Cách nhớ hay hơn: `&T` là **tham chiếu chia sẻ**, `&mut T` là **tham chiếu độc quyền**. "Mutable" thực chất là hệ quả của "độc quyền": vì không ai khác đang nhìn, ghi là an toàn.

{{bin:chapter-05/borrowing}}

{{out:chapter-05/borrowing}}

- `r1` và `r2` cùng tồn tại: OK. Sau dòng `println!` chúng không còn được dùng, nên phạm vi mượn **kết thúc sớm** — đây là NLL (*non-lexical lifetimes*): borrow kéo dài tới lần dùng cuối, không phải tới cuối khối `{}`.
- Vì thế `let w = &mut cau;` ngay sau đó hợp lệ.
- `"Rust an toàn"` có 12 ký tự nhưng 13 byte vì `à` chiếm 2 byte UTF-8. `len()` đếm byte, `chars().count()` đếm ký tự.
- Bản Rust của vòng lặp C++ ở trên bị từ chối (`E0502`); cách viết đúng là tính phần cần thêm trước (mượn đọc), rồi mới `extend` (mượn ghi).

### 3. Slice

{{bin:chapter-05/slices}}

{{out:chapter-05/slices}}

- Slice là **con trỏ + độ dài** ("fat pointer", 16 byte), trỏ vào một đoạn liên tục của mảng, `Vec`, `String`... Không sao chép dữ liệu.
- `&str` là slice của chuỗi UTF-8. Chuỗi literal `"abc"` có kiểu `&'static str` — slice trỏ vào vùng dữ liệu của file thực thi.
- Viết hàm nhận `&str` thay vì `&String`, `&[T]` thay vì `&Vec<T>`: nhận được nhiều loại đầu vào hơn (nhờ *deref coercion*: `&String` tự chuyển thành `&str`).
- `split_at` chia một slice thành hai slice không chồng lấn — an toàn.
- `array_windows::<3>()` (**Rust 1.94**) cho cửa sổ trượt dưới dạng `&[T; 3]` — kích thước biết lúc biên dịch nên destructure được `[a, b, c]` và không có kiểm tra biên trong thân vòng lặp.
- `as_array()` (**Rust 1.93**) chuyển `&[T]` sang `Option<&[T; N]>` nếu độ dài khớp.
- `trim_prefix`/`trim_suffix` (**Rust 1.100**) bỏ tiền tố/hậu tố nếu có, trả nguyên chuỗi nếu không — khác `strip_prefix` trả `Option`.

### 4. Cắt chuỗi theo byte
`&s[0..3]` cắt theo **chỉ số byte**. Cắt giữa một ký tự nhiều byte → panic. Với tiếng Việt, hãy dùng `char_indices()`, `split_*`, `find` thay vì đoán chỉ số.

## Góc chuyên sâu: vì sao quy tắc mượn cho phép tối ưu mạnh hơn C
Trong C, nếu hàm nhận hai con trỏ `int* a, int* b`, trình biên dịch phải giả định chúng **có thể trỏ cùng chỗ** (aliasing), nên sau mỗi lần ghi `*a` phải đọc lại `*b` từ bộ nhớ. C có từ khóa `restrict` để hứa "không trùng", nhưng hiếm ai dùng và hứa sai là UB.

Trong Rust, một `&mut T` **đảm bảo** không có tham chiếu nào khác tới cùng dữ liệu. Rust truyền thông tin `noalias` này xuống LLVM ở mọi nơi, giúp giữ giá trị trong thanh ghi và vector hóa vòng lặp mạnh tay hơn. An toàn và tốc độ ở đây là cùng một tính chất.

## Lỗi thường gặp
- `E0502: cannot borrow as mutable because it is also borrowed as immutable` → tách phần đọc và phần ghi; hoặc dùng chỉ số thay vì giữ tham chiếu.
- `E0499: cannot borrow as mutable more than once` khi muốn sửa hai phần tử của cùng vector → `split_at_mut`, `get_disjoint_mut([i, j])`, hoặc `swap`.
- Trả về tham chiếu tới biến cục bộ (`fn f() -> &String`) → `E0106`/`E0515`. Trả về giá trị sở hữu (`String`).
- `&s[..n]` với `n` không nằm ở ranh giới ký tự UTF-8 → panic.

## Bài tập
1. Viết `fn dem_nguyen_am(s: &str) -> usize` đếm nguyên âm tiếng Việt có dấu (gợi ý: so sánh sau khi chuẩn hóa thủ công một bảng ký tự).
2. Viết `fn hoan_doi_dau_cuoi(v: &mut [i32])` không dùng `swap` (gợi ý: `split_first_mut`, `split_last_mut`).
3. Dùng `array_windows::<2>()` kiểm tra một slice có tăng dần không.
4. Viết `fn tu_dai_nhat(s: &str) -> &str` trả về slice của chuỗi gốc.

## Tóm tắt
- `&T` chia sẻ, `&mut T` độc quyền: không bao giờ vừa đọc chung vừa ghi.
- Borrow kéo dài tới lần dùng cuối (NLL).
- Slice là con trỏ + độ dài, nhìn vào dữ liệu không sở hữu; ưu tiên `&str`, `&[T]` trong tham số hàm.

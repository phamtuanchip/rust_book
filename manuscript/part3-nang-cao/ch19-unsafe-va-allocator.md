---
chapter: 19
title: "Unsafe Rust và trait Allocator"
part: 3
code: code/chapter-19
summary: "Năm việc mà chỉ unsafe mới làm được, và cách nhốt chúng vào một góc nhỏ có người canh. Kèm bộ cấp phát bộ nhớ của riêng bạn."
---

# Chương 19. Unsafe Rust và trait Allocator

## Mục tiêu

Mọi thứ bạn học đến giờ đều là *safe Rust* — phần ngôn ngữ mà trình biên dịch đảm bảo không có hành vi không xác định. Nhưng máy tính thật không an toàn: phần cứng, hệ điều hành và thư viện C đều làm việc với con trỏ thô. Chương này giới thiệu nửa còn lại của Rust — `unsafe` — và cách người viết Rust dùng nó một cách có kỷ luật. Đọc xong, bạn sẽ:

- biết chính xác `unsafe` cho phép làm gì, và quan trọng hơn, nó *không* tắt đi điều gì;
- viết một abstraction an toàn bọc quanh code `unsafe`, kèm lập luận `SAFETY` mà người review có thể kiểm tra;
- làm việc với raw pointer, `MaybeUninit` và `union`;
- viết bộ cấp phát bộ nhớ tùy biến với trait `Allocator` — **ổn định ở Rust 1.100** sau gần mười năm chờ đợi — và dùng `DropGuard` để dọn dẹp tự động.

## Câu chuyện: "nếu Rust có `unsafe`, thì nó có thật an toàn không?"

Khi nhóm của Minh trình bày kế hoạch viết lại dịch vụ trạng thái bằng Rust trước ban giám đốc kỹ thuật, câu hỏi khó nhất đến từ anh Phong, trưởng nhóm bảo mật:

— Tôi đọc tài liệu rồi. Rust có từ khóa `unsafe`, cho phép làm mọi thứ như C. Thư viện chuẩn của Rust đầy `unsafe` bên trong. Vậy thì "Rust an toàn" chỉ là quảng cáo phải không?

Chị Lan trả lời bằng một con số:

— Thư viện thẻ bằng C của mình có mười hai nghìn dòng. Khi có lỗi bộ nhớ, mình phải nghi ngờ cả mười hai nghìn dòng. Bản Rust có chín nghìn dòng, trong đó đúng bốn mươi ba dòng nằm trong khối `unsafe` — tất cả ở module giao tiếp với thư viện C của nhà cung cấp HSM và một hàm tối ưu SIMD. Nếu có lỗi bộ nhớ, nó *chỉ có thể* bắt nguồn từ bốn mươi ba dòng đó. Mỗi khối có một comment giải thích vì sao nó an toàn, đã được ba người review, và chạy qua công cụ Miri trong CI mỗi ngày.

Anh Phong im lặng một lúc, rồi hỏi:

— Bốn mươi ba dòng thì tôi review được.

{{fig:ch19-khoanh-vung}}

Đó chính là ý tưởng của `unsafe` trong Rust: không phải cấm hoàn toàn những thao tác nguy hiểm — vì phần mềm hệ thống không thể tránh chúng — mà là **khoanh vùng** chúng. Bên ngoài vùng khoanh, trình biên dịch đảm bảo an toàn. Bên trong, con người đảm bảo, và con người biết chính xác phải nhìn vào đâu.

Kết quả thực tế ủng hộ cách tiếp cận này. Google báo cáo rằng vào thời điểm cuối năm 2022, Android chưa ghi nhận lỗ hổng an toàn bộ nhớ nào trong code Rust, dù khi đó đã có khoảng 1,5 triệu dòng Rust trong hệ điều hành ([Google Security Blog, 12/2022](https://security.googleblog.com/2022/12/memory-safe-languages-in-android-13.html)).

## Kiến thức

### 1. Năm "siêu năng lực" — và những gì vẫn còn nguyên

Trong một khối `unsafe { }` hoặc một hàm `unsafe fn`, bạn được phép làm thêm **đúng năm việc**:

1. Dereference raw pointer (`*const T`, `*mut T`).
2. Gọi hàm `unsafe`, bao gồm mọi hàm FFI gọi sang C.
3. Truy cập hoặc sửa biến `static mut`.
4. Cài `unsafe trait` — như `Send`, `Sync`, `Allocator`.
5. Đọc trường của `union`.

Chỉ có vậy. Điều quan trọng nhất cần hiểu: **`unsafe` không tắt bất kỳ kiểm tra nào khác**. Borrow checker vẫn chạy. Kiểm tra kiểu vẫn chạy. Truy cập slice bằng `[]` vẫn kiểm tra biên. Một khối `unsafe` chỉ mở thêm năm cánh cửa, và chuyển trách nhiệm chứng minh một số điều kiện — "con trỏ này hợp lệ", "hàm C này được gọi đúng cách" — từ trình biên dịch sang bạn.

Edition 2024 làm cho ranh giới này còn rõ hơn bằng hai thay đổi:

- Thân của một `unsafe fn` không còn tự động là một khối unsafe. Bạn phải viết `unsafe { }` riêng cho từng thao tác nguy hiểm bên trong (lint `unsafe_op_in_unsafe_fn` mặc định bật). Lý do: `unsafe fn` nghĩa là "người *gọi* hàm này phải đảm bảo điều kiện", còn `unsafe { }` nghĩa là "*tôi* đảm bảo điều kiện ở đây" — hai trách nhiệm khác nhau.
- Khối khai báo hàm C bên ngoài phải viết là `unsafe extern "C" { }`, để nói rõ rằng việc khai báo đúng chữ ký là trách nhiệm của bạn (chương 20).

### 2. Ví dụ cơ bản

{{bin:chapter-19/unsafe_basics}}

{{out:chapter-19/unsafe_basics}}

**Abstraction an toàn quanh `unsafe`.** Hàm `chia_doi_mut` nhận một `&mut [T]` và trả về hai `&mut [T]` cho hai nửa không chồng lấn. Đây chính là cách hàm `split_at_mut` của thư viện chuẩn được cài đặt.

Vì sao cần `unsafe`? Vì borrow checker không đủ thông minh để chứng minh rằng `[0, mid)` và `[mid, len)` không chồng lấn — với nó, ta đang mượn độc quyền cùng một slice hai lần. Ta biết điều đó an toàn, nhưng phải tự chứng minh. Vì vậy hàm dùng raw pointer để tạo hai slice, và kèm theo một comment `// SAFETY:` giải thích:

- con trỏ đến từ một `&mut [T]` hợp lệ;
- `mid <= len` được kiểm tra bằng `assert!` ngay đầu hàm;
- hai vùng `[0, mid)` và `[mid, len)` không giao nhau;
- lifetime của hai slice kết quả gắn với lifetime của slice đầu vào.

Từ bên ngoài, hàm hoàn toàn an toàn: nhận `&mut [T]`, trả về hai `&mut [T]`, và mọi đầu vào sai đều bị `assert!` chặn trước khi chạm tới code `unsafe`. Người gọi không cần biết bên trong có `unsafe`. Đây là mẫu cốt lõi của Rust: **`unsafe` ở bên trong, API an toàn ở bên ngoài**.

{{fig:ch19-chia-doi}}

:::can-than Ranh giới an toàn là *module*, không phải khối `unsafe`
Giả sử `unsafe` của bạn tin rằng trường `len` luôn đúng. Khi đó bất kỳ hàm *an toàn* nào trong cùng module sửa được `len` cũng có thể làm code `unsafe` sai. Vì vậy hãy để những trường như thế là riêng tư, và giữ module chứa `unsafe` thật nhỏ. Khi review, hãy đọc cả module.
:::

**`&raw const x`** (từ Rust 1.82) tạo raw pointer trực tiếp, không đi qua một tham chiếu trung gian. Điều này quan trọng với dữ liệu chưa căn chỉnh đúng hoặc chưa khởi tạo: tạo một `&T` tới dữ liệu như vậy, dù chỉ trong khoảnh khắc, đã là hành vi không xác định.

**`MaybeUninit<T>`** đại diện cho bộ nhớ *có thể* chưa được khởi tạo. Đọc bộ nhớ chưa khởi tạo là UB, nên ví dụ ghi đủ bốn phần tử trước, rồi mới gọi `assume_init` để khẳng định "giờ thì chúng đã được khởi tạo". Đây là công cụ để xây những cấu trúc như `Vec` mà không phải khởi tạo trước những ô chưa dùng.

**`get_unchecked`** bỏ qua kiểm tra biên. Chỉ dùng khi bạn đã *đo* và thấy kiểm tra biên là nút thắt — điều hiếm khi xảy ra, vì trình biên dịch thường tự loại bỏ kiểm tra biên khi chứng minh được chỉ số hợp lệ.

**`union`** cho phép đọc cùng một vùng nhớ theo nhiều kiểu khác nhau. Ví dụ đọc mẫu bit của số thực `1.0f32` là `0x3f800000`. Trong thực tế, `f32::to_bits()` làm điều này an toàn hơn; `union` chủ yếu dùng khi giao tiếp với C.

### 3. Trait `Allocator` (Rust 1.100)

{{bin:chapter-19/allocator_api}}

{{out:chapter-19/allocator_api}}

Trong C++, `std::vector<T, Alloc>` có tham số bộ cấp phát từ những năm 1990. Rust đã thiết kế một trait `Allocator` tương tự từ khoảng năm 2016, nhưng nó nằm trên nightly suốt gần một thập kỷ vì những câu hỏi thiết kế khó: lỗi cấp phát được báo thế nào, bộ cấp phát có được phép di chuyển không, trait nên là `unsafe` ở đâu. **Rust 1.100** cuối cùng đã ổn định nó.

Giờ đây `Vec`, `Box` và các collection khác nhận thêm một tham số bộ cấp phát: `Vec<T, A: Allocator = Global>`. Tham số có giá trị mặc định là `Global` — bộ cấp phát hệ thống — nên mọi code cũ vẫn chạy y nguyên. Khi muốn dùng bộ cấp phát khác, bạn dùng các hàm có hậu tố `_in`: `Vec::with_capacity_in(4, &arena)`, `Box::new_in(x, &arena)`.

**Bump allocator.** Ví dụ cài một *arena* kiểu "bump" — loại bộ cấp phát đơn giản và nhanh nhất có thể:

- **Cấp phát** chỉ là làm tròn con trỏ "đỉnh" lên bội số của căn chỉnh yêu cầu, rồi cộng thêm kích thước. Không tìm kiếm vùng trống, không khóa — vài lệnh máy.
- **Giải phóng từng khối** không làm gì cả. Toàn bộ vùng nhớ biến mất cùng lúc khi arena bị hủy.
- **Hết chỗ** thì trả về `AllocError`. Phương thức `try_reserve` của `Vec` biến lỗi đó thành một `Err` bình thường, thay vì làm sập chương trình — dòng output thứ ba cho thấy điều đó.

{{fig:ch19-bump}}

Và đây là phần đẹp nhất: **lifetime bảo vệ bạn**. Kiểu `Vec<u32, &Bump<4096>>` chứa một tham chiếu tới arena, nên vector không thể sống lâu hơn arena. Trong C++, lỗi kinh điển với arena là giữ một con trỏ tới đối tượng trong arena sau khi arena đã được giải phóng. Trong Rust, lỗi đó bị chặn lúc biên dịch.

Arena có mặt ở khắp nơi trong phần mềm hiệu năng cao: trình biên dịch cấp phát các nút cây cú pháp của một hàm vào một arena rồi bỏ cả cụm khi xong hàm; game engine dùng một arena cho mỗi khung hình; máy chủ dùng một arena cho mỗi request; cơ sở dữ liệu dùng một arena cho mỗi truy vấn. Trước 1.100, crate như `bumpalo` phải tự định nghĩa lại các collection, hoặc yêu cầu nightly. Nhóm của Minh dùng một arena cho mỗi gói tin ISO 8583: mọi chuỗi và vector tạm trong quá trình phân tích đều nằm trong arena, và toàn bộ được thu hồi bằng một thao tác duy nhất khi xử lý xong.

**`DropGuard`** (Rust 1.100). `DropGuard::new(gia_tri, closure)` tạo một "người gác" chạy closure khi nó bị drop — tương đương `defer` của Go hay Zig, hoặc *scope guard* trong C++. Ứng dụng kinh điển là rollback: bắt đầu một giao dịch, tạo guard sẽ rollback khi bị drop; nếu mọi thứ thành công, gọi `DropGuard::dismiss(g)` để hủy việc rollback rồi commit. Nếu có lỗi và hàm thoát sớm bằng `?`, hoặc thậm chí panic, guard bị drop và rollback tự động chạy. Output `nhat ky: ["rollback giao dich", "commit thanh cong"]` cho thấy cả hai trường hợp.

Lưu ý `dismiss` là hàm liên kết (gọi bằng `DropGuard::dismiss(g)`), không phải phương thức (`g.dismiss()`). Lý do: `DropGuard` cho phép truy cập giá trị bên trong qua `Deref`, và một phương thức `dismiss` có thể vô tình che mất một phương thức cùng tên của giá trị đó.

## Góc chuyên sâu: hợp đồng an toàn và Miri

Mỗi hàm `unsafe` có những **điều kiện tiên quyết** (*precondition*) mà người gọi phải đảm bảo. Ví dụ, `slice::from_raw_parts(p, n)` yêu cầu: `p` khác null và được căn chỉnh đúng; `p` trỏ tới `n` phần tử hợp lệ, đã được khởi tạo, nằm trong cùng một vùng cấp phát; không ai đang giữ `&mut` tới vùng đó trong suốt thời gian slice tồn tại; và tổng kích thước không vượt quá `isize::MAX`. Thư viện chuẩn ghi rõ những điều kiện này trong mục `# Safety` của tài liệu mỗi hàm.

Cộng đồng Rust có hai quy ước:

- Mỗi `unsafe fn` có một mục `# Safety` trong doc comment, liệt kê những điều người gọi phải đảm bảo.
- Mỗi khối `unsafe { }` có một comment `// SAFETY:` ngay phía trên, giải thích vì sao những điều kiện đó được thỏa mãn *ở chỗ này*. Clippy có lint `undocumented_unsafe_blocks` để bắt những khối thiếu comment.

Comment `SAFETY` không phải là hình thức. Nó là một *lập luận* mà người review có thể kiểm tra từng bước. Khi lập luận không viết ra được một cách thuyết phục, đó thường là dấu hiệu code có lỗi.

**Miri** là công cụ bổ sung không thể thiếu. Đó là một trình thông dịch chạy chương trình Rust ở mức MIR, theo dõi từng byte bộ nhớ, và phát hiện hành vi không xác định *lúc chạy*: đọc ngoài biên, dùng sau giải phóng, vi phạm quy tắc aliasing (theo mô hình Stacked Borrows hoặc Tree Borrows), đọc bộ nhớ chưa khởi tạo, data race. Miri chạy chậm hơn chương trình thật hàng trăm lần, nhưng nó tìm ra những lỗi mà không công cụ nào khác tìm được. `cargo +nightly miri test` nên nằm trong CI của mọi crate có `unsafe`.

## Lỗi thường gặp

- **Tạo `&mut T` từ raw pointer khi đang có `&T` khác trỏ cùng chỗ.** Đây là UB ngay lập tức, kể cả khi bạn không đọc hay ghi gì sai. Quy tắc aliasing ("hoặc nhiều chia sẻ, hoặc một độc quyền") vẫn áp dụng cho tham chiếu tạo ra từ con trỏ thô.
- **`std::mem::transmute` giữa các kiểu có kích thước khác nhau, hoặc tạo ra giá trị không hợp lệ.** `transmute::<u8, bool>(2)` là UB, vì `bool` chỉ được phép là 0 hoặc 1.
- **Quên rằng panic có thể xảy ra giữa chừng.** Nếu một khối `unsafe` tăng `len` của vector trước khi ghi phần tử, và việc ghi panic, vector sẽ ở trạng thái có một phần tử "rác". Đây là lý do `DropGuard` và scope guard quan trọng trong code `unsafe`.
- **`unsafe impl Send` cho kiểu chứa raw pointer mà không thật sự an toàn.** Bạn vừa nói dối trình biên dịch, và nó sẽ tin bạn.
- **Để AI viết `unsafe`.** AI agent có xu hướng dùng `unsafe` để "giải quyết" lỗi borrow checker. Hãy đặt quy tắc: mọi khối `unsafe` trong code do AI sinh ra phải được con người review và có comment `SAFETY` thuyết phục.

## Bài tập

1. Viết `fn hoan_doi<T>(a: &mut T, b: &mut T)` bằng `std::ptr::swap`. Viết comment `SAFETY` giải thích vì sao nó an toàn.
2. Chạy `unsafe_basics` dưới Miri: `cargo +nightly miri run --bin unsafe_basics`. Sau đó cố tình đọc `buf` trước khi ghi đủ bốn phần tử, và xem Miri báo gì.
3. Thêm `fn reset(&mut self)` cho `Bump` để dùng lại vùng nhớ. Giải thích vì sao nó phải đòi `&mut self` chứ không phải `&self`. (Gợi ý: khi có `&mut self`, không collection nào đang mượn arena.)
4. Viết một `Allocator` bọc quanh `Global`, đếm số byte đang được dùng, và in thống kê khi chương trình kết thúc.

## Lời giải tham khảo

{{bin:chapter-19/loi_giai_ch19}}

{{out:chapter-19/loi_giai_ch19}}

- **Bài 1.** Lập luận `SAFETY` ngắn vì `&mut` đã hứa gần hết: hợp lệ, căn chỉnh, độc quyền. Trong thực tế hãy dùng `std::mem::swap`.
- **Bài 3.** `reset` đòi `&mut self`. Mọi thứ cấp phát từ arena đều đang mượn `&self`, nên trình biên dịch chỉ cho gọi `reset` khi không còn ai giữ gì. Bản rút gọn này không cần dòng `unsafe` nào để cho thấy điều đó.
- **Bài 4.** 832 byte là 100 số `u64` cộng với hộp 32 byte. Cuối chương trình con số về 0: một cách rẻ để kiểm tra rò rỉ trong test.

## Tóm tắt

- `unsafe` mở đúng năm khả năng; mọi kiểm tra khác vẫn còn nguyên. Mục tiêu là khoanh vùng `unsafe` và bọc nó trong API an toàn.
- Mỗi khối `unsafe` cần một comment `SAFETY` lập luận vì sao nó đúng; Miri phát hiện UB lúc chạy.
- `MaybeUninit`, raw pointer và `union` cho phép làm việc cấp thấp một cách có kiểm soát.
- Trait `Allocator` (1.100) cho phép collection chuẩn dùng arena, pool hay bộ cấp phát riêng, và lifetime ngăn collection sống lâu hơn bộ cấp phát. `DropGuard` cho phép dọn dẹp tự động kiểu `defer`.
- Rust vẫn "an toàn" vì code nguy hiểm được khoanh vùng: khi có lỗi bộ nhớ, bạn biết chính xác phải tìm ở đâu.

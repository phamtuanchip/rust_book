---
chapter: 17
title: "Trait nâng cao và trait object"
part: 3
code: code/chapter-17
---

# Chương 17. Trait nâng cao và trait object

## Mục tiêu
- So sánh static dispatch và dynamic dispatch; hiểu vtable và fat pointer.
- Dùng trait upcasting (**Rust 1.86**) và `Any` để downcast.
- Dùng associated type/const, GAT, blanket impl, extension trait, newtype, `async fn` trong trait.

## Câu chuyện
Ngày 23/9/1999, tàu Mars Climate Orbiter của NASA bị mất khi vào quỹ đạo sao Hỏa. Báo cáo điều tra chỉ ra một phần mềm mặt đất xuất dữ liệu xung lực theo đơn vị Anh (pound-force giây) trong khi phần mềm nhận mong đợi đơn vị SI (newton giây). Hai con số cùng kiểu `double`. Trong Rust, mẫu **newtype** — bọc số trong kiểu riêng `Met(f64)`, `Feet(f64)` — biến nhầm đơn vị thành lỗi biên dịch, với chi phí lúc chạy bằng 0.

## Kiến thức

### 1. Static vs dynamic dispatch

{{bin:chapter-17/trait_objects}}

{{out:chapter-17/trait_objects}}

- `fn ve_tinh<T: ThanhPhan>(t: &T)`: một bản hàm cho mỗi `T`, gọi trực tiếp, có thể inline.
- `Vec<Box<dyn ThanhPhan>>`: danh sách **không đồng nhất**; mỗi lời gọi `t.ve()` tra địa chỉ hàm trong vtable.
- `&dyn ThanhPhan` là **fat pointer** 16 byte: con trỏ dữ liệu + con trỏ vtable. Vtable chứa: kích thước, căn chỉnh, hàm drop, và địa chỉ từng phương thức.
- **Trait upcasting** (**1.86**): `&dyn ThanhPhan` chuyển thành `&dyn Any` vì `Any` là supertrait. Trước 1.86 phải tự thêm phương thức `fn as_any(&self) -> &dyn Any` cho mọi kiểu.
- `downcast_ref::<ONhap>()` kiểm tra `TypeId` lúc chạy và trả `Option<&ONhap>`.

**Dyn compatibility** (trước gọi là *object safety*): trait dùng được với `dyn` khi phương thức không trả `Self`, không có tham số kiểu generic... Phương thức nào vi phạm có thể thêm `where Self: Sized` để loại khỏi vtable.

### 2. Các mẫu nâng cao

{{bin:chapter-17/trait_nang_cao}}

{{out:chapter-17/trait_nang_cao}}

- **Associated type** `type Goc;` — mỗi kiểu cài trait chọn *một* kiểu gốc. Khác generic `trait DonVi<Goc>` (cho phép cài nhiều lần với nhiều `Goc`). `Iterator::Item` là associated type nổi tiếng nhất.
- **Associated const** `const KY_HIEU: &str;` — hằng gắn với kiểu, dùng `Feet::KY_HIEU`.
- **Newtype** `struct Met(f64)`: kiểu mới, cùng biểu diễn bộ nhớ, không thể nhầm với `Feet`. Cũng là cách vượt orphan rule (cài trait ngoài cho kiểu ngoài bằng cách bọc).
- **GAT** (*generic associated type*, từ 1.65): `type Item<'a> where Self: 'a;` — kiểu liên kết có tham số lifetime. Cho phép *lending iterator*: mỗi phần tử trả ra mượn từ chính iterator (cửa sổ `&mut [u8]` vào bộ đệm nội bộ). `Iterator` chuẩn không làm được vì `Item` không phụ thuộc vào lần mượn `&mut self`.
- **Blanket impl** `impl<T: Display + ?Sized> InDam for T` — cài trait cho **mọi** kiểu thỏa điều kiện. Thư viện chuẩn dùng mẫu này: `impl<T: Display> ToString for T` là lý do mọi kiểu `Display` có `.to_string()`. `?Sized` cho phép cả `str`.
- **`async fn` trong trait**: `Kho::lay` là async. Ví dụ tự viết một executor tối giản bằng `Waker::noop()` (ổn định từ 1.85) để chạy future không chờ I/O — minh họa rằng `Future` chỉ là trait, runtime là chuyện của thư viện.

### 3. Chọn generic, `impl Trait` hay `dyn Trait`
| Tiêu chí | Generic / `impl Trait` | `dyn Trait` |
|---|---|---|
| Tốc độ gọi | Nhanh nhất, inline được | Gián tiếp qua vtable |
| Kích thước binary | Lớn hơn (mỗi kiểu một bản) | Nhỏ hơn |
| Danh sách nhiều kiểu | Không | Có |
| Plugin nạp lúc chạy | Không | Có |
| Thời gian biên dịch | Lâu hơn | Nhanh hơn |

Thực tế: mặc định generic; dùng `dyn` ở ranh giới hệ thống (plugin, middleware, handler HTTP) hoặc khi binary/thời gian biên dịch quan trọng.

## Góc chuyên sâu: chi phí thật của dynamic dispatch
Một lời gọi qua vtable là: nạp con trỏ hàm từ bộ nhớ + gọi gián tiếp. Trên CPU hiện đại với bộ dự đoán nhánh tốt, chi phí thêm thường chỉ vài chu kỳ. Cái giá lớn hơn là **mất inline**: trình biên dịch không nhìn thấu lời gọi để tối ưu xuyên hàm (vector hóa, loại bỏ code chết). Trong vòng lặp nóng gọi hàm nhỏ hàng triệu lần, đó mới là điểm chậm. LLVM đôi khi *devirtualize* được khi biết chắc kiểu cụ thể.

## Lỗi thường gặp
- `the trait cannot be made into an object` → trait có phương thức generic hoặc trả `Self`; thêm `where Self: Sized` hoặc tách trait.
- Quên `'static` hoặc `+ Send` khi cất `Box<dyn Trait>` qua thread: `Box<dyn Fn() + Send + 'static>`.
- Dùng associated type khi thực ra cần nhiều cài đặt (ví dụ `From<T>` phải là generic, không thể là associated type).
- Blanket impl xung đột với impl cụ thể → Rust (stable) chưa có specialization; thiết kế lại.

## Bài tập
1. Thêm `struct HopChon { chon: bool }` vào giao diện; dùng downcast để đếm số hộp được chọn.
2. Viết newtype `Vnd(u64)` và `Usd(u64)`; cài `Add` chỉ cho cùng loại tiền và hàm đổi tiền tường minh.
3. Viết lending iterator trả các dòng của một `String` bộ đệm được *tái sử dụng* khi đọc từ `BufRead`.
4. Viết extension trait `ChuoiViet` cho `str` với `fn bo_dau(&self) -> String`.

## Tóm tắt
- Generic: nhanh, binary lớn; `dyn`: linh hoạt, gọi qua vtable bằng fat pointer.
- Upcasting (1.86) + `Any` cho phép chuyển và kiểm tra kiểu lúc chạy khi thật cần.
- Associated type/const, GAT, blanket impl, newtype là bộ công cụ thiết kế API mạnh mà không tốn chi phí lúc chạy.

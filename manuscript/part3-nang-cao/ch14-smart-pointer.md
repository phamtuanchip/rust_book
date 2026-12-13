---
chapter: 14
title: "Smart pointer: Box, Rc, Arc, Cell, RefCell"
part: 3
code: code/chapter-14
summary: "Khi một giá trị cần nhiều chủ, hoặc cần sửa qua tham chiếu chia sẻ. Mỗi sự nới lỏng đều có giá, và giá được ghi ngay trong kiểu."
---

# Chương 14. Smart pointer: Box, Rc, Arc, Cell, RefCell

## Mục tiêu

Quy tắc "mỗi giá trị có đúng một chủ" phủ được phần lớn chương trình. Nhưng thế giới thực có những cấu trúc không vừa với nó: một cấu hình mà mọi worker cùng đọc, một cây thư mục mà nút con cần biết nút cha, một cây biểu thức có kích thước không biết trước. Smart pointer là cách Rust **nới lỏng quy tắc ownership một cách có kiểm soát** — với chi phí được ghi rõ ngay trong kiểu. Đọc xong chương này, bạn sẽ:

- dùng `Box<T>` cho dữ liệu trên heap và cho kiểu đệ quy;
- dùng `Rc<T>` và `Arc<T>` khi một giá trị cần nhiều chủ, và `Weak<T>` để phá vòng tham chiếu;
- hiểu *interior mutability* — `Cell`, `RefCell`, `Mutex` — và cái giá của việc dời kiểm tra mượn từ lúc biên dịch sang lúc chạy;
- biết các API mới `Box::map`, `Rc::map`, `Arc::map` của **Rust 1.100**.

## Câu chuyện: cấu hình được ai sở hữu?

Dịch vụ trạng thái giao dịch — mục tiêu tiếp theo của nhóm sau thành công của thư viện thẻ — có một cấu hình lớn: bảng định tuyến ngân hàng, giới hạn giao dịch theo loại thẻ, danh sách đen. Cấu hình được nạp một lần lúc khởi động, rồi được đọc bởi hàng trăm luồng xử lý suốt vòng đời dịch vụ.

Minh viết thử phiên bản đầu tiên, và ngay lập tức chạm vào giới hạn của chương 4: nếu `main` sở hữu cấu hình, các luồng chỉ có thể mượn nó, nhưng luồng có thể sống lâu hơn phạm vi mượn. Nếu chuyển quyền sở hữu cho một luồng, các luồng khác không có gì để đọc. Sao chép cấu hình cho mỗi luồng thì tốn hàng trăm megabyte.

— Cái mình cần là *nhiều người cùng sở hữu*, — Minh nói. — Ai cũng giữ cấu hình sống, và khi người cuối cùng không cần nữa thì giải phóng.

— Đó là đếm tham chiếu, — chị Lan đáp. — Python dùng nó cho mọi đối tượng, Swift cũng vậy. Rust thì chỉ dùng khi em yêu cầu, và bắt em ghi rõ trong kiểu.

Câu trả lời là `Arc<CauHinh>`. Chương này giải thích nó cùng những người anh em của nó.

## Kiến thức

### 1. Ví dụ tổng hợp

{{bin:chapter-14/smart_pointers}}

{{out:chapter-14/smart_pointers}}

Ví dụ gồm bốn phần: một cây biểu thức dùng `Box`, một cây thư mục dùng `Rc` và `Weak`, minh họa `RefCell` và `Cell`, và các API `map` mới. Ta sẽ đi qua từng loại smart pointer.

{{fig:ch14-chon}}

:::nho Smart pointer là gì?
Là một struct *hành xử như con trỏ* (cài `Deref`, nên bạn viết `b.phuong_thuc()` như thể cầm chính giá trị) và *sở hữu* thứ nó trỏ tới (cài `Drop`, nên tự dọn dẹp). `String` và `Vec` cũng là smart pointer theo nghĩa này, chỉ là bạn đã dùng chúng từ chương 1.
:::

### 2. `Box<T>` — một chủ, dữ liệu trên heap

`Box<T>` là smart pointer đơn giản nhất: nó đặt một giá trị lên heap, và bản thân nó chỉ là một con trỏ trên stack. Khi `Box` bị drop, nó giải phóng vùng heap. Chỉ có một chủ, đúng như quy tắc thông thường. Vậy tại sao cần nó?

**Kiểu đệ quy.** Hãy thử định nghĩa một cây biểu thức số học:

```rust
enum BieuThuc {
    So(i64),
    Cong(BieuThuc, BieuThuc),   // lỗi: kiểu đệ quy có kích thước vô hạn
}
```

Để biết một `BieuThuc` chiếm bao nhiêu byte, trình biên dịch cần biết kích thước của `Cong`, mà `Cong` chứa hai `BieuThuc`, mỗi cái lại có thể chứa hai `BieuThuc`... vô hạn. Lời giải là đặt các nhánh con lên heap: `Cong(Box<BieuThuc>, Box<BieuThuc>)`. Một `Box` luôn có kích thước cố định — 8 byte — dù thứ nó trỏ tới lớn đến đâu. Cây cú pháp (AST) của mọi trình biên dịch viết bằng Rust, kể cả chính `rustc`, đều dùng mẫu này.

**Đối tượng trait có sở hữu.** `Box<dyn Error>`, `Box<dyn Fn()>` — khi bạn cần sở hữu một giá trị mà kiểu cụ thể chỉ biết lúc chạy (chương 9, 17).

**Di chuyển dữ liệu lớn rẻ hơn.** Move một struct 10 KB nghĩa là chép 10 KB. Move một `Box` chứa struct đó chỉ chép 8 byte.

### 3. `Rc<T>` và `Weak<T>` — nhiều chủ trong một luồng

`Rc` là viết tắt của *reference counted* — đếm tham chiếu. `Rc::new(x)` đặt `x` lên heap cùng với một bộ đếm bắt đầu bằng 1. `Rc::clone(&a)` không sao chép dữ liệu; nó chỉ tăng bộ đếm và trả về một con trỏ mới trỏ tới cùng chỗ. Mỗi khi một `Rc` bị drop, bộ đếm giảm đi một. Khi bộ đếm về 0, dữ liệu được giải phóng.

Quy ước trong cộng đồng Rust là viết `Rc::clone(&a)` thay vì `a.clone()`, để người đọc thấy ngay đây là thao tác tăng bộ đếm rẻ tiền, không phải sao chép sâu.

`Rc` chỉ cho phép **đọc** chung. Lý do rất tự nhiên: nếu nhiều người cùng sở hữu và ai cũng sửa được, ta quay lại đúng vấn đề mà quy tắc mượn sinh ra để ngăn chặn. Muốn sửa, bạn phải kết hợp `Rc` với một kiểu *interior mutability* — phần tiếp theo.

**Vòng tham chiếu và `Weak`.** Đếm tham chiếu có một điểm yếu nổi tiếng. Trong cây thư mục, thư mục cha giữ danh sách con, và mỗi con muốn biết cha của nó. Nếu cả hai chiều đều dùng `Rc`, cha giữ con sống và con giữ cha sống. Khi chương trình không còn dùng cây nữa, bộ đếm của mỗi nút vẫn là 1 (do nút kia giữ), không bao giờ về 0, và bộ nhớ bị rò rỉ mãi mãi. Python có một bộ thu gom vòng riêng để xử lý trường hợp này; Rust thì không.

Lời giải là `Weak<T>`: một tham chiếu *không giữ sống* đối tượng. `Weak` không tăng bộ đếm "mạnh" (*strong*), chỉ tăng bộ đếm "yếu" (*weak*). Để dùng nó, bạn gọi `upgrade()`, nhận về `Option<Rc<T>>` — `Some` nếu đối tượng còn sống, `None` nếu đã bị giải phóng. Quy tắc thiết kế: chiều "sở hữu" (cha → con) dùng `Rc`, chiều "ngược" (con → cha) dùng `Weak`.

Trong output, dòng `Rc strong(goc)=1 weak(goc)=1 strong(home)=2` cho thấy chính xác điều đó: nút gốc chỉ được biến `goc` giữ mạnh (1), và được con `home` trỏ ngược bằng `Weak` (1). Nút `home` được giữ mạnh bởi biến `home` và bởi danh sách con của `goc` (2).

{{fig:ch14-cay}}

### 4. Interior mutability: dời kiểm tra mượn sang lúc chạy

Đôi khi bạn cần sửa một giá trị chỉ qua tham chiếu chia sẻ `&T`. Ví dụ phổ biến nhất là `Rc<T>` vừa nói: mọi chủ chỉ có `&T`. Rust cho phép điều này qua một nhóm kiểu gọi chung là *interior mutability* — khả năng thay đổi "từ bên trong". Chúng không phá quy tắc mượn, mà **kiểm tra nó lúc chạy** thay vì lúc biên dịch.

| Kiểu | Dùng khi | Chi phí | Đa luồng |
|---|---|---|---|
| `Cell<T>` | `T: Copy` nhỏ, chỉ cần `get`/`set` | Gần như 0 | Không |
| `RefCell<T>` | Cần `&T` hoặc `&mut T` vào bên trong | Bộ đếm mượn; vi phạm thì panic hoặc `Err` | Không |
| `Mutex<T>` / `RwLock<T>` | Như `RefCell` nhưng đa luồng | Khóa | Có |
| `Atomic*` | Số nguyên, bool, con trỏ | Lệnh nguyên tử | Có |
| `OnceCell` / `OnceLock` / `LazyLock` | Khởi tạo một lần | Rất nhỏ | Loại `Lock` thì có |

**`Cell<T>`** là đơn giản nhất: bạn không bao giờ lấy được tham chiếu vào bên trong, chỉ có thể sao chép giá trị ra (`get`) hoặc thay bằng giá trị mới (`set`). Vì không ai giữ tham chiếu vào bên trong, không có xung đột mượn nào có thể xảy ra, và chi phí gần như bằng không. Bộ đếm `dem` trong ví dụ dùng `Cell`.

**`RefCell<T>`** cho phép lấy tham chiếu vào bên trong qua `borrow()` (chia sẻ) và `borrow_mut()` (độc quyền). Nó giữ một bộ đếm nhỏ ghi lại hiện có bao nhiêu người đang mượn, và áp dụng *đúng* quy tắc mượn của chương 5 — nhưng lúc chạy. Nếu bạn gọi `borrow_mut()` trong khi vẫn còn một `borrow()` đang sống, chương trình **panic**. Phiên bản `try_borrow_mut()` trả về `Err` thay vì panic, như ví dụ minh họa.

{{fig:ch14-refcell}}

Đây là một sự đánh đổi thật sự. Bạn được linh hoạt hơn — có thể thiết kế những cấu trúc mà borrow checker tĩnh không chấp nhận — nhưng lỗi mượn trở thành lỗi lúc chạy thay vì lỗi biên dịch. Quy tắc thực tế: giữ phạm vi của mỗi `borrow()` ngắn nhất có thể, và đừng bao giờ giữ một `borrow()` trong khi gọi một hàm khác mà bạn không chắc nó có `borrow_mut()` cùng ô hay không.

### 5. `Arc<T>` — `Rc` cho đa luồng

`Arc` là viết tắt của *atomically reference counted*. Nó giống hệt `Rc`, chỉ khác ở chỗ bộ đếm được cập nhật bằng lệnh nguyên tử của CPU, an toàn khi nhiều luồng cùng tăng giảm. Chi phí cao hơn `Rc` một chút, nhưng nó thỏa mãn `Send` và `Sync` — hai trait đánh dấu kiểu an toàn để gửi sang luồng khác và chia sẻ giữa các luồng (chương 15).

Đây chính là lời giải cho bài toán cấu hình của Minh: `Arc<CauHinh>`. Mỗi luồng nhận một `Arc::clone`, đọc thoải mái, và cấu hình được giải phóng khi luồng cuối cùng kết thúc. Khi cần cả đọc lẫn sửa từ nhiều luồng, bộ đôi kinh điển là `Arc<Mutex<T>>` hoặc `Arc<RwLock<T>>`.

Điều thú vị: trình biên dịch **không cho phép** bạn gửi một `Rc` sang luồng khác. `Rc` không cài `Send`, nên `thread::spawn` với closure chứa `Rc` sẽ không biên dịch. Bạn không thể vô tình dùng `Rc` không nguyên tử trong ngữ cảnh đa luồng.

**Đọc những kiểu lồng nhau từ trong ra ngoài.** `Arc<Mutex<HashMap<u64, GiaoDich>>>` trông đáng sợ, nhưng mỗi lớp trả lời đúng một câu hỏi:

| Lớp | Câu hỏi nó trả lời |
|---|---|
| `HashMap<u64, GiaoDich>` | Dữ liệu là gì? |
| `Mutex<...>` | Ai được sửa, vào lúc nào? Một luồng, khi giữ khóa. |
| `Arc<...>` | Ai giữ nó sống? Mọi luồng đang cầm một bản sao con trỏ. |

Thứ tự ngược lại, `Mutex<Arc<T>>`, cũng hợp lệ nhưng có nghĩa khác: khóa bảo vệ *con trỏ*, tức là bạn có thể thay cả khối dữ liệu bằng khối mới. Đó chính là cách nạp lại cấu hình mà không dừng dịch vụ: luồng xử lý khóa trong chớp mắt để `Arc::clone` bản hiện tại, rồi đọc thoải mái ngoài khóa.

### 6. Mới ở 1.100: `Box::map`, `Rc::map`, `Arc::map`

`Box::map(b, f)` biến một `Box<T>` thành `Box<U>` bằng cách áp dụng hàm `f` lên giá trị bên trong. Điểm đặc biệt: khi `T` và `U` có cùng kích thước và căn chỉnh bộ nhớ, nó **dùng lại** vùng heap đã cấp phát, thay vì giải phóng vùng cũ rồi cấp phát vùng mới. `Rc::map` và `Arc::map` làm tương tự khi con trỏ là duy nhất (bộ đếm bằng 1). Đây là những tối ưu nhỏ, nhưng trong một đường xử lý nóng biến đổi hàng triệu giá trị trên heap, tránh được một cặp cấp phát–giải phóng cho mỗi giá trị là đáng kể.

## Góc chuyên sâu: `Rc` nằm trong bộ nhớ thế nào

{{fig:ch14-rc}}

`Rc::new` cấp phát một khối duy nhất chứa hai bộ đếm và giá trị. `Rc::clone` chỉ tăng `strong`. Khi `strong` về 0, giá trị `T` bị drop (destructor chạy), nhưng khối nhớ chưa được giải phóng nếu còn `Weak` — vì những `Weak` đó cần đọc bộ đếm để biết đối tượng đã chết. Khi cả `weak` cũng về 0, khối nhớ mới được trả về bộ cấp phát. `Arc` có cấu trúc giống hệt, chỉ khác là hai bộ đếm có kiểu `AtomicUsize`.

So sánh với `std::shared_ptr` của C++: `shared_ptr` *luôn* dùng bộ đếm nguyên tử, vì trình biên dịch C++ không biết được một con trỏ có bị chia sẻ giữa các luồng hay không. Cẩn thận là đúng, nhưng có nghĩa là mọi chương trình đơn luồng cũng phải trả giá cho lệnh nguyên tử. Rust tách thành hai kiểu — `Rc` không nguyên tử, `Arc` nguyên tử — và hệ kiểu đảm bảo bạn không bao giờ dùng nhầm `Rc` qua luồng. Bạn chỉ trả tiền cho những gì bạn thực sự dùng.

## Lỗi thường gặp

- **Lạm dụng `Rc<RefCell<T>>` để "thoát khỏi" borrow checker.** Đây là cám dỗ lớn nhất của những người đến từ Java, Python hay C#, và cũng là mẫu phổ biến trong code Rust do AI viết khi gặp lỗi mượn khó. Kết quả là code trông giống Java, mất phần lớn lợi ích của Rust, và dễ panic lúc chạy. Trước khi với tới `Rc<RefCell<...>>`, hãy thử thiết kế lại với ownership rõ ràng, hoặc dùng một *arena*: lưu mọi nút trong một `Vec`, và tham chiếu nhau bằng chỉ số `usize` thay vì con trỏ. Chương 24 dùng kỹ thuật arena cho một cache LRU hiệu năng cao.
- **Vòng `Rc`.** Rò rỉ bộ nhớ âm thầm. Dùng `Weak` cho chiều ngược.
- **Giữ `RefCell::borrow()` qua một lời gọi hàm.** Nếu hàm đó (hoặc hàm mà nó gọi) `borrow_mut()` cùng ô, chương trình panic với `already borrowed`. Lấy giá trị cần thiết ra, thả `borrow` đi, rồi mới gọi hàm.
- **Dùng `Arc<Mutex<T>>` khi chỉ cần đọc.** `Arc<T>` là đủ — không cần khóa cho dữ liệu không ai sửa.

## Bài tập

1. Thêm biến thể `Tru` và `Chia` cho `BieuThuc`. `Chia` cho 0 phải trả `None` (hàm tính trả `Option<i64>`).
2. Viết hàm in đường dẫn đầy đủ của một nút trong cây thư mục — ví dụ `/home/minh/tai_lieu` — bằng cách đi ngược lên qua `Weak`.
3. Cố ý tạo vòng `Rc` giữa hai nút. Sau khi ra khỏi phạm vi, giữ lại một `Weak` tới một trong hai và kiểm tra `upgrade()` — đối tượng còn sống không?
4. Viết lại cây thư mục bằng arena: một `Vec<Nut>` và chỉ số `usize` thay cho `Rc` và `Weak`. So sánh độ phức tạp của hai cách.

## Lời giải tham khảo

{{bin:chapter-14/loi_giai_ch14}}

{{out:chapter-14/loi_giai_ch14}}

- **Bài 1.** Toán tử `?` trên `Option` làm `None` tự lan lên. `checked_div` trả `None` cho cả hai trường hợp nguy hiểm: chia cho 0 và `i64::MIN / -1`.
- **Bài 3.** Ra khỏi hàm, không còn biến nào giữ hai nút, nhưng `upgrade()` vẫn trả `Some`: chúng giữ nhau sống. Cắt một cạnh của vòng là đủ để cả hai được giải phóng.
- **Bài 4.** Bản arena ngắn hơn, không có `RefCell`, và các nút nằm liền nhau trong bộ nhớ. Cái giá: xóa một nút ở giữa phải có chiến lược riêng, vì chỉ số của các nút khác không được đổi.

## Tóm tắt

- `Box`: một chủ, dữ liệu trên heap; bắt buộc cho kiểu đệ quy và hữu ích cho `dyn Trait`.
- `Rc` cho nhiều chủ trong một luồng, `Arc` cho đa luồng; `Weak` tham chiếu mà không giữ sống, dùng để phá vòng.
- `Cell`, `RefCell`, `Mutex` cho phép sửa qua `&T` bằng cách chuyển kiểm tra mượn sang lúc chạy — linh hoạt hơn, nhưng lỗi trở thành panic.
- Chi phí của mỗi loại hiện rõ trong kiểu. Smart pointer là công cụ có chủ đích, không phải lối thoát mặc định khỏi borrow checker.

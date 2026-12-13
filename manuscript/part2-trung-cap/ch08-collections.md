---
chapter: 8
title: "Collections: Vec, String, HashMap và những người bạn"
part: 2
code: code/chapter-08
summary: "Một báo cáo rút từ bốn mươi phút xuống tám giây chỉ nhờ đổi cấu trúc dữ liệu. Cách chọn đúng, và những gì xảy ra trong bộ nhớ khi bạn chọn."
---

# Chương 8. Collections: Vec, String, HashMap và những người bạn

## Mục tiêu

Mọi chương trình thực tế đều quản lý những tập hợp dữ liệu: danh sách giao dịch, bảng tra mã ngân hàng, hàng đợi việc cần xử lý. Thư viện chuẩn của Rust cung cấp một bộ *collections* nhỏ gọn nhưng đủ cho gần như mọi nhu cầu. Đọc xong chương này, bạn sẽ:

- chọn đúng cấu trúc dữ liệu cho từng bài toán: `Vec`, `VecDeque`, `HashMap`, `BTreeMap`, `HashSet`, `BinaryHeap`;
- hiểu cách `Vec` và `String` nằm trong bộ nhớ, thế nào là *capacity*, và vì sao cấp phát lại là kẻ thù thầm lặng của hiệu năng;
- dùng *entry API* để tra cứu và cập nhật bảng băm chỉ với một lần băm;
- biết các API tiện lợi mới được thêm vào từ Rust 1.93 đến 1.100.

## Câu chuyện: báo cáo đối soát mất bốn mươi phút

Báo cáo đối soát cuối ngày của công ty — so khớp từng giao dịch trong hệ thống với file sao kê của ngân hàng — chạy mất bốn mươi phút. Không ai coi đó là vấn đề, vì nó chạy lúc nửa đêm. Cho đến ngày một ngân hàng đối tác yêu cầu đối soát mỗi giờ.

Vy được giao tìm hiểu. Cô mở mã Python của báo cáo và thấy trái tim của nó là hai vòng lặp lồng nhau: với mỗi giao dịch trong sao kê ngân hàng (khoảng 200 nghìn dòng), tìm giao dịch tương ứng trong danh sách của hệ thống (cũng khoảng 200 nghìn) bằng cách duyệt từ đầu đến cuối. Bốn mươi tỉ phép so sánh trong trường hợp xấu nhất.

Cô thay danh sách bằng một dictionary — bảng băm — với khóa là mã giao dịch. Báo cáo chạy trong tám giây.

— Không phải Python chậm, cũng không phải Rust nhanh, — Minh nhận xét khi nghe chuyện. — Là chọn sai cấu trúc dữ liệu. Rust cũng không cứu được em nếu em tìm tuyến tính trong một `Vec` hai trăm nghìn phần tử. Nhưng Rust có một điểm hay: chi phí của mọi thao tác đều được ghi rõ trong tài liệu, và nhiều thao tác đắt có tên gọi khiến em phải dừng lại suy nghĩ.

Phần lớn vấn đề hiệu năng trong thực tế không đến từ thuật toán phức tạp, mà từ những lựa chọn cấu trúc dữ liệu sai: tìm kiếm tuyến tính trong một danh sách lớn, xóa phần tử đầu tiên của một mảng liên tục (mỗi lần dịch toàn bộ phần còn lại), cấp phát lại bộ nhớ hàng nghìn lần vì không khai báo trước kích thước. Chương này giúp bạn tránh những cái bẫy đó.

## Kiến thức

### 1. Bảng chọn nhanh

| Nhu cầu | Dùng | Ghi chú |
|---|---|---|
| Danh sách, thêm/bớt ở cuối | `Vec<T>` | Mặc định cho 90% trường hợp |
| Hàng đợi, thêm/bớt hai đầu | `VecDeque<T>` | Bộ đệm vòng |
| Tra cứu theo khóa | `HashMap<K, V>` | O(1) trung bình, không có thứ tự |
| Tra cứu và duyệt theo thứ tự khóa, truy vấn khoảng | `BTreeMap<K, V>` | O(log n), kết quả ổn định |
| Tập hợp không trùng lặp | `HashSet<T>` / `BTreeSet<T>` | |
| Lấy phần tử ưu tiên cao nhất | `BinaryHeap<T>` | Max-heap; dùng `Reverse` cho min-heap |
| Danh sách liên kết | `LinkedList<T>` | Hiếm khi là lựa chọn đúng vì kém thân thiện với cache |

Nếu không chắc, hãy bắt đầu với `Vec`. Nó là cấu trúc đơn giản nhất, nhanh nhất cho hầu hết thao tác, và thân thiện nhất với bộ nhớ đệm của CPU. Chỉ chuyển sang cấu trúc khác khi có lý do cụ thể — cần tra theo khóa, cần thêm bớt ở đầu, cần thứ tự.

{{fig:ch08-chon}}

Dòng cuối cùng của bảng có thể gây ngạc nhiên cho những ai học cấu trúc dữ liệu ở trường. Danh sách liên kết có thao tác chèn và xóa O(1) trên lý thuyết, nhưng trên phần cứng hiện đại, mỗi phần tử nằm ở một chỗ ngẫu nhiên trong bộ nhớ, và mỗi lần đi tới phần tử tiếp theo là một lần cache miss có thể tốn hàng trăm chu kỳ CPU. Trong thực tế, một `Vec` với thao tác O(n) thường vẫn thắng một `LinkedList` với thao tác O(1) cho đến khi dữ liệu rất lớn. Chương 21 sẽ cho bạn thấy con số cụ thể.

### 2. Ví dụ tổng hợp

{{bin:chapter-08/collections}}

{{out:chapter-08/collections}}

**`Vec` và capacity.** `Vec::with_capacity(4)` cấp phát trước chỗ cho bốn phần tử. Khi `extend` thêm đúng bốn phần tử, không có lần cấp phát lại nào. Nếu bạn `push` vượt quá capacity, `Vec` sẽ cấp phát một vùng lớn hơn — thường là gấp đôi — chép toàn bộ phần tử sang, và giải phóng vùng cũ. Nhờ chiến lược gấp đôi, chi phí *trung bình* của mỗi `push` vẫn là O(1), nhưng mỗi lần cấp phát lại vẫn là một khoảng dừng. Khi biết trước số phần tử, hãy luôn dùng `with_capacity`.

{{fig:ch08-tang-truong}}

`sort_unstable` sắp xếp nhanh hơn `sort` một chút và không cần bộ nhớ phụ, đổi lại nó không giữ thứ tự tương đối của các phần tử bằng nhau. Với số nguyên, sự khác biệt đó không quan trọng.

**`String` là `Vec<u8>` có đảm bảo UTF-8.** "Hà Nội - Sài Gòn" có 16 ký tự nhưng chiếm 21 byte, vì mỗi chữ có dấu chiếm 2 hoặc 3 byte. `len()` luôn trả về số byte — vì đó là thông tin rẻ để biết. Muốn đếm ký tự, bạn phải duyệt qua chuỗi bằng `chars().count()`, và chi phí O(n) đó hiện rõ trong code.

**Entry API.** Đếm tần suất từ là bài tập kinh điển, và cách viết ngây thơ là:

```rust
if dem.contains_key(tu) {
    *dem.get_mut(tu).unwrap() += 1;
} else {
    dem.insert(tu, 1);
}
```

Đoạn code này băm khóa `tu` hai đến ba lần. Entry API làm điều tương tự chỉ với một lần băm:

```rust
*dem.entry(tu).or_insert(0) += 1;
```

`entry(tu)` tìm "chỗ" của khóa trong bảng — có thể đã có giá trị, có thể còn trống. `or_insert(0)` điền giá trị 0 nếu còn trống, rồi trả về tham chiếu độc quyền tới giá trị. `+= 1` tăng nó lên. Một dòng, một lần băm, và không có `unwrap()` nào.

Mẫu này dùng được cho nhiều việc hơn là đếm:

```rust
nhom.entry(khach).or_default().push(don);              // gom nhóm: HashMap<&str, Vec<DonHang>>
tong.entry(ngay).and_modify(|t| *t += x).or_insert(x); // có thì cộng dồn, chưa có thì đặt
cache.entry(ma).or_insert_with(|| tinh_toan_nang(ma)); // chỉ tính khi chưa có
```

**`HashMap` không có thứ tự — và đó là cố ý.** Nếu bạn in `dem` trực tiếp, thứ tự các khóa sẽ khác nhau mỗi lần chạy chương trình. Đó không phải lỗi: bộ băm mặc định của Rust (SipHash) dùng một khóa ngẫu nhiên khởi tạo mỗi lần chạy, để chống lại tấn công *HashDoS* — kẻ tấn công gửi hàng loạt khóa được chọn sao cho chúng rơi vào cùng một ô băm, biến tra cứu O(1) thành O(n) và làm treo máy chủ. Năm 2011, kiểu tấn công này đã ảnh hưởng tới PHP, Java, Python và nhiều nền tảng web khác. Rust chọn an toàn làm mặc định.

Khi cần kết quả có thứ tự ổn định — để in báo cáo, để test so sánh output — hãy chuyển sang `BTreeMap`, như ví dụ làm ở dòng `co_thu_tu`.

**`VecDeque` — hàng đợi hai đầu.** `VecDeque` là một bộ đệm vòng: thêm hoặc bớt ở cả hai đầu đều O(1). `pop_front_if` — ổn định từ **Rust 1.93** — lấy phần tử đầu tiên ra chỉ khi nó thỏa điều kiện; nếu không, hàng đợi giữ nguyên.

{{fig:ch08-vong}}

**`BinaryHeap` — hàng đợi ưu tiên.** `BinaryHeap` luôn cho bạn lấy ra phần tử lớn nhất trước. Bọc giá trị trong `Reverse` để đảo thứ tự, và bạn có một min-heap: việc có độ ưu tiên nhỏ nhất (quan trọng nhất) được lấy ra đầu tiên. Đây là cấu trúc nền tảng của bộ lập lịch, thuật toán Dijkstra tìm đường đi ngắn nhất, và mô phỏng sự kiện rời rạc.

### 3. API mới đáng biết

Thư viện chuẩn của Rust liên tục được bổ sung những tiện ích nhỏ, phần lớn đến từ phản hồi của cộng đồng về những đoạn code người ta phải viết đi viết lại.

{{bin:chapter-08/collections_moi}}

{{out:chapter-08/collections_moi}}

| API | Từ | Công dụng |
|---|---|---|
| `Vec::from_fn(n, f)` | 1.100 | Tạo vector `n` phần tử từ một hàm của chỉ số |
| `Vec::push_mut` | 1.95 | `push` và nhận ngay `&mut` tới phần tử vừa thêm |
| `Vec::into_parts` / `from_parts` | 1.99 | Tách hoặc ghép (con trỏ `NonNull`, độ dài, capacity) |
| `VecDeque::pop_back_if` | 1.93 | Lấy phần tử cuối chỉ khi thỏa điều kiện |
| `str::strip_circumfix` | 1.98 | Bỏ cặp tiền tố và hậu tố, trả về `Option` |
| `bool::toggle` | 1.100 | Đảo giá trị tại chỗ |

Vài ghi chú:

- `push_mut` giải quyết một mẫu code khó chịu: thêm phần tử vào vector rồi muốn sửa nó ngay. Trước đây bạn phải viết `v.push(x); let p = v.last_mut().unwrap();` — với một `unwrap()` mà ai cũng biết không bao giờ thất bại nhưng vẫn phải có.
- `into_parts` và `from_parts` dành cho những tình huống nâng cao, như trao quyền sở hữu bộ nhớ qua ranh giới FFI (chương 20). `from_parts` là `unsafe`, vì bạn phải đảm bảo ba giá trị thật sự đến từ một `Vec` cùng kiểu chưa bị giải phóng. Ví dụ có ghi chú `// SAFETY:` giải thích vì sao điều kiện đó được thỏa mãn — một thói quen bắt buộc mà chương 19 sẽ nói kỹ.

## Góc chuyên sâu: `Vec` và `HashMap` trong bộ nhớ

Phần đầu của một `Vec` là ba con số trên stack: con trỏ, sức chứa và độ dài, tổng cộng 24 byte. Các phần tử nằm liền nhau trên heap, theo sau là những ô đã xin nhưng chưa dùng.

Khi `push` và `len == cap`, `Vec` cấp phát một vùng mới lớn hơn, **di chuyển** toàn bộ phần tử sang, và giải phóng vùng cũ. Mọi tham chiếu vào vùng cũ sẽ treo. Đây chính là lý do borrow checker cấm bạn giữ `&v[0]` trong khi gọi `v.push(...)` — lỗi iterator invalidation mà chương 5 đã kể. Bây giờ bạn thấy nó không phải một quy tắc trừu tượng, mà phản ánh đúng những gì xảy ra trong bộ nhớ.

Vài chi tiết thú vị khác:

- `Vec<T>` với `T` là kiểu có kích thước 0 (như `()`) không cấp phát gì cả — Rust biết không cần lưu dữ liệu.
- `clear()` xóa mọi phần tử nhưng **giữ lại capacity**. Đây là mẫu hay cho vòng lặp nóng: tạo một bộ đệm một lần, rồi mỗi vòng `clear()` và dùng lại, thay vì tạo `Vec` mới mỗi vòng. Dịch vụ mạng ở chương 24 dùng kỹ thuật này.
- `shrink_to_fit()` trả lại phần bộ nhớ thừa cho bộ cấp phát, khi bạn biết vector sẽ không lớn thêm.

`HashMap` của Rust dựa trên thiết kế **SwissTable** do Google phát triển cho C++, được cài đặt trong crate `hashbrown` và đưa vào thư viện chuẩn từ 2019. Bảng được chia thành các nhóm 16 ô; mỗi ô có một byte "điều khiển" chứa 7 bit của giá trị băm. Khi tìm kiếm, CPU so sánh cả 16 byte điều khiển cùng lúc bằng một lệnh SIMD, loại bỏ gần như mọi ô không khớp trước khi phải so sánh khóa thật. Kết quả là một trong những bảng băm nhanh nhất hiện có.

{{fig:ch08-swiss}}

Khi bạn chắc chắn khóa không đến từ người dùng không tin cậy — ví dụ khóa là ID nội bộ do chính hệ thống sinh ra — bạn có thể đổi SipHash sang một bộ băm nhanh hơn như `foldhash` hoặc `rustc-hash` (bộ băm mà chính trình biên dịch Rust dùng), và thường nhanh hơn đáng kể.

:::thuc-te Vì sao không đổi ngay sang bộ băm nhanh cho mọi nơi?
Nhóm Minh từng định thay SipHash trong toàn bộ dịch vụ. Chị Lan hỏi: "Khóa này từ đâu ra?". Mã giao dịch do hệ thống sinh thì đổi được. Nhưng số thẻ và tên miền là do người ngoài gửi vào, và chỉ cần một bảng băm dùng khóa từ bên ngoài với bộ băm đoán được, kẻ tấn công có thể làm treo cả dịch vụ bằng vài nghìn yêu cầu nhỏ. Quy tắc của nhóm từ đó: mặc định giữ SipHash, mỗi chỗ đổi phải có comment nói rõ nguồn gốc của khóa.
:::

## Lỗi thường gặp

- **`v.remove(0)` trong vòng lặp.** Mỗi lần xóa phần tử đầu, toàn bộ phần còn lại phải dịch sang trái — O(n) mỗi lần, O(n²) cả vòng lặp. Dùng `VecDeque::pop_front`, hoặc đảo ngược vector rồi `pop()` từ cuối.
- **Giữ tham chiếu vào `Vec` rồi `push`.** Lỗi biên dịch. Lưu chỉ số thay vì tham chiếu.
- **Tìm kiếm tuyến tính trong `Vec` lớn.** `v.iter().find(...)` hay `v.contains(...)` là O(n). Nếu tìm kiếm nhiều lần, chuyển sang `HashMap`/`HashSet`, hoặc sắp xếp rồi dùng `binary_search`.
- **Lấy chuỗi con bằng chỉ số byte trên tiếng Việt.** Panic khi cắt ngang ký tự. Dùng `chars()` hoặc `char_indices()`.
- **Dựa vào thứ tự duyệt của `HashMap` trong test.** Test sẽ lúc qua lúc trượt. Sắp xếp kết quả hoặc dùng `BTreeMap`.

## Bài tập

1. Viết một LRU cache đơn giản (giữ tối đa N phần tử, loại phần tử lâu không dùng nhất) bằng `HashMap` kết hợp `VecDeque`. Thao tác nào của bạn là O(n)? Chương 24 sẽ cho thấy cách làm nó thành O(1).
2. Dùng `BTreeMap<NgayThang, Vec<DonHang>>` và phương thức `range` để đếm số đơn hàng trong một khoảng ngày.
3. Cài thuật toán Dijkstra trên đồ thị 6 đỉnh bằng `BinaryHeap<Reverse<(u32, usize)>>`.
4. Đo thời gian `push` 10 triệu phần tử vào `Vec` có và không có `with_capacity` (nhớ dùng `--release`).
5. Viết lại bài toán đối soát của Vy: cho hai `Vec<GiaoDich>` 200 nghìn phần tử, tìm những giao dịch có trong danh sách này mà không có trong danh sách kia. So sánh cách duyệt lồng nhau với cách dùng `HashSet`.

## Lời giải tham khảo

{{bin:chapter-08/loi_giai_ch08}}

{{out:chapter-08/loi_giai_ch08}}

- **Bài 1.** Với `VecDeque` giữ thứ tự sử dụng, mỗi lần *đọc* phải tìm vị trí của khóa trong hàng để đưa lên đầu: đó là thao tác O(n). Cách làm O(1) ở chương 24 thay hàng đợi bằng danh sách liên kết qua chỉ số.
- **Bài 2.** Tuple `(năm, tháng, ngày)` so sánh từ trái sang phải, nên tự có thứ tự thời gian đúng.
- **Bài 3.** `Reverse` biến max-heap thành min-heap. Một đỉnh có thể nằm trong hàng đợi nhiều lần; lần đầu tiên được lấy ra là lần ngắn nhất, các lần sau bị bỏ qua.
- **Bài 4.** Chênh lệch thật thường nhỏ hơn bạn đoán, vì chỉ có khoảng hai mươi lần cấp phát lại cho mười triệu phần tử. Lợi ích lớn của `with_capacity` nằm ở những vòng lặp tạo *rất nhiều* vector nhỏ.
- **Bài 5.** Đây chính là lỗi của bản Python. Dữ liệu lớn gấp mười thì cách lồng nhau chậm gấp một trăm, còn bảng băm chỉ chậm gấp mười.

## Tóm tắt

- `Vec` là lựa chọn mặc định; `VecDeque` cho hàng đợi hai đầu; `HashMap` cho tra cứu theo khóa; `BTreeMap` khi cần thứ tự; `BinaryHeap` cho hàng đợi ưu tiên.
- `with_capacity` tránh cấp phát lại; `clear()` giữ capacity để dùng lại bộ đệm.
- Entry API cập nhật bảng băm chỉ với một lần băm. `HashMap` mặc định chống HashDoS nên không có thứ tự ổn định.
- Các API mới từ 1.93 đến 1.100 — `from_fn`, `push_mut`, `pop_*_if`, `into_parts`, `strip_circumfix`, `toggle` — loại bỏ nhiều đoạn code thủ công.
- Chọn đúng cấu trúc dữ liệu thường quan trọng hơn chọn đúng ngôn ngữ.

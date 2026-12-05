---
chapter: 8
title: "Collections: Vec, String, HashMap và những người bạn"
part: 2
code: code/chapter-08
---

# Chương 8. Collections: Vec, String, HashMap và những người bạn

## Mục tiêu
- Chọn đúng cấu trúc dữ liệu: `Vec`, `VecDeque`, `HashMap`, `BTreeMap`, `HashSet`, `BinaryHeap`.
- Hiểu cách `Vec` và `String` nằm trong bộ nhớ, capacity và cấp phát lại.
- Dùng entry API, các API mới 1.93–1.100.

## Câu chuyện
Phần lớn vấn đề hiệu năng thực tế không đến từ thuật toán phức tạp mà từ cấu trúc dữ liệu chọn sai: tìm tuyến tính trong `Vec` một triệu phần tử, `remove(0)` liên tục trên `Vec` (O(n) mỗi lần), cấp phát lại liên tục vì không `with_capacity`. Rust không làm hộ bạn những lựa chọn này, nhưng làm chi phí hiện rõ trong tên hàm và tài liệu.

## Kiến thức

### 1. Bảng chọn nhanh
| Nhu cầu | Dùng | Ghi chú |
|---|---|---|
| Danh sách, thêm/bớt ở cuối | `Vec<T>` | Mặc định cho 90% trường hợp |
| Hàng đợi, thêm/bớt hai đầu | `VecDeque<T>` | Bộ đệm vòng |
| Tra cứu theo khóa | `HashMap<K, V>` | O(1) trung bình, không thứ tự |
| Tra cứu + duyệt theo thứ tự khóa, truy vấn khoảng | `BTreeMap<K, V>` | O(log n), kết quả ổn định |
| Tập hợp | `HashSet<T>` / `BTreeSet<T>` | |
| Lấy phần tử ưu tiên cao nhất | `BinaryHeap<T>` | max-heap; `Reverse` cho min-heap |
| Danh sách liên kết | `LinkedList<T>` | Hiếm khi là lựa chọn đúng vì kém thân thiện cache |

### 2. Ví dụ tổng hợp

{{bin:chapter-08/collections}}

{{out:chapter-08/collections}}

- `Vec::with_capacity(4)` cấp phát trước; `extend` 4 phần tử không phải cấp phát lại. Khi vượt capacity, `Vec` thường **nhân đôi** dung lượng → chi phí trung bình mỗi `push` là O(1).
- `String` là `Vec<u8>` có bảo đảm UTF-8. "Hà Nội - Sài Gòn" có 16 ký tự nhưng 21 byte.
- `entry(tu).or_insert(0)` lấy chỗ cho khóa (tạo nếu chưa có) chỉ với **một** lần băm — so với `if contains_key { get_mut } else { insert }` băm ba lần.
- `HashMap` duyệt theo thứ tự ngẫu nhiên (bộ băm mặc định SipHash có khóa ngẫu nhiên mỗi lần chạy để chống tấn công HashDoS). Cần output ổn định → `BTreeMap`.
- `pop_front_if` (**Rust 1.93**) lấy phần tử đầu chỉ khi thỏa điều kiện.
- `BinaryHeap` + `Reverse` là hàng đợi ưu tiên nhỏ-nhất-trước, dùng cho lập lịch, Dijkstra.

### 3. API mới đáng biết

{{bin:chapter-08/collections_moi}}

{{out:chapter-08/collections_moi}}

| API | Từ | Công dụng |
|---|---|---|
| `Vec::from_fn(n, f)` | 1.100 | Tạo vector từ hàm của chỉ số |
| `Vec::push_mut` | 1.95 | `push` và nhận `&mut` tới phần tử vừa thêm — khỏi `last_mut().unwrap()` |
| `Vec::into_parts` / `from_parts` | 1.99 | Tách/ghép (con trỏ `NonNull`, len, cap) — dùng khi trao bộ nhớ qua FFI |
| `VecDeque::pop_back_if`, `retain_back` | 1.93, 1.99 | Lấy/giữ có điều kiện ở cuối hàng đợi |
| `str::strip_circumfix` | 1.98 | Bỏ cặp tiền tố + hậu tố, trả `Option` |
| `bool::toggle` | 1.100 | Đảo giá trị tại chỗ |

## Góc chuyên sâu: Vec trong bộ nhớ
```text
stack:  [ ptr | cap | len ]   24 byte
heap:   [ e0 | e1 | e2 | ... | (cap - len ô chưa dùng) ]
```
- `push` khi `len == cap` → cấp phát vùng mới lớn hơn, **di chuyển** toàn bộ phần tử, giải phóng vùng cũ. Mọi tham chiếu vào vùng cũ sẽ treo — chính là lý do borrow checker cấm giữ `&v[0]` trong khi `push` (chương 5).
- `Vec<T>` với `T` là kiểu kích thước 0 không cấp phát gì.
- `shrink_to_fit` trả lại phần dư; `clear` giữ capacity để dùng lại — mẫu hay cho vòng lặp nóng: tạo buffer một lần, `clear` mỗi vòng.

`HashMap` của Rust dựa trên SwissTable (crate `hashbrown`): mảng các nhóm 16 ô, mỗi ô có 1 byte điều khiển chứa 7 bit băm; tìm kiếm so sánh 16 byte điều khiển cùng lúc bằng SIMD. Khi không cần chống HashDoS (khóa không đến từ người dùng), có thể đổi bộ băm nhanh hơn như `foldhash` hoặc `rustc-hash`.

## Lỗi thường gặp
- `v.remove(0)` trong vòng lặp → O(n²). Dùng `VecDeque::pop_front` hoặc duyệt ngược.
- Giữ tham chiếu vào `Vec` rồi `push` → lỗi biên dịch; lưu chỉ số thay vì tham chiếu.
- Lấy chuỗi con bằng chỉ số byte trên chuỗi có dấu → panic. Dùng `chars()`.
- Dùng `HashMap` rồi ngạc nhiên vì test lúc pass lúc fail do thứ tự duyệt khác nhau.

## Bài tập
1. Viết LRU cache đơn giản bằng `HashMap` + `VecDeque`; sau đó đọc chương 24 để xem bản không O(n).
2. Dùng `BTreeMap::range` để đếm số đơn hàng trong một khoảng ngày.
3. Cài Dijkstra trên đồ thị 6 đỉnh bằng `BinaryHeap<Reverse<(u32, usize)>>`.
4. Đo thời gian `push` 10 triệu phần tử có và không có `with_capacity`.

## Tóm tắt
- `Vec` là lựa chọn mặc định; `VecDeque` cho hàng đợi; `HashMap` cho tra cứu; `BTreeMap` khi cần thứ tự.
- Entry API tránh băm lặp; capacity tránh cấp phát lại.
- Nhiều API tiện lợi mới (1.93–1.100) giảm code thủ công: `from_fn`, `push_mut`, `pop_*_if`, `into_parts`.

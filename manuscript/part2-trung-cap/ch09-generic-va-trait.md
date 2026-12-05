---
chapter: 9
title: "Generic và trait"
part: 2
code: code/chapter-09
---

# Chương 9. Generic và trait

## Mục tiêu
- Viết hàm, struct generic với **trait bound**.
- Định nghĩa trait, phương thức mặc định; cài trait cho kiểu của mình và kiểu chuẩn.
- Hiểu monomorphization và sự khác nhau giữa `impl Trait`, `T: Trait`, `dyn Trait`.

## Câu chuyện
Rust không có kế thừa lớp. Thay vào đó là **trait**: một tập hành vi mà kiểu nào cũng có thể cài, kể cả kiểu bạn không viết ra (trong giới hạn của *orphan rule*). Nếu bạn từng thấy cây kế thừa Java sâu 7 tầng với `AbstractBaseManagerFactoryImpl`, bạn sẽ hiểu vì sao các ngôn ngữ mới (Go, Rust, Swift) đều chọn hướng "hợp thành + interface" thay vì kế thừa.

## Kiến thức

### 1. Ví dụ

{{bin:chapter-09/generic_trait}}

{{out:chapter-09/generic_trait}}

### 2. Trait
- `trait HinhHoc { fn dien_tich(&self) -> f64; fn ten(&self) -> String { ... } }` — phương thức không có thân phải cài; có thân là **mặc định**, kiểu có thể ghi đè (`Vuong` ghi đè `ten`, `Tron` dùng mặc định "hinh").
- Trait chuẩn quan trọng: `Debug`, `Display`, `Clone`, `Copy`, `PartialEq/Eq`, `PartialOrd/Ord`, `Hash`, `Default`, `From/Into`, `Iterator`, `Drop`, `Add/Sub/...` (nạp chồng toán tử).
- **Orphan rule**: chỉ được `impl Trait for Kieu` khi trait *hoặc* kiểu thuộc crate của bạn. Tránh hai crate cùng cài một trait cho một kiểu và xung đột.

### 3. Generic và trait bound
- `fn lon_nhat<T: PartialOrd + Copy>(xs: &[T]) -> Option<T>` hoạt động cho `i32`, `f64`, `char`... nhưng chỉ những kiểu so sánh và sao chép được. Thiếu bound → lỗi biên dịch *tại định nghĩa hàm*, không phải tại chỗ gọi (khác template C++).
- Bound dài thì dùng `where`:
  ```rust
  fn in_bang<K, V>(m: &HashMap<K, V>) where K: Display + Ord, V: Debug { ... }
  ```
- `impl<T: Add<Output = T>> Add for Vec2<T>`: cài `+` cho `Vec2<T>` **khi và chỉ khi** `T` cộng được. `Vec2<i32>` và `Vec2<f64>` đều có `+`; `Vec2<String>` thì không (vì `String + String` không phải `Add<Output = String>` theo cách đó).
- `impl<T: Display> Vec2<T> { fn in_dep ... }` — phương thức chỉ tồn tại khi `T: Display`. Gọi là *impl có điều kiện*.

### 4. Ba cách viết "thứ gì đó cài trait X"
| Cách viết | Cơ chế | Khi nào |
|---|---|---|
| `fn f<T: HinhHoc>(x: &T)` | Static dispatch, sinh một bản hàm cho mỗi `T` | Hiệu năng, kiểu biết lúc biên dịch |
| `fn f(x: &impl HinhHoc)` | Giống trên, viết gọn | Như trên, khi không cần đặt tên `T` |
| `fn f(x: &dyn HinhHoc)` | Dynamic dispatch qua vtable | Danh sách nhiều kiểu khác nhau, giảm kích thước binary |
| `fn f() -> impl Iterator<Item=u32>` | Trả kiểu cụ thể nhưng giấu tên | Trả iterator/closure mà không phải viết kiểu dài |

`tong_dien_tich(&[&v, &t])` nhận `&[&dyn HinhHoc]` vì mảng phải đồng nhất kiểu — `Vuong` và `Tron` khác kiểu, chỉ chung trait. Chương 17 đi sâu `dyn`.

## Góc chuyên sâu: monomorphization
Khi bạn gọi `lon_nhat(&[3, 9, 2])` và `lon_nhat(&[1.5, -2.0])`, trình biên dịch sinh **hai hàm riêng** `lon_nhat::<i32>` và `lon_nhat::<f64>`, mỗi hàm được tối ưu riêng như viết tay. Không có boxing, không có kiểm tra kiểu lúc chạy — khác generic Java (type erasure, phải đóng hộp `Integer`).

Cái giá: mỗi kiểu một bản → binary lớn hơn và biên dịch lâu hơn. Mẹo trong thư viện lớn: hàm generic mỏng gọi một hàm không generic làm phần việc nặng:
```rust
pub fn doc_file<P: AsRef<Path>>(p: P) -> io::Result<String> {
    fn trong(p: &Path) -> io::Result<String> { /* phần lớn code ở đây, chỉ một bản */ }
    trong(p.as_ref())
}
```
Thư viện chuẩn dùng mẫu này rất nhiều.

## Lỗi thường gặp
- Thiếu bound: `binary operation > cannot be applied to type T` → thêm `T: PartialOrd`.
- Muốn cài `Display` cho `Vec<MyType>` → vi phạm orphan rule. Bọc trong newtype `struct DanhSach(Vec<MyType>)` (chương 17).
- Trả `impl Trait` từ hai nhánh `if` có kiểu cụ thể khác nhau → lỗi; dùng `Box<dyn Trait>` hoặc enum.
- Lạm dụng generic cho mọi thứ khiến thời gian biên dịch tăng vọt.

## Bài tập
1. Thêm `struct TamGiac { a: f64, b: f64, c: f64 }` cài `HinhHoc` (công thức Heron).
2. Viết `fn tong<T: std::iter::Sum<T> + Copy>(xs: &[T]) -> T`.
3. Cài `Mul<f64>` cho `Vec2<f64>` (nhân vô hướng) và `Neg`.
4. Viết trait `MoTa` có phương thức mặc định `fn mo_ta(&self) -> String` dựa trên `Debug`, rồi cài cho mọi `T: Debug` bằng một dòng (blanket impl — gợi ý ở chương 17).

## Tóm tắt
- Trait định nghĩa hành vi chung; generic + trait bound viết code một lần cho nhiều kiểu.
- Generic được monomorphize: nhanh như viết tay, đổi lại binary lớn hơn.
- `impl Trait` cho gọn, `dyn Trait` khi cần đa hình lúc chạy.

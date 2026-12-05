//! Generic + trait: viet mot lan, chay cho nhieu kieu, khong ton chi phi luc chay (monomorphization).

use std::fmt::Display;
use std::ops::Add;

trait HinhHoc {
    fn dien_tich(&self) -> f64;
    fn ten(&self) -> String {
        // phuong thuc mac dinh
        String::from("hinh")
    }
}

struct Vuong(f64);
struct Tron(f64);

impl HinhHoc for Vuong {
    fn dien_tich(&self) -> f64 {
        self.0 * self.0
    }
    fn ten(&self) -> String {
        format!("vuong canh {}", self.0)
    }
}
impl HinhHoc for Tron {
    fn dien_tich(&self) -> f64 {
        std::f64::consts::PI * self.0 * self.0
    }
}

// Rang buoc trait (trait bound): T phai so sanh duoc va sao chep duoc
fn lon_nhat<T: PartialOrd + Copy>(xs: &[T]) -> Option<T> {
    let mut it = xs.iter().copied();
    let dau = it.next()?;
    Some(it.fold(dau, |m, x| if x > m { x } else { m }))
}

// Generic struct + impl co dieu kien
#[derive(Debug, Clone, Copy, PartialEq)]
struct Vec2<T> {
    x: T,
    y: T,
}
impl<T: Add<Output = T>> Add for Vec2<T> {
    type Output = Vec2<T>;
    fn add(self, o: Self) -> Self {
        Vec2 { x: self.x + o.x, y: self.y + o.y }
    }
}
impl<T: Display> Vec2<T> {
    fn in_dep(&self) -> String {
        format!("<{}, {}>", self.x, self.y)
    }
}

// impl Trait o vi tri tham so va gia tri tra ve
fn tong_dien_tich(hinh: &[&dyn HinhHoc]) -> f64 {
    hinh.iter().map(|h| h.dien_tich()).sum()
}
fn day_chan(n: u32) -> impl Iterator<Item = u32> {
    (0..n).filter(|x| x % 2 == 0)
}

fn main() {
    println!("max i32 = {:?}", lon_nhat(&[3, 9, 2]));
    println!("max f64 = {:?}", lon_nhat(&[1.5, -2.0]));
    println!("max char = {:?}", lon_nhat(&['r', 'u', 's', 't']));
    println!("rong = {:?}", lon_nhat::<u8>(&[]));

    let a = Vec2 { x: 1, y: 2 } + Vec2 { x: 10, y: 20 };
    let b = Vec2 { x: 0.5, y: 0.25 } + Vec2 { x: 0.5, y: 0.75 };
    println!("{} {}", a.in_dep(), b.in_dep());

    let v = Vuong(2.0);
    let t = Tron(1.0);
    println!("{} / {} -> tong {:.3}", v.ten(), t.ten(), tong_dien_tich(&[&v, &t]));
    println!("so chan: {:?}", day_chan(10).collect::<Vec<_>>());
}

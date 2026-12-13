//! Loi giai chuong 11.
use std::collections::BTreeMap;
use std::num::ParseIntError;

// Bai 2
struct Fibonacci {
    a: u64,
    b: u64,
}

impl Iterator for Fibonacci {
    type Item = u64;
    fn next(&mut self) -> Option<u64> {
        let kq = self.a;
        (self.a, self.b) = (self.b, self.a + self.b);
        Some(kq)
    }
}

// Bai 3
fn ap_dung_nhieu(fs: &[&dyn Fn(i32) -> i32], x: i32) -> i32 {
    fs.iter().fold(x, |acc, f| f(acc))
}

// Bai 5: gap dong loi dau tien la dung
fn doc_so_tien(dong: &[&str]) -> Result<Vec<u64>, ParseIntError> {
    dong.iter().map(|s| s.trim().parse::<u64>()).collect()
}

fn main() {
    let don = [("An", 120), ("Binh", 80), ("An", 30), ("Chi", 350)];
    let theo_khach = don.iter().fold(BTreeMap::new(), |mut m, &(khach, tien)| {
        *m.entry(khach).or_insert(0u32) += tien;
        m
    });
    println!("bai 1: {theo_khach:?}");

    let tong: u64 = Fibonacci { a: 0, b: 1 }.filter(|x| x.is_multiple_of(2)).take(20).sum();
    println!("bai 2: {tong}");

    let thue = 10;
    println!("bai 3: {}", ap_dung_nhieu(&[&i32::abs, &|x| x * 2, &|x| x + thue], -7));

    let xs = [1, 3, 3, 8];
    let tang = xs.windows(2).all(|w| w[0] <= w[1]);
    assert_eq!(tang, xs.is_sorted());
    println!("bai 4: {tang}");

    println!("bai 5: {:?}", doc_so_tien(&["100", " 250 "]));
    println!("bai 5: {:?}", doc_so_tien(&["100", "2x0", "y"]));
}

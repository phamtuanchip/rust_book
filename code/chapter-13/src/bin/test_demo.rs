//! Bin nho dung thu vien da duoc kiem thu. Chay test bang: cargo test -p chapter-13

use chapter_13::{chia_phan, mat_khau_manh, trung_vi};

fn main() {
    println!("trung vi = {:?}", trung_vi(&mut [7.0, 1.0, 4.0, 10.0]));
    println!("chia 100 cho 7 = {:?}", chia_phan(100, 7));
    for mk in ["abc", "Matkhau2026"] {
        println!("{mk}: {}", if mat_khau_manh(mk) { "manh" } else { "yeu" });
    }
}

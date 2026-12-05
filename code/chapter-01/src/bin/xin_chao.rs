//! Chuong trinh Rust dau tien: in loi chao, dung macro, bien bat bien va mot vong lap.

fn main() {
    let ten = "Rust";
    println!("Xin chao, {ten}!");

    let ngon_ngu = ["C", "C++", "Go", "Rust"];
    for (i, nn) in ngon_ngu.iter().enumerate() {
        println!("{}. {nn}", i + 1);
    }

    // Moi bien mac dinh bat bien; muon doi phai khai bao `mut`.
    let mut tong = 0;
    for x in 1..=10 {
        tong += x;
    }
    println!("Tong 1..=10 = {tong}");
}

//! Loi giai chuong 2: dem tu khong can thu vien ngoai (bai 1) va do thoi gian vong lap (bai 4).
use std::hint::black_box;
use std::time::Instant;

fn dem_tu(s: &str) -> usize {
    s.split_whitespace().count()
}

fn tong_den(n: u64) -> u64 {
    let mut tong = 0u64;
    for i in 1..=n {
        tong = tong.wrapping_add(i);
    }
    tong
}

fn main() {
    let cau = "  Rust   là một\tngôn ngữ\nhệ thống ";
    println!("so tu: {}", dem_tu(cau));
    assert_eq!(dem_tu(""), 0);

    let bat_dau = Instant::now();
    let kq = tong_den(black_box(1_000_000_000)); // che gia tri n khoi trinh toi uu
    let giay = bat_dau.elapsed().as_secs_f64();
    assert_eq!(kq, 500_000_000_500_000_000);
    println!("tong = {kq}, {}", if giay < 0.01 { "gan nhu tuc thi".into() } else { format!("{giay:.2} giay") });
    println!("ban debug: {}", cfg!(debug_assertions));
}

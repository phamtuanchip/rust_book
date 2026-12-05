//! Kieu "never" `!` (on dinh tu Rust 1.100): kieu cua bieu thuc khong bao gio tra ve.
//! `Result<T, !>` noi voi trinh bien dich "khong the loi"; `Infallible` nay la ten khac cua `!`.

use std::convert::Infallible;

fn tu_choi(ly_do: &str) -> ! {
    eprintln!("dung chuong trinh: {ly_do}");
    std::process::exit(2)
}

// Bo phan tich khong bao gio that bai: kieu loi la `!`
fn tach_tu(s: &str) -> Result<Vec<&str>, !> {
    Ok(s.split_whitespace().collect())
}

fn main() {
    // Match chi can nhanh Ok: nhanh Err voi kieu `!` khong the xay ra.
    let Ok(tu) = tach_tu("an toan  nhanh   dong thoi");
    println!("{tu:?}");

    // `!` ep ve moi kieu -> dung duoc trong nhanh cua bieu thuc
    let n: u32 = match "17".parse() {
        Ok(n) => n,
        Err(_) => tu_choi("khong doc duoc so"),
    };
    println!("n = {n}");

    // Infallible chinh la `!`
    let x: Result<u8, Infallible> = Ok(5);
    let Ok(v) = x;
    println!("v = {v}, cung kieu? {}", std::any::type_name::<Infallible>() == std::any::type_name::<!>());
}

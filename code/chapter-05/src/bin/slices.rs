//! Slice: tham chieu toi mot doan lien tuc (&[T], &str) - con tro + do dai, khong sao chep.

fn tu_dau_tien(s: &str) -> &str {
    s.split_whitespace().next().unwrap_or("")
}

fn tong(xs: &[i32]) -> i32 {
    xs.iter().sum()
}

fn main() {
    let cau = String::from("ownership borrowing lifetime");
    let tu = tu_dau_tien(&cau);
    println!("tu dau: {tu}");

    let mang = [1, 2, 3, 4, 5, 6];
    println!("tong ca mang = {}, tong [1..4] = {}", tong(&mang), tong(&mang[1..4]));

    // Chia slice an toan, khong chong lan
    let (trai, phai) = mang.split_at(2);
    println!("trai {trai:?} phai {phai:?}");

    // Cua so truot co kich thuoc co dinh (Rust 1.94: array_windows tra ve &[T; N])
    for [a, b, c] in mang.array_windows::<3>() {
        print!("({a},{b},{c}) ");
    }
    println!();

    // Slice -> tham chieu mang co dinh (Rust 1.93: as_array)
    let dau: Option<&[i32; 6]> = mang[..].as_array();
    println!("as_array: {dau:?}");

    // Cat tien to/hau to (Rust 1.100: trim_prefix/trim_suffix khong bao loi neu khong khop)
    let file = "bao_cao.final.pdf";
    println!("{}", file.trim_suffix(".pdf").trim_prefix("bao_"));
}

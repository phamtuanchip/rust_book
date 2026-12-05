//! macro_rules! (macro khai bao), cfg_select! (Rust 1.95) va derive macro tu viet.

use chapter_18_derive::MoTa;

// 1. Macro co lap lai: tao HashMap kieu literal
macro_rules! ban_do {
    ($($k:expr => $v:expr),* $(,)?) => {{
        let mut m = std::collections::BTreeMap::new();
        $( m.insert($k, $v); )*
        m
    }};
}

// 2. Macro sinh code: tao nhieu ham kiem tra cung mau
macro_rules! kiem_tra_khoang {
    ($($ten:ident: $lo:literal..=$hi:literal),*) => {
        $( fn $ten(x: i32) -> bool { ($lo..=$hi).contains(&x) } )*
    };
}
kiem_tra_khoang!(la_gio: 0..=23, la_phut: 0..=59);

// 3. Macro de quy dem so doi so luc bien dich
macro_rules! dem {
    () => { 0usize };
    ($dau:tt $($con:tt)*) => { 1usize + dem!($($con)*) };
}

// 4. Derive macro thu tuc (crate chapter-18-derive)
#[derive(MoTa)]
#[allow(dead_code)] // cac truong chi de minh hoa macro
struct NguoiDung {
    id: u64,
    ten: String,
    email: String,
}

fn main() {
    let m = ban_do! { "vi" => "Xin chao", "en" => "Hello", };
    println!("{m:?}");
    println!("10h hop le? {} | 75 phut hop le? {}", la_gio(10), la_phut(75));
    println!("dem!(a b c d) = {}", dem!(a b c d));
    println!("derive: {} ({} truong)", NguoiDung::mo_ta(), NguoiDung::SO_TRUONG);

    // cfg_select! (1.95): chon nhanh theo cau hinh bien dich, nhu match cho #[cfg]
    let nen_tang = cfg_select! {
        windows => "Windows",
        target_os = "linux" => "Linux",
        target_os = "macos" => "macOS",
        _ => "khac",
    };
    println!("bien dich cho: {nen_tang}");
}

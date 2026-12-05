//! Bin dung thu vien cung goi: `use chapter_12::...` nhu mot crate ben ngoai.

use chapter_12::kho::ton_kho::TonKho;
use chapter_12::{PHIEN_BAN, SanPham};

fn main() {
    println!("API v{PHIEN_BAN}");
    let mut kho = TonKho::default();
    kho.nhap(SanPham::moi("ban phim co", 1200).unwrap(), 3);
    kho.nhap(SanPham::moi("chuot khong day", 450).unwrap(), 10);
    kho.nhap(SanPham::moi("ban phim co", 1200).unwrap(), 2);
    println!("gia 0 -> {:?}", SanPham::moi("qua tang", 0).map(|s| s.ten));
    for (sku, n) in kho.liet_ke() {
        println!("{sku:<16} {n}");
    }
    println!("tong gia tri: {}", kho.gia_tri());
    // chapter_12::noi_bo::chuan_hoa("x"); // LOI E0603: module `noi_bo` la private
}

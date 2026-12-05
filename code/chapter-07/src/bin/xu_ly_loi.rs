//! Xu ly loi bang Result + toan tu `?`, kieu loi tu dinh nghia, chuyen doi loi bang From.

use std::fmt;
use std::num::ParseIntError;

#[derive(Debug)]
enum LoiCauHinh {
    ThieuKhoa(&'static str),
    SaiSo { khoa: &'static str, nguon: ParseIntError },
    NgoaiKhoang { khoa: &'static str, gia_tri: u32 },
}

impl fmt::Display for LoiCauHinh {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            LoiCauHinh::ThieuKhoa(k) => write!(f, "thieu khoa '{k}'"),
            LoiCauHinh::SaiSo { khoa, nguon } => write!(f, "'{khoa}' khong phai so: {nguon}"),
            LoiCauHinh::NgoaiKhoang { khoa, gia_tri } => write!(f, "'{khoa}' = {gia_tri} ngoai khoang cho phep"),
        }
    }
}

impl std::error::Error for LoiCauHinh {}

#[derive(Debug)]
struct CauHinh {
    luong: u32,
    cong: u32,
}

fn doc_so(dong: &str, khoa: &'static str) -> Result<u32, LoiCauHinh> {
    let gia_tri = dong
        .lines()
        .find_map(|l| l.strip_prefix(khoa)?.strip_prefix('='))
        .ok_or(LoiCauHinh::ThieuKhoa(khoa))?; // Option -> Result, roi `?`
    gia_tri.trim().parse().map_err(|e| LoiCauHinh::SaiSo { khoa, nguon: e })
}

fn doc_cau_hinh(van_ban: &str) -> Result<CauHinh, LoiCauHinh> {
    let luong = doc_so(van_ban, "luong")?;
    let cong = doc_so(van_ban, "cong")?;
    if !(1..=65535).contains(&cong) {
        return Err(LoiCauHinh::NgoaiKhoang { khoa: "cong", gia_tri: cong });
    }
    Ok(CauHinh { luong, cong })
}

// main co the tra Result: loi se duoc in ra va ma thoat != 0
fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mau = ["luong=8\ncong=8080", "luong=8", "luong=tam\ncong=1", "luong=1\ncong=70000"];
    for m in mau {
        match doc_cau_hinh(m) {
            Ok(ch) => println!("OK  {ch:?}"),
            Err(e) => println!("LOI {e}"),
        }
    }
    // `?` voi Box<dyn Error>: moi loi implement Error deu tu chuyen doi duoc
    let ch = doc_cau_hinh("luong=4\ncong=443")?;
    println!("dung cau hinh: {} luong, cong {}", ch.luong, ch.cong);
    Ok(())
}

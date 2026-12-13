//! Loi giai chuong 7: gan ngu canh cho loi chi bang thu vien chuan (bai 2) va Result<T, !> (bai 3).
use std::error::Error;
use std::fmt;

#[derive(Debug)]
struct LoiCoNguCanh {
    viec: String,
    nguon: Box<dyn Error>,
}

impl fmt::Display for LoiCoNguCanh {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.viec)
    }
}

impl Error for LoiCoNguCanh {
    fn source(&self) -> Option<&(dyn Error + 'static)> {
        Some(&*self.nguon)
    }
}

// Ban thu nho cua anyhow::Context
trait NguCanh<T> {
    fn ngu_canh(self, viec: impl Into<String>) -> Result<T, LoiCoNguCanh>;
}

impl<T, E: Error + 'static> NguCanh<T> for Result<T, E> {
    fn ngu_canh(self, viec: impl Into<String>) -> Result<T, LoiCoNguCanh> {
        self.map_err(|e| LoiCoNguCanh { viec: viec.into(), nguon: Box::new(e) })
    }
}

fn doc_cong(duong_dan: &str) -> Result<u16, LoiCoNguCanh> {
    let noi_dung = std::fs::read_to_string(duong_dan).ngu_canh(format!("doc file {duong_dan}"))?;
    noi_dung.trim().parse().ngu_canh(format!("doi '{}' thanh so cong", noi_dung.trim()))
}

fn in_chuoi_loi(e: &dyn Error) {
    println!("loi: {e}");
    let mut nguon = e.source();
    while let Some(n) = nguon {
        println!("  vi: {n}");
        nguon = n.source();
    }
}

// Bai 3: khong the loi, nen nguoi goi khong can nhanh Err
fn chuan_hoa(s: &str) -> Result<String, !> {
    Ok(s.split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase())
}

fn main() -> Result<(), Box<dyn Error>> {
    let tam = std::env::temp_dir().join(format!("loi_giai_ch07_{}.txt", std::process::id()));
    std::fs::write(&tam, "abc\n")?;
    let kq = doc_cong(&tam.to_string_lossy());
    std::fs::remove_file(&tam)?;

    let e = kq.expect_err("'abc' khong phai la so");
    in_chuoi_loi(&e);

    let Ok(s) = chuan_hoa("  Nguyen   Van  A ");
    println!("{s}");
    Ok(())
}

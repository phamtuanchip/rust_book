//! Loi giai chuong 9: toan tu cho Vec2 (bai 3), blanket impl (bai 4), trait dinh dang ngan hang (bai 5).
use std::fmt::Debug;
use std::ops::{Mul, Neg};

#[derive(Debug, Clone, Copy, PartialEq)]
struct Vec2<T> {
    x: T,
    y: T,
}

impl Mul<f64> for Vec2<f64> {
    type Output = Self;
    fn mul(self, k: f64) -> Self {
        Vec2 { x: self.x * k, y: self.y * k }
    }
}

impl<T: Neg<Output = T>> Neg for Vec2<T> {
    type Output = Self;
    fn neg(self) -> Self {
        Vec2 { x: -self.x, y: -self.y }
    }
}

trait MoTa: Debug {
    fn mo_ta(&self) -> String {
        format!("<<{self:?}>>")
    }
}
impl<T: Debug> MoTa for T {} // mot dong, moi kieu in duoc deu co mo_ta

#[derive(Debug, PartialEq)]
enum LoiPhanTich {
    SaiDoDai { can: usize, co: usize },
    KhongPhaiSo(u8),
}

trait DinhDangNganHang {
    fn ma_bin(&self) -> &str;
    fn do_dai(&self) -> usize;
    fn doc_so_tien(&self, du_lieu: &[u8]) -> Result<u64, LoiPhanTich>;

    // Phan dung chung nam o day, khong nam o lop cha nao ca
    fn kiem_tra_do_dai(&self, du_lieu: &[u8]) -> Result<(), LoiPhanTich> {
        if du_lieu.len() == self.do_dai() {
            Ok(())
        } else {
            Err(LoiPhanTich::SaiDoDai { can: self.do_dai(), co: du_lieu.len() })
        }
    }
}

struct NganHangAscii; // "00250000"
struct NganHangBcd; // moi nua byte la mot chu so: 00 25 00 00

impl DinhDangNganHang for NganHangAscii {
    fn ma_bin(&self) -> &str {
        "970436"
    }
    fn do_dai(&self) -> usize {
        8
    }
    fn doc_so_tien(&self, du_lieu: &[u8]) -> Result<u64, LoiPhanTich> {
        self.kiem_tra_do_dai(du_lieu)?;
        du_lieu.iter().try_fold(0, |tong, &b| match b {
            b'0'..=b'9' => Ok(tong * 10 + u64::from(b - b'0')),
            _ => Err(LoiPhanTich::KhongPhaiSo(b)),
        })
    }
}

impl DinhDangNganHang for NganHangBcd {
    fn ma_bin(&self) -> &str {
        "970418"
    }
    fn do_dai(&self) -> usize {
        4
    }
    fn doc_so_tien(&self, du_lieu: &[u8]) -> Result<u64, LoiPhanTich> {
        self.kiem_tra_do_dai(du_lieu)?;
        du_lieu.iter().try_fold(0, |tong, &b| match (b >> 4, b & 0x0f) {
            (cao @ 0..=9, thap @ 0..=9) => Ok(tong * 100 + u64::from(cao * 10 + thap)),
            _ => Err(LoiPhanTich::KhongPhaiSo(b)),
        })
    }
}

fn main() {
    let v = Vec2 { x: 1.5, y: -2.0 };
    println!("bai 3: {:?} va {:?}", v * 2.0, -v);
    println!("bai 4: {} {}", 42.mo_ta(), "xin chao".mo_ta());

    let ds: [(&dyn DinhDangNganHang, &[u8]); 4] = [
        (&NganHangAscii, b"00250000"),
        (&NganHangBcd, &[0x00, 0x25, 0x00, 0x00]),
        (&NganHangAscii, b"0025x000"),
        (&NganHangBcd, &[0x25]),
    ];
    for (nh, du_lieu) in ds {
        println!("bai 5: {} -> {:?}", nh.ma_bin(), nh.doc_so_tien(du_lieu));
    }
}

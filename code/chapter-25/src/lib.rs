//! Thay the dan (strangler fig) mot module C bang Rust: giu nguyen giao dien C (C ABI) de
//! code C cu goi vao ma khong biet ben trong da la Rust. Mo hinh nay duoc dung khi dua Rust vao
//! nhung codebase C/C++ lon (Android, Firefox, Windows...).
//!
//! Header C tuong ung (co the sinh tu dong bang cbindgen):
//! ```c
//! typedef struct BoDemTu BoDemTu;              // kieu "mo" (opaque)
//! BoDemTu* bo_dem_tao(void);
//! int      bo_dem_them(BoDemTu*, const uint8_t* du_lieu, size_t len);  // 0 = ok, -1 = loi
//! size_t   bo_dem_so_tu(const BoDemTu*);
//! void     bo_dem_huy(BoDemTu*);
//! ```

use std::collections::HashMap;

pub struct BoDemTu {
    dem: HashMap<String, usize>,
}

/// Tao doi tuong tren heap va trao con tro cho C. C phai goi `bo_dem_huy` de giai phong.
#[unsafe(no_mangle)]
pub extern "C" fn bo_dem_tao() -> *mut BoDemTu {
    Box::into_raw(Box::new(BoDemTu { dem: HashMap::new() }))
}

/// # Safety
/// `p` lay tu `bo_dem_tao` va chua bi huy; `du_lieu` tro toi `len` byte hop le.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn bo_dem_them(p: *mut BoDemTu, du_lieu: *const u8, len: usize) -> i32 {
    // Khong de panic vuot qua bien FFI (hanh vi khong xac dinh voi extern "C"): bat lai thanh ma loi.
    std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        if p.is_null() || du_lieu.is_null() {
            return -1;
        }
        // SAFETY: theo hop dong ham o tren.
        let (bd, bytes) = unsafe { (&mut *p, std::slice::from_raw_parts(du_lieu, len)) };
        let Ok(s) = std::str::from_utf8(bytes) else { return -1 }; // C co the gui rac: kiem tra UTF-8
        for tu in s.split_whitespace() {
            *bd.dem.entry(tu.to_lowercase()).or_default() += 1;
        }
        0
    }))
    .unwrap_or(-1)
}

/// # Safety
/// `p` hop le (hoac null -> tra 0).
#[unsafe(no_mangle)]
pub unsafe extern "C" fn bo_dem_so_tu(p: *const BoDemTu) -> usize {
    // SAFETY: theo hop dong ham.
    unsafe { p.as_ref() }.map_or(0, |b| b.dem.len())
}

/// # Safety
/// `p` lay tu `bo_dem_tao`, chi huy mot lan (null thi bo qua).
#[unsafe(no_mangle)]
pub unsafe extern "C" fn bo_dem_huy(p: *mut BoDemTu) {
    if !p.is_null() {
        // SAFETY: lay lai Box tu chinh con tro Box::into_raw da tao -> drop giai phong.
        drop(unsafe { Box::from_raw(p) });
    }
}

/// Bo phan tich goi tin TLV (Type-Length-Value) tu du lieu KHONG tin cay (mang, file).
/// Khong bao gio doc qua bien, khong panic: moi loi dinh dang la mot Err.
#[derive(Debug, PartialEq)]
pub struct Truong<'a> {
    pub kieu: u8,
    pub gia_tri: &'a [u8],
}

#[derive(Debug, PartialEq)]
pub enum LoiTlv {
    CutCut { o_byte: usize },
    DaiQua { khai_bao: usize, con_lai: usize },
}

pub fn phan_tich_tlv(mut b: &[u8]) -> Result<Vec<Truong<'_>>, LoiTlv> {
    let tong = b.len();
    let mut ds = Vec::new();
    while !b.is_empty() {
        let [kieu, hi, lo, con @ ..] = b else {
            return Err(LoiTlv::CutCut { o_byte: tong - b.len() });
        };
        let len = u16::from_be_bytes([*hi, *lo]) as usize;
        let Some((gia_tri, sau)) = con.split_at_checked(len) else {
            return Err(LoiTlv::DaiQua { khai_bao: len, con_lai: con.len() });
        };
        ds.push(Truong { kieu: *kieu, gia_tri });
        b = sau;
    }
    Ok(ds)
}

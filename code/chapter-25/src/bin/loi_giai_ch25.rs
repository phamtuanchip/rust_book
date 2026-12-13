//! Loi giai chuong 25: API C-ABI tra ve so lan xuat hien (bai 1) va fuzz co dinh huong cho TLV (bai 3).
use chapter_25::{LoiTlv, phan_tich_tlv};
use std::collections::HashMap;
use std::panic::{AssertUnwindSafe, catch_unwind};

pub struct Dem(HashMap<String, i64>);

/// Bai 1: -1 la loi, 0 la khong co, > 0 la so lan xuat hien.
/// # Safety
/// `p` null hoac tro toi `Dem` con song; `tu` null hoac tro toi `len` byte doc duoc.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn dem_lay(p: *const Dem, tu: *const u8, len: usize) -> i64 {
    catch_unwind(AssertUnwindSafe(|| {
        if tu.is_null() {
            return -1;
        }
        // SAFETY: theo hop dong ham; `as_ref` tu kiem tra null cho `p`.
        let (dem, tu) = unsafe { (p.as_ref(), std::slice::from_raw_parts(tu, len)) };
        match (dem, std::str::from_utf8(tu)) {
            (Some(d), Ok(tu)) => d.0.get(&tu.to_lowercase()).copied().unwrap_or(0),
            _ => -1,
        }
    }))
    .unwrap_or(-1)
}

fn ma_hoa(ds: &[(u8, &[u8])]) -> Vec<u8> {
    let mut ra = vec![];
    for (kieu, gia_tri) in ds {
        ra.push(*kieu);
        ra.extend((gia_tri.len() as u16).to_be_bytes());
        ra.extend(*gia_tri);
    }
    ra
}

fn main() {
    let d = Dem(HashMap::from([("rust".into(), 3)]));
    let goi = |p: *const Dem, tu: &[u8]| {
        // SAFETY: slice hop le; `p` la null hoac dia chi cua `d` con song.
        unsafe { dem_lay(p, tu.as_ptr(), tu.len()) }
    };
    println!("bai 1: {} {} {} {}", goi(&d, b"Rust"), goi(&d, b"go"), goi(&d, &[0xff]), goi(std::ptr::null(), b"rust"));

    // Bai 3: thay vi byte ngau nhien, bat dau tu goi HOP LE roi lam hong tung cho.
    let goc = ma_hoa(&[(1, b"4000001234567890"), (2, b""), (9, &[0xff; 5])]);
    assert_eq!(phan_tich_tlv(&goc).unwrap().len(), 3);
    let (mut so_goi, mut ok, mut cut, mut dai) = (0, 0, 0, 0);
    let mut thu = |goi: &[u8]| {
        so_goi += 1;
        match phan_tich_tlv(goi) {
            Ok(ds) => {
                // Tinh chat: ma hoa lai phai ra dung goi ban dau
                let lai: Vec<_> = ds.iter().map(|t| (t.kieu, t.gia_tri)).collect();
                assert_eq!(ma_hoa(&lai), goi);
                ok += 1;
            }
            Err(LoiTlv::CutCut { .. }) => cut += 1,
            Err(LoiTlv::DaiQua { khai_bao, con_lai }) => {
                assert!(khai_bao > con_lai);
                dai += 1;
            }
        }
    };
    for n in 0..goc.len() {
        thu(&goc[..n]); // cat cut o moi vi tri
        for b in 0..=255 {
            let mut hong = goc.clone();
            hong[n] = b; // thay moi byte bang moi gia tri
            thu(&hong);
        }
    }
    println!("bai 3: {so_goi} goi, {ok} hop le, {cut} cut cut, {dai} do dai sai, 0 panic");
}

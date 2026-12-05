//! Goi API C-ABI cua thu vien Rust *dung nhu cach code C se goi*: con tro tho, ma loi, tu giai phong.

use chapter_25::{bo_dem_huy, bo_dem_so_tu, bo_dem_tao, bo_dem_them};

fn main() {
    let h = bo_dem_tao();
    let dong = ["Rust thay C tung phan", "tung phan mot", "giu nguyen ABI cho C"];
    for d in dong {
        // SAFETY: h hop le; con tro + do dai lay tu &str con song.
        let rc = unsafe { bo_dem_them(h, d.as_ptr(), d.len()) };
        println!("them {d:?} -> {rc}");
    }
    let rac = [0xffu8, 0xfe, 0x00];
    // SAFETY: nhu tren.
    println!("them byte khong phai UTF-8 -> {}", unsafe { bo_dem_them(h, rac.as_ptr(), rac.len()) });
    // SAFETY: null duoc xu ly ben trong.
    println!("them voi con tro null -> {}", unsafe { bo_dem_them(std::ptr::null_mut(), rac.as_ptr(), 0) });
    // SAFETY: h hop le.
    println!("so tu khac nhau: {}", unsafe { bo_dem_so_tu(h) });
    // SAFETY: huy dung mot lan.
    unsafe { bo_dem_huy(h) };
}

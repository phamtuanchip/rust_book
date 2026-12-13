//! Loi giai chuong 20: getenv (bai 4), chan panic o bien FFI (bai 5), va doi tuong "mo" cho C.
use std::ffi::{CStr, CString, c_char, c_int};
use std::panic::{AssertUnwindSafe, catch_unwind};

unsafe extern "C" {
    fn getenv(ten: *const c_char) -> *const c_char;
}

fn bien_moi_truong(ten: &str) -> Option<String> {
    let ten = CString::new(ten).ok()?;
    // SAFETY: `ten` ket thuc bang \0 va song qua ca loi goi.
    let p = unsafe { getenv(ten.as_ptr()) };
    if p.is_null() {
        return None;
    }
    // SAFETY: khac null nen la chuoi C hop le. Sao chep NGAY, vi vung nho thuoc ve thu vien C.
    Some(unsafe { CStr::from_ptr(p) }.to_string_lossy().into_owned())
}

const OK: c_int = 0;
const LOI_THAM_SO: c_int = -1;
const LOI_NOI_BO: c_int = -2;

/// Chia `tong` thanh `n` phan, ghi phan dau vao `*ra`.
/// # Safety
/// `ra` phai la null hoac tro toi mot `i64` ghi duoc.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn the_chia_phan(tong: i64, n: i64, ra: *mut i64) -> c_int {
    if ra.is_null() {
        return LOI_THAM_SO;
    }
    // n = 0 lam phep chia panic; catch_unwind bien no thanh ma loi
    match catch_unwind(AssertUnwindSafe(|| tong / n)) {
        Ok(kq) => {
            // SAFETY: da kiem tra khac null; nguoi goi cam ket ghi duoc.
            unsafe { *ra = kq };
            OK
        }
        Err(_) => LOI_NOI_BO,
    }
}

fn main() {
    println!("bai 4: PATH co gia tri? {}", bien_moi_truong("PATH").is_some());
    println!("bai 4: {:?}", bien_moi_truong("BIEN_KHONG_TON_TAI_CH20"));

    std::panic::set_hook(Box::new(|_| {})); // giu output gon; chuong trinh that nen ghi log
    let mut kq = 0;
    // SAFETY: `kq` la bien cuc bo ghi duoc; con tro null duoc ham kiem tra.
    let (a, b, c) = unsafe { (the_chia_phan(100, 3, &mut kq), the_chia_phan(1, 0, &mut 0), the_chia_phan(1, 1, std::ptr::null_mut())) };
    println!("bai 5: ma loi {a}, {b}, {c}; ket qua {kq}");
    assert_eq!((a, b, c, kq), (OK, LOI_NOI_BO, LOI_THAM_SO, 33));
}

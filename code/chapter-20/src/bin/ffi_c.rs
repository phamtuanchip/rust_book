//! FFI: goi ham thu vien C chuan (strlen, qsort, atoi) tu Rust, truyen callback Rust vao C,
//! va dinh nghia ham C-variadic bang Rust (Rust 1.99).

use std::ffi::{CStr, CString, c_char, c_int, c_void};

unsafe extern "C" {
    fn strlen(s: *const c_char) -> usize;
    fn atoi(s: *const c_char) -> c_int;
    fn qsort(base: *mut c_void, n: usize, size: usize, cmp: unsafe extern "C" fn(*const c_void, *const c_void) -> c_int);
    // Ham khong co dieu kien an toan nao co the danh dau `safe` (Rust 1.82)
    safe fn abs(x: c_int) -> c_int;
}

// Callback Rust ma C goi lai: phai la extern "C", khong de panic vuot qua bien FFI.
unsafe extern "C" fn so_sanh_giam(a: *const c_void, b: *const c_void) -> c_int {
    // SAFETY: qsort chi truyen con tro toi cac phan tu i32 cua mang ta dua vao.
    let (a, b) = unsafe { (*(a as *const i32), *(b as *const i32)) };
    b.cmp(&a) as c_int
}

/// Ham C-variadic viet bang Rust: tinh tong `n` so i64, C goi duoc nhu `tong(3, 1LL, 2LL, 3LL)`.
/// # Safety
/// Nguoi goi phai truyen dung `n` doi so kieu i64.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn tong_bien_doi(n: usize, mut args: ...) -> i64 {
    let mut s = 0;
    for _ in 0..n {
        // SAFETY: theo hop dong ham, con du `n` doi so i64.
        s += unsafe { args.next_arg::<i64>() };
    }
    s
}

fn main() {
    // Chuoi Rust khong ket thuc bang \0 -> phai chuyen sang CString
    let c = CString::new("xin chao FFI").unwrap();
    // SAFETY: c.as_ptr() tro toi chuoi ket thuc \0 song toi het cau lenh.
    println!("strlen = {}", unsafe { strlen(c.as_ptr()) });
    let so = c"2026"; // literal C-string (Rust 1.77)
    // SAFETY: literal hop le, ket thuc \0.
    println!("atoi(\"2026\") = {}", unsafe { atoi(so.as_ptr()) });
    println!("abs(-7) = {} (ham `safe` khong can unsafe block)", abs(-7));

    let mut v = [5i32, 1, 9, 3, 7];
    // SAFETY: con tro, so phan tu, kich thuoc phan tu khop voi mang `v`; callback dung kieu.
    unsafe { qsort(v.as_mut_ptr().cast(), v.len(), size_of::<i32>(), so_sanh_giam) };
    println!("qsort (C) voi callback Rust: {v:?}");

    // SAFETY: truyen dung 4 doi so i64 nhu da khai bao n = 4.
    let t = unsafe { tong_bien_doi(4, 10i64, 20i64, 30i64, 40i64) };
    println!("tong_bien_doi(4, ...) = {t}");

    // Doc chuoi C tra ve (vd. tu thu vien C) -> &CStr -> &str
    let tu_c: &CStr = c"ket qua tu C";
    println!("CStr -> str: {}", tu_c.to_str().unwrap());
}

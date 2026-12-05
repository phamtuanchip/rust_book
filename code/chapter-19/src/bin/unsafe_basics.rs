//! unsafe khong tat borrow checker; no chi mo 5 "sieu nang luc": deref raw pointer, goi ham unsafe,
//! truy cap static mut, impl trait unsafe, truy cap union. Nhiem vu: boc unsafe trong API an toan.

use std::mem::MaybeUninit;

/// Tu viet lai `split_at_mut`: borrow checker khong the chung minh hai nua khong chong lan,
/// nen ta dung unsafe va TU CHUNG MINH (ghi trong comment SAFETY).
fn chia_doi_mut<T>(s: &mut [T], mid: usize) -> (&mut [T], &mut [T]) {
    let len = s.len();
    assert!(mid <= len);
    let p = s.as_mut_ptr();
    // SAFETY: [0, mid) va [mid, len) khong chong lan va nam trong slice goc; lifetime gan voi `s`.
    unsafe { (std::slice::from_raw_parts_mut(p, mid), std::slice::from_raw_parts_mut(p.add(mid), len - mid)) }
}

fn main() {
    let mut v = [1, 2, 3, 4, 5];
    let (a, b) = chia_doi_mut(&mut v, 2);
    a[0] = 10;
    b[0] = 30;
    println!("split tu viet: {v:?}");

    // Raw pointer: tao thi an toan, deref moi can unsafe
    let x = 7u32;
    let p = &raw const x; // cu phap &raw (Rust 1.82): tao con tro khong qua tham chieu
    // SAFETY: p tro toi x con song, can chinh dung.
    println!("deref raw: {}", unsafe { *p });

    // MaybeUninit: mang chua khoi tao, ghi tung phan tu roi moi "assume_init"
    let mut buf: [MaybeUninit<u64>; 4] = [const { MaybeUninit::uninit() }; 4];
    for (i, o) in buf.iter_mut().enumerate() {
        o.write((i as u64 + 1) * 100);
    }
    // SAFETY: ca 4 phan tu da duoc ghi o vong lap tren.
    let arr: [u64; 4] = buf.map(|o| unsafe { o.assume_init() });
    println!("MaybeUninit: {arr:?}");

    // unsafe fn: nguoi goi chiu trach nhiem dieu kien tien quyet
    let s = [1u8, 2, 3];
    // SAFETY: chi so 1 < len 3.
    println!("get_unchecked(1) = {}", unsafe { s.get_unchecked(1) });

    // Union: doc truong khac voi truong da ghi = unsafe (xem bit cua so thuc)
    #[repr(C)]
    union BitF32 {
        f: f32,
        u: u32,
    }
    let b = BitF32 { f: 1.0 };
    // SAFETY: f32 va u32 cung kich thuoc, moi mau bit deu hop le cho u32.
    println!("bit cua 1.0f32 = {:#010x}", unsafe { b.u });
}

//! Trait Allocator (on dinh tu Rust 1.100): Vec/Box cap phat tu bo cap phat TUY CHON
//! thay vi heap toan cuc. Vi du: arena "bump" - cap phat bang cach day con tro, giai phong ca khoi mot lan.
//! Them core::mem::DropGuard (1.100) de chay don dep khi ra khoi scope.

use std::alloc::{AllocError, Allocator, Layout};
use std::cell::{Cell, UnsafeCell};
use std::mem::DropGuard;
use std::ptr::NonNull;

struct Bump<const N: usize> {
    bo_nho: UnsafeCell<[u8; N]>,
    dinh: Cell<usize>,
    so_lan: Cell<usize>,
}

impl<const N: usize> Bump<N> {
    fn new() -> Self {
        Bump { bo_nho: UnsafeCell::new([0; N]), dinh: Cell::new(0), so_lan: Cell::new(0) }
    }
}

// SAFETY: moi khoi tra ve khong chong lan, nam trong `bo_nho`, can chinh theo layout,
// va song toi khi Bump bi huy (Vec<_, &Bump> muon &Bump nen khong the song lau hon).
unsafe impl<const N: usize> Allocator for &Bump<N> {
    fn allocate(&self, layout: Layout) -> Result<NonNull<[u8]>, AllocError> {
        let goc = self.bo_nho.get() as *mut u8;
        let bat_dau = (goc as usize + self.dinh.get()).next_multiple_of(layout.align()) - goc as usize;
        let ket_thuc = bat_dau.checked_add(layout.size()).ok_or(AllocError)?;
        if ket_thuc > N {
            return Err(AllocError);
        }
        self.dinh.set(ket_thuc);
        self.so_lan.set(self.so_lan.get() + 1);
        // SAFETY: bat_dau <= N nen con tro nam trong mang.
        let p = unsafe { goc.add(bat_dau) };
        Ok(NonNull::slice_from_raw_parts(NonNull::new(p).ok_or(AllocError)?, layout.size()))
    }
    unsafe fn deallocate(&self, _p: NonNull<u8>, _layout: Layout) {
        // Arena: khong giai phong le; ca vung nho bien mat cung Bump.
    }
}

fn main() {
    let arena = Bump::<4096>::new();
    {
        let mut v: Vec<u32, &Bump<4096>> = Vec::with_capacity_in(4, &arena);
        v.extend([1, 2, 3, 4, 5]); // vuot capacity -> grow = allocate moi trong arena
        let b = Box::new_in(3.5f64, &arena);
        println!("vec {v:?}, box {b}");
        println!("da dung {} / 4096 byte qua {} lan cap phat", arena.dinh.get(), arena.so_lan.get());
    }

    let ket_qua: Result<Vec<u8, &Bump<4096>>, _> = {
        let mut v = Vec::new_in(&arena);
        v.try_reserve(10_000).map(|_| v)
    };
    println!("xin 10000 byte: {}", if ket_qua.is_err() { "het bo nho arena -> Err, khong crash" } else { "ok" });

    // DropGuard (1.100): don dep tu dong, `dismiss` de huy don dep khi thanh cong
    let nhat_ky = Cell::new(Vec::<&str>::new());
    {
        let _g = DropGuard::new((), |()| {
            let mut v = nhat_ky.take();
            v.push("rollback giao dich");
            nhat_ky.set(v);
        });
        // ... loi xay ra o day, ham thoat som -> guard chay rollback
    }
    {
        let g = DropGuard::new((), |()| unreachable!());
        let mut v = nhat_ky.take();
        v.push("commit thanh cong");
        nhat_ky.set(v);
        DropGuard::dismiss(g); // ham lien ket (khong phai method): huy don dep
    }
    println!("nhat ky: {:?}", nhat_ky.take());
}

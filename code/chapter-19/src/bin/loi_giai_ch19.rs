//! Loi giai chuong 19: hoan_doi (bai 1), reset arena (bai 3), bo cap phat dem byte (bai 4).
use std::alloc::{AllocError, Allocator, Global, Layout};
use std::cell::Cell;
use std::ptr::{self, NonNull};

fn hoan_doi<T>(a: &mut T, b: &mut T) {
    // SAFETY: &mut dam bao ca hai con tro hop le, can chinh dung, va khong trung nhau.
    unsafe { ptr::swap(a, b) }
}

#[derive(Default)]
struct DemByte {
    dang_dung: Cell<usize>,
    dinh: Cell<usize>,
}

// SAFETY: moi viec cap phat va giai phong deu chuyen nguyen ven cho Global;
// phan them vao chi la cap nhat hai bo dem.
unsafe impl Allocator for &DemByte {
    fn allocate(&self, layout: Layout) -> Result<NonNull<[u8]>, AllocError> {
        let p = Global.allocate(layout)?;
        self.dang_dung.update(|n| n + layout.size());
        self.dinh.update(|d| d.max(self.dang_dung.get()));
        Ok(p)
    }
    unsafe fn deallocate(&self, p: NonNull<u8>, layout: Layout) {
        self.dang_dung.update(|n| n - layout.size());
        // SAFETY: nguoi goi cam ket `p` do chinh bo cap phat nay tra ve voi `layout` nay.
        unsafe { Global.deallocate(p, layout) }
    }
}

// Bai 3, rut gon: chi giu phan dinh cua arena de thay vai tro cua &mut self
struct Arena {
    o: Box<[Cell<u32>]>,
    dinh: Cell<usize>,
}

impl Arena {
    fn cap(&self, n: usize) -> Option<&[Cell<u32>]> {
        let dau = self.dinh.get();
        let o = self.o.get(dau..dau + n)?;
        self.dinh.set(dau + n);
        Some(o)
    }
    fn reset(&mut self) {
        self.dinh.set(0);
    }
}

fn main() {
    let (mut a, mut b) = (String::from("trai"), String::from("phai"));
    hoan_doi(&mut a, &mut b);
    println!("bai 1: {a} {b}");

    let mut arena = Arena { o: vec![Cell::new(0); 8].into(), dinh: Cell::new(0) };
    let x = arena.cap(5).unwrap();
    x[0].set(7);
    println!("bai 3: xin them 5 o -> {}", if arena.cap(5).is_some() { "duoc" } else { "het cho" });
    // Neu `x` con duoc dung sau dong nay, `reset` khong bien dich: E0502
    arena.reset();
    println!("bai 3: sau reset   -> {}", if arena.cap(5).is_some() { "duoc" } else { "het cho" });

    let dem = DemByte::default();
    {
        let mut v: Vec<u64, &DemByte> = Vec::new_in(&dem);
        v.extend(0..100);
        let _b = Box::new_in([0u8; 32], &dem);
        println!("bai 4: dang dung {} byte cho {} so", dem.dang_dung.get(), v.len());
    }
    println!("bai 4: con lai {} byte, luc cao nhat {}", dem.dang_dung.get(), dem.dinh.get());
    assert_eq!(dem.dang_dung.get(), 0);
}

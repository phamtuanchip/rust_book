//! Static dispatch (generic, monomorphization) vs dynamic dispatch (dyn Trait, vtable),
//! trait upcasting (Rust 1.86) va downcast bang Any.

use std::any::Any;
use std::fmt::Debug;

trait ThanhPhan: Debug + Any {
    fn ve(&self) -> String;
}

#[derive(Debug)]
struct Nut {
    nhan: String,
}
#[derive(Debug)]
struct ONhap {
    gia_tri: String,
}

impl ThanhPhan for Nut {
    fn ve(&self) -> String {
        format!("[ {} ]", self.nhan)
    }
}
impl ThanhPhan for ONhap {
    fn ve(&self) -> String {
        format!("|{:_<10}|", self.gia_tri)
    }
}

// Static: moi kieu T sinh mot ban ham rieng, goi truc tiep (co the inline)
fn ve_tinh<T: ThanhPhan>(t: &T) -> String {
    t.ve()
}
// Dynamic: mot ban ham, goi qua vtable; cho phep danh sach khong dong nhat
fn ve_dong(ds: &[Box<dyn ThanhPhan>]) -> Vec<String> {
    ds.iter().map(|t| t.ve()).collect()
}

fn main() {
    let n = Nut { nhan: "Gui".into() };
    println!("static : {}", ve_tinh(&n));

    let giao_dien: Vec<Box<dyn ThanhPhan>> = vec![
        Box::new(Nut { nhan: "OK".into() }),
        Box::new(ONhap { gia_tri: "rust".into() }),
    ];
    println!("dynamic: {:?}", ve_dong(&giao_dien));

    // Con tro "beo" (fat pointer): &dyn Trait = con tro du lieu + con tro vtable
    println!("size_of &Nut = {}, &dyn ThanhPhan = {}", size_of::<&Nut>(), size_of::<&dyn ThanhPhan>());

    // Trait upcasting (1.86): &dyn ThanhPhan -> &dyn Any (supertrait), roi downcast ve kieu cu the
    for tp in &giao_dien {
        let any: &dyn Any = tp.as_ref();
        if let Some(o) = any.downcast_ref::<ONhap>() {
            println!("tim thay o nhap co gia tri '{}'", o.gia_tri);
        }
    }
}

//! Box (heap, so huu duy nhat), Rc/Weak (dem tham chieu, 1 luong), RefCell (muon kiem tra luc chay),
//! Cell (sao chep gia tri ben trong), va Box::map / Rc::map moi o Rust 1.100.

use std::cell::{Cell, RefCell};
use std::rc::{Rc, Weak};

// Kieu de quy can Box: kich thuoc phai biet luc bien dich
#[derive(Debug)]
enum BieuThuc {
    So(i64),
    Cong(Box<BieuThuc>, Box<BieuThuc>),
    Nhan(Box<BieuThuc>, Box<BieuThuc>),
}
use BieuThuc::*;

fn tinh(e: &BieuThuc) -> i64 {
    match e {
        So(n) => *n,
        Cong(a, b) => tinh(a) + tinh(b),
        Nhan(a, b) => tinh(a) * tinh(b),
    }
}

// Cay thu muc: con tro len cha phai la Weak de khong tao vong tham chieu (ro ri bo nho)
#[derive(Debug)]
struct Nut {
    ten: String,
    cha: RefCell<Weak<Nut>>,
    con: RefCell<Vec<Rc<Nut>>>,
}

fn nut(ten: &str) -> Rc<Nut> {
    Rc::new(Nut { ten: ten.into(), cha: RefCell::new(Weak::new()), con: RefCell::new(vec![]) })
}

fn main() {
    // (2 + 3) * 4
    let e = Nhan(Box::new(Cong(Box::new(So(2)), Box::new(So(3)))), Box::new(So(4)));
    println!("(2 + 3) * 4 = {}", tinh(&e));

    let goc = nut("/");
    let home = nut("home");
    *home.cha.borrow_mut() = Rc::downgrade(&goc);
    goc.con.borrow_mut().push(Rc::clone(&home));
    println!("cha cua home: {:?}", home.cha.borrow().upgrade().map(|n| n.ten.clone()));
    println!("Rc strong(goc)={} weak(goc)={} strong(home)={}", Rc::strong_count(&goc), Rc::weak_count(&goc), Rc::strong_count(&home));

    // RefCell: vi pham quy tac muon -> loi LUC CHAY (try_borrow_mut tra Err thay vi panic)
    let o = RefCell::new(vec![1, 2]);
    let doc = o.borrow();
    println!("dang doc {:?}; try_borrow_mut -> loi? {}", *doc, o.try_borrow_mut().is_err());
    drop(doc);
    o.borrow_mut().push(3);
    println!("sau khi ghi: {:?}", o.borrow());

    // Cell: dem so lan goi trong &self ma khong can &mut
    struct BoDem {
        lan: Cell<u32>,
    }
    let bd = BoDem { lan: Cell::new(0) };
    for _ in 0..3 {
        bd.lan.set(bd.lan.get() + 1);
    }
    println!("Cell dem: {}", bd.lan.get());

    // Box::map (1.100): bien doi gia tri trong Box, tai su dung cap phat neu kich thuoc khop
    let b: Box<u32> = Box::new(21);
    let b2: Box<u64> = Box::map(b, |x| x as u64 * 2);
    println!("Box::map: {b2}");
    // Rc::map (1.100)
    let r = Rc::new(String::from("rc"));
    let r2: Rc<usize> = Rc::map(r, |s| s.len());
    println!("Rc::map: {r2}");
}

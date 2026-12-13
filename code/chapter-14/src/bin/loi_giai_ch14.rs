//! Loi giai chuong 14.
use std::cell::RefCell;
use std::rc::{Rc, Weak};

// Bai 1: `?` lam phan viec lan truyen None, checked_* bat ca chia cho 0 lan tran so
enum BieuThuc {
    So(i64),
    Tru(Box<BieuThuc>, Box<BieuThuc>),
    Chia(Box<BieuThuc>, Box<BieuThuc>),
}
use BieuThuc::*;

fn tinh(e: &BieuThuc) -> Option<i64> {
    match e {
        So(n) => Some(*n),
        Tru(a, b) => tinh(a)?.checked_sub(tinh(b)?),
        Chia(a, b) => tinh(a)?.checked_div(tinh(b)?),
    }
}

struct Nut {
    ten: String,
    cha: RefCell<Weak<Nut>>,
}

fn nut(ten: &str, cha: Option<&Rc<Nut>>) -> Rc<Nut> {
    Rc::new(Nut { ten: ten.into(), cha: RefCell::new(cha.map(Rc::downgrade).unwrap_or_default()) })
}

// Bai 2: di nguoc len goc qua Weak
fn duong_dan(n: &Rc<Nut>) -> String {
    let mut phan = vec![n.ten.clone()];
    let mut cha = n.cha.borrow().upgrade();
    while let Some(c) = cha {
        phan.push(c.ten.clone());
        cha = c.cha.borrow().upgrade();
    }
    phan.reverse();
    phan.join("/")
}

// Bai 3: hai nut giu nhau bang Rc
struct Vong {
    ban: RefCell<Option<Rc<Vong>>>,
}

fn tao_vong() -> Weak<Vong> {
    let a = Rc::new(Vong { ban: RefCell::new(None) });
    let b = Rc::new(Vong { ban: RefCell::new(Some(Rc::clone(&a))) });
    *a.ban.borrow_mut() = Some(b);
    Rc::downgrade(&a)
}

// Bai 4: arena - cha va con chi la chi so, khong can Rc, Weak hay RefCell
#[derive(Default)]
struct Cay {
    nut: Vec<(String, Option<usize>)>,
}

impl Cay {
    fn them(&mut self, ten: &str, cha: Option<usize>) -> usize {
        self.nut.push((ten.into(), cha));
        self.nut.len() - 1
    }
    fn duong_dan(&self, i: usize) -> String {
        let (ten, cha) = &self.nut[i];
        cha.map_or(ten.clone(), |c| format!("{}/{ten}", self.duong_dan(c)))
    }
}

fn main() {
    let so = |n| Box::new(So(n));
    println!("bai 1: {:?} va {:?}", tinh(&Chia(so(84), so(2))), tinh(&Chia(so(1), Box::new(Tru(so(3), so(3))))));

    let goc = nut("", None);
    let home = nut("home", Some(&goc));
    let minh = nut("minh", Some(&home));
    println!("bai 2: {}", duong_dan(&nut("tai_lieu", Some(&minh))));

    let con_yeu = tao_vong();
    println!("bai 3: con song sau khi ra khoi ham? {}", con_yeu.upgrade().is_some());
    if let Some(a) = con_yeu.upgrade() {
        a.ban.take(); // cat mot canh cua vong
    }
    println!("bai 3: sau khi cat vong? {}", con_yeu.upgrade().is_some());

    let mut cay = Cay::default();
    let goc = cay.them("", None);
    let home = cay.them("home", Some(goc));
    let minh = cay.them("minh", Some(home));
    println!("bai 4: {}", cay.duong_dan(minh));
}

//! Associated type & const, generic associated type (GAT), blanket impl, newtype,
//! extension trait, va async fn trong trait.

use std::fmt;

// Associated type + associated const
trait DonVi {
    type Goc; // kieu do luong goc
    const KY_HIEU: &'static str;
    fn ve_goc(&self) -> Self::Goc;
}

// Newtype: kieu moi boc kieu cu -> khong the nham met voi feet (vu Mars Climate Orbiter)
#[derive(Clone, Copy)]
struct Met(f64);
#[derive(Clone, Copy)]
struct Feet(f64);

impl DonVi for Feet {
    type Goc = Met;
    const KY_HIEU: &'static str = "ft";
    fn ve_goc(&self) -> Met {
        Met(self.0 * 0.3048)
    }
}
impl fmt::Display for Met {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:.2} m", self.0)
    }
}

// GAT: iterator cho muon tung cua so tu chinh bo dem cua no
trait LendingIter {
    type Item<'a>
    where
        Self: 'a;
    fn next(&mut self) -> Option<Self::Item<'_>>;
}
struct CuaSo {
    buf: Vec<u8>,
    i: usize,
}
impl LendingIter for CuaSo {
    type Item<'a> = &'a mut [u8];
    fn next(&mut self) -> Option<&mut [u8]> {
        if self.i + 2 > self.buf.len() {
            return None;
        }
        self.i += 1;
        Some(&mut self.buf[self.i - 1..self.i + 1])
    }
}

// Blanket impl + extension trait: them phuong thuc cho MOI kieu Display
trait InDam {
    fn dam(&self) -> String;
}
impl<T: fmt::Display + ?Sized> InDam for T {
    fn dam(&self) -> String {
        format!("**{self}**")
    }
}

// async fn trong trait (Rust 1.75)
trait Kho {
    async fn lay(&self, khoa: u32) -> Option<String>;
}
struct KhoBoNho;
impl Kho for KhoBoNho {
    async fn lay(&self, khoa: u32) -> Option<String> {
        (khoa == 1).then(|| "mot".to_string())
    }
}

fn chay_dong_bo<F: Future>(f: F) -> F::Output {
    // Executor toi gian: poll mot lan voi Waker rong (du cho future khong cho I/O)
    let mut f = std::pin::pin!(f);
    let mut cx = std::task::Context::from_waker(std::task::Waker::noop());
    match f.as_mut().poll(&mut cx) {
        std::task::Poll::Ready(v) => v,
        std::task::Poll::Pending => unreachable!("vi du nay khong cho I/O"),
    }
}

fn main() {
    let cao = Feet(1000.0);
    println!("1000 {} = {}", Feet::KY_HIEU, cao.ve_goc());

    let mut cs = CuaSo { buf: vec![1, 2, 3, 4], i: 0 };
    while let Some(w) = cs.next() {
        w[1] += w[0]; // sua truc tiep bo dem: cong don
    }
    println!("GAT cong don: {:?}", cs.buf);

    println!("{} {} {}", 42.dam(), "rust".dam(), 'R'.dam());
    let k = KhoBoNho;
    println!("async trait: {:?} {:?}", chay_dong_bo(k.lay(1)), chay_dong_bo(k.lay(2)));
}

//! Closure: ham an danh bat bien moi truong. Ba trait Fn / FnMut / FnOnce
//! tuong ung muon doc / muon ghi / lay quyen so huu bien bi bat.

fn ap_dung<F: Fn(i32) -> i32>(f: F, x: i32) -> i32 {
    f(x)
}
fn goi_nhieu_lan<F: FnMut()>(mut f: F, n: usize) {
    for _ in 0..n {
        f();
    }
}
fn goi_mot_lan<F: FnOnce() -> String>(f: F) -> String {
    f()
}
// Tra ve closure: impl Fn hoac Box<dyn Fn>
fn tao_bo_nhan(k: i32) -> impl Fn(i32) -> i32 {
    move |x| x * k // `move`: closure so huu ban sao cua k
}

fn main() {
    let he_so = 3;
    println!("Fn: {}", ap_dung(|x| x * he_so, 7));

    let mut dem = 0;
    goi_nhieu_lan(|| dem += 1, 5);
    println!("FnMut: dem = {dem}");

    let ten = String::from("closure");
    let s = goi_mot_lan(move || ten + " da tieu thu"); // ten bi move vao closure
    println!("FnOnce: {s}");

    let nhan5 = tao_bo_nhan(5);
    let ds: Vec<Box<dyn Fn(i32) -> i32>> = vec![Box::new(nhan5), Box::new(|x| x - 1), Box::new(i32::abs)];
    println!("chuoi ham: {:?}", ds.iter().map(|f| f(-4)).collect::<Vec<_>>());

    // async closure (Rust 1.85) se gap o chuong async.
}

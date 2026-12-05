//! Ba quy tac ownership: moi gia tri co dung mot chu; gan/truyen = chuyen quyen (move);
//! chu ra khoi scope -> gia tri bi huy (drop).

fn lay_quyen(s: String) -> usize {
    s.len() // `s` bi drop khi ham ket thuc
}

fn tra_lai(mut s: String) -> String {
    s.push_str(" + them");
    s // tra quyen so huu cho nguoi goi
}

fn main() {
    let s1 = String::from("xin chao");
    let s2 = s1; // MOVE: s1 khong con dung duoc
    // println!("{s1}"); // LOI E0382: borrow of moved value
    println!("s2 = {s2}");

    let n = lay_quyen(s2); // s2 bi move vao ham
    println!("do dai = {n}");

    let s3 = tra_lai(String::from("goc"));
    println!("s3 = {s3}");

    // Kieu Copy (so, bool, char, tuple cua Copy...) duoc sao chep bit, khong move
    let a = 42;
    let b = a;
    println!("a = {a}, b = {b}");

    // clone: sao chep sau (cap phat heap moi) - phai viet ro rang
    let v1 = vec![1, 2, 3];
    let v2 = v1.clone();
    println!("v1 = {v1:?}, v2 = {v2:?}");
}

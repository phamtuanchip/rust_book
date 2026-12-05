//! Borrowing: nhieu tham chieu doc (&T) HOAC dung mot tham chieu ghi (&mut T) tai mot thoi diem.

fn do_dai(s: &str) -> usize {
    s.chars().count() // dem ky tu Unicode, khac s.len() (dem byte)
}

fn them_dau_cham(s: &mut String) {
    s.push('.');
}

fn main() {
    let mut cau = String::from("Rust an toàn");
    let r1 = &cau;
    let r2 = &cau; // nhieu &T cung luc: OK
    println!("{r1} | {r2} | {} ky tu, {} byte", do_dai(r1), r1.len());
    // r1, r2 khong con dung tu day -> borrow ket thuc som (NLL: non-lexical lifetimes)

    let w = &mut cau; // mot &mut duy nhat
    them_dau_cham(w);
    // let r3 = &cau;  // LOI E0502 neu sau do con dung `w`
    w.push_str(" Va nhanh");
    println!("{cau}");

    // Quy tac giup tranh loi "iterator invalidation" kinh dien cua C++:
    let mut so = vec![1, 2, 3];
    // for x in &so { so.push(*x); } // LOI E0502: vua muon doc vua muon ghi
    let them: Vec<i32> = so.iter().map(|x| x * 10).collect();
    so.extend(them);
    println!("{so:?}");
}

//! Cung mot loi "dung con tro sau khi giai phong" (use-after-free) ma C/C++ cho bien dich,
//! Rust bat ngay luc bien dich. Doan loi de trong comment; ban bo comment ra de xem thong bao.

fn main() {
    let ban_ghi = vec![String::from("an"), String::from("binh")];
    let dau_tien = &ban_ghi[0]; // muon (borrow) phan tu dau

    // drop(ban_ghi);          // LOI E0505: khong the move `ban_ghi` vi dang duoc muon
    // println!("{dau_tien}");  // ...ma con dung `dau_tien` o day

    println!("Phan tu dau: {dau_tien}");
    drop(ban_ghi); // giai phong SAU lan dung cuoi -> hop le
    println!("Da giai phong vector, khong con con tro treo nao.");
}

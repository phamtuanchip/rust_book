//! Viet, goi va doc ham: tham so, doi so, kieu tra ve,
//! bieu thuc cuoi so voi `return`, va vi sao `println!` khong phai ham.

// Ham khong tra ve gi: kieu tra ve ngam la `()` (unit).
fn chao(ten: &str) {
    println!("Xin chao, {ten}!");
}

// Hai tham so co kieu ro rang; kieu tra ve ghi sau `->`.
// Dong cuoi khong co `;` nen no la gia tri tra ve.
fn cong(a: i32, b: i32) -> i32 {
    a + b
}

// `return` dung de thoat som; dong cuoi van la bieu thuc.
fn phi_giao_dich(so_tien: u64) -> u64 {
    if so_tien == 0 {
        return 0;
    }
    let phi = so_tien / 100; // 1%
    if phi < 1_000 { 1_000 } else { phi }
}

// Ham goi ham: doc tu trong ra ngoai.
fn tong_sau_phi(so_tien: u64) -> u64 {
    so_tien + phi_giao_dich(so_tien)
}

fn main() {
    chao("Minh"); // "Minh" la doi so, gan vao tham so `ten`

    let tong = cong(2, 3);
    println!("cong(2, 3) = {tong}");

    for so_tien in [0, 50_000, 2_000_000] {
        println!(
            "so tien {so_tien:>9} -> phi {:>6}, tong {:>9}",
            phi_giao_dich(so_tien),
            tong_sau_phi(so_tien)
        );
    }

    // Khoi `{ ... }` cung la bieu thuc: gia tri cua no la dong cuoi.
    let binh_phuong = {
        let x = 7;
        x * x
    };
    println!("binh_phuong = {binh_phuong}");

    // Ham tra ve `()` thi goi nhu mot cau lenh, ket thuc bang `;`.
    chao("Lan");

    // `println!` la macro: nhan so doi so tuy y va kiem tra chuoi dinh dang luc bien dich.
    println!("{} + {} = {}", 1, 2, cong(1, 2));
    println!("khong co doi so nao");
}

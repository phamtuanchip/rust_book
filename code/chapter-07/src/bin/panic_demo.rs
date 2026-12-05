//! panic! danh cho loi lap trinh (bat bien bi vi pham), khong phai loi nguoi dung.
//! Chuong trinh nay CO Y panic de ban thay thong bao va ma thoat.
// verify: allow-fail

fn chia_deu(tong: u32, so_nguoi: u32) -> u32 {
    assert!(so_nguoi > 0, "so_nguoi phai > 0 (nguoi goi da vi pham hop dong ham)");
    tong / so_nguoi
}

fn main() {
    println!("chia 10 cho 3 nguoi: {}", chia_deu(10, 3));
    let v = [1, 2, 3];
    println!("get(10) an toan: {:?}", v.get(10));
    println!("chia cho 0 nguoi...");
    println!("{}", chia_deu(10, 0));
    println!("dong nay khong bao gio chay");
}

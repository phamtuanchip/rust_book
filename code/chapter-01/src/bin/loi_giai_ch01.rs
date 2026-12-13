//! Loi giai chuong 1, bai 1: tong cac so chan tu 1 den 100, hai cach viet.

fn main() {
    // Cach 1: vong lap, noi ro tung buoc
    let mut tong = 0;
    for n in 1..=100 {
        if n % 2 == 0 {
            tong += n;
        }
    }

    // Cach 2: iterator, noi ro y dinh
    let tong_2: i32 = (2..=100).step_by(2).sum();

    assert_eq!(tong, tong_2);
    println!("tong cac so chan tu 1 den 100 = {tong}");
}

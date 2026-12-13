//! Loi giai chuong 3.

// Bai 1: None neu ket qua khong vua u64
fn giai_thua(n: u32) -> Option<u64> {
    let mut kq = 1u64;
    for i in 2..=n {
        kq = kq.checked_mul(u64::from(i))?;
    }
    Some(kq)
}

// Bai 2: don vi cua gia tri dau vao quyet dinh chieu chuyen
fn doi_nhiet_do(gia_tri: f64, don_vi: char) -> Option<f64> {
    match don_vi {
        'C' => Some(gia_tri * 9.0 / 5.0 + 32.0),
        'F' => Some((gia_tri - 32.0) * 5.0 / 9.0),
        _ => None,
    }
}

// Bai 3
fn fizzbuzz(n: u32) -> String {
    match (n % 3, n % 5) {
        (0, 0) => "FizzBuzz".into(),
        (0, _) => "Fizz".into(),
        (_, 0) => "Buzz".into(),
        _ => n.to_string(),
    }
}

// Bai 4: loop + break mang gia tri
fn fibonacci_vuot(nguong: u64) -> u64 {
    let (mut a, mut b) = (0u64, 1u64);
    loop {
        if a > nguong {
            break a;
        }
        (a, b) = (b, a + b);
    }
}

// Bai 5
fn tong_giao_dich(ds: &[u64]) -> Option<u64> {
    ds.iter().try_fold(0u64, |tong, &x| tong.checked_add(x))
}

fn main() {
    let lon_nhat = (1..).take_while(|&n| giai_thua(n).is_some()).last().unwrap_or(0);
    println!("bai 1: n lon nhat = {lon_nhat}, {lon_nhat}! = {:?}", giai_thua(lon_nhat));
    println!("bai 2: 100 C = {:?} F, 32 F = {:?} C", doi_nhiet_do(100.0, 'C'), doi_nhiet_do(32.0, 'F'));
    println!("bai 3: {}", (1..=15).map(fizzbuzz).collect::<Vec<_>>().join(" "));
    println!("bai 4: {}", fibonacci_vuot(1_000_000_000));

    let nua = u64::MAX / 2 + 1;
    println!("bai 5: {:?} va {:?}", tong_giao_dich(&[1_500_000, 2_000_000]), tong_giao_dich(&[nua, nua]));
    assert_eq!(lon_nhat, 20);
    assert_eq!(tong_giao_dich(&[nua, nua]), None);
}

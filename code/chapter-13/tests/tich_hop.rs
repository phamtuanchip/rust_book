// Integration test: dung crate nhu nguoi dung ben ngoai, chi thay API pub.
use chapter_13::{chia_phan, trung_vi};

#[test]
fn chia_luong_cho_nhom() {
    let phan = chia_phan(10, 3);
    assert_eq!(phan, vec![4, 3, 3]);
    let mut f: Vec<f64> = phan.iter().map(|&x| x as f64).collect();
    assert_eq!(trung_vi(&mut f), Some(3.0));
}

//! Thu vien nho de minh hoa kiem thu: unit test, doc test, integration test, test panic.

/// Tinh trung vi (median) cua day so. Tra `None` neu day rong.
///
/// # Vi du (doc test - duoc `cargo test` chay that)
/// ```
/// use chapter_13::trung_vi;
/// assert_eq!(trung_vi(&mut [3.0, 1.0, 2.0]), Some(2.0));
/// assert_eq!(trung_vi(&mut [4.0, 1.0, 3.0, 2.0]), Some(2.5));
/// assert_eq!(trung_vi(&mut []), None);
/// ```
pub fn trung_vi(xs: &mut [f64]) -> Option<f64> {
    if xs.is_empty() {
        return None;
    }
    xs.sort_by(f64::total_cmp);
    let n = xs.len();
    Some(if n % 2 == 1 { xs[n / 2] } else { (xs[n / 2 - 1] + xs[n / 2]) / 2.0 })
}

/// Kiem tra mat khau: >= 8 ky tu, co chu so va chu hoa.
pub fn mat_khau_manh(s: &str) -> bool {
    s.chars().count() >= 8 && s.chars().any(|c| c.is_ascii_digit()) && s.chars().any(char::is_uppercase)
}

/// Chia lam `n` phan gan bang nhau. Panic neu n == 0.
pub fn chia_phan(tong: u32, n: u32) -> Vec<u32> {
    assert!(n > 0, "n phai > 0");
    (0..n).map(|i| tong / n + u32::from(i < tong % n)).collect()
}

#[cfg(test)] // chi bien dich khi `cargo test`
mod tests {
    use super::*;
    use std::assert_matches; // macro on dinh tu Rust 1.96

    #[test]
    fn trung_vi_le_va_chan() {
        assert_eq!(trung_vi(&mut [5.0]), Some(5.0));
        assert_eq!(trung_vi(&mut [1.0, 9.0]), Some(5.0));
    }

    #[test]
    fn mat_khau() {
        assert!(mat_khau_manh("Rust2026!"));
        assert!(!mat_khau_manh("rust2026"), "thieu chu hoa phai bi tu choi");
    }

    #[test]
    fn chia_phan_bao_toan_tong() {
        for tong in 0..50 {
            for n in 1..7 {
                let p = chia_phan(tong, n);
                assert_eq!(p.iter().sum::<u32>(), tong);
                assert!(p.iter().max().unwrap() - p.iter().min().unwrap() <= 1);
            }
        }
    }

    #[test]
    #[should_panic(expected = "n phai > 0")]
    fn chia_cho_khong_phan() {
        chia_phan(10, 0);
    }

    #[test]
    fn dung_assert_matches() {
        assert_matches!(trung_vi(&mut [2.0, 4.0]), Some(x) if x == 3.0);
    }
}

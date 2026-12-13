//! Loi giai chuong 13, bai 4: mot property test thu nho viet tay, bat loi cua ban chia tien kieu cu.
use chapter_13::chia_phan;

// Ban C cu: quen phan du
fn chia_phan_cu(tong: u32, n: u32) -> Vec<u32> {
    vec![tong / n; n as usize]
}

fn bao_toan(f: fn(u32, u32) -> Vec<u32>, tong: u32, n: u32) -> bool {
    f(tong, n).iter().sum::<u32>() == tong
}

// Bo sinh so gia ngau nhien xorshift, co hat giong co dinh de chay lai duoc
fn ngau_nhien(hat: &mut u64) -> u64 {
    *hat ^= *hat << 13;
    *hat ^= *hat >> 7;
    *hat ^= *hat << 17;
    *hat
}

// Thu nho: thu cac gia tri nho dan, giu lai neu van con sai
fn thu_nho(f: fn(u32, u32) -> Vec<u32>, mut tong: u32, mut n: u32) -> (u32, u32) {
    loop {
        let ung_vien = [(tong / 2, n), (tong.saturating_sub(1), n), (tong, n / 2), (tong, n - 1)];
        let Some(&(t, m)) = ung_vien.iter().find(|&&(t, m)| m > 0 && (t, m) != (tong, n) && !bao_toan(f, t, m)) else {
            return (tong, n);
        };
        (tong, n) = (t, m);
    }
}

fn tim_phan_vi_du(f: fn(u32, u32) -> Vec<u32>) -> Option<((u32, u32), (u32, u32))> {
    let mut hat = 2026u64;
    (0..10_000)
        .map(|_| ((ngau_nhien(&mut hat) % 10_000_000) as u32, (ngau_nhien(&mut hat) % 50 + 1) as u32))
        .find(|&(t, n)| !bao_toan(f, t, n))
        .map(|(t, n)| ((t, n), thu_nho(f, t, n)))
}

fn main() {
    let Some((goc, nho)) = tim_phan_vi_du(chia_phan_cu) else { panic!("ban cu phai sai") };
    println!("ban cu sai voi (tong, n) = {goc:?}, thu nho con {nho:?}");
    println!("chia {} cho {} ra {:?}", nho.0, nho.1, chia_phan_cu(nho.0, nho.1));

    let chia_moi = chia_phan;
    assert!(tim_phan_vi_du(chia_moi).is_none());
    println!("ban moi: 10000 lan thu, khong tim thay phan vi du");
}

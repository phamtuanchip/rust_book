//! Nam lop loi chiem phan lon lo hong bao mat trong code C/C++ va cach Rust xu ly tung lop:
//! bi chan luc bien dich, hoac bien thanh loi co kiem soat (khong bao gio la hanh vi khong xac dinh).

use std::panic;

fn main() {
    // Tat thong bao panic mac dinh de output gon; ta tu in ket qua.
    panic::set_hook(Box::new(|_| {}));

    // 1. Tran bo dem (buffer overflow) - C: ghi de bo nho ke ben, Heartbleed-style doc lo du lieu.
    let goi_tin = [0x16u8, 0x03, 0x01];
    let do_dai_khai_bao = 64; // ke tan cong noi doi do dai
    println!("1. doc qua bien bang get(): {:?}", goi_tin.get(..do_dai_khai_bao));
    let r = panic::catch_unwind(|| goi_tin[do_dai_khai_bao - 1]);
    println!("   doc qua bien bang []: {}", if r.is_err() { "panic co kiem soat, khong lo bo nho" } else { "?" });

    // 2. Use-after-free / double free - bi chan LUC BIEN DICH boi ownership (xem chuong 4-5).
    println!("2. use-after-free: khong bien dich duoc (E0505/E0382)");

    // 3. Con tro null - Rust khong co null cho tham chieu; "co the vang mat" phai la Option<T>.
    let nguoi_dung: Option<&str> = None;
    println!("3. null: {}", nguoi_dung.map_or("bat buoc xu ly truong hop None", |s| s));

    // 4. Data race - bi chan LUC BIEN DICH boi Send/Sync (xem chuong 15).
    println!("4. data race: khong bien dich duoc (E0277/E0499)");

    // 5. Tran so nguyen dan toi cap phat sai kich thuoc (vd. n * size tran -> cap phat nho, ghi tran).
    let n: usize = usize::MAX / 2 + 2;
    let kich_thuoc = n.checked_mul(4);
    println!("5. n * 4 voi n lon: {kich_thuoc:?} -> tu choi cap phat thay vi cap phat thieu");
    let r = panic::catch_unwind(|| Vec::<u32>::with_capacity(n));
    println!("   Vec::with_capacity(n): {}", if r.is_err() { "panic 'capacity overflow', khong ghi tran" } else { "?" });
}

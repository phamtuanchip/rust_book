//! Scoped thread (muon du lieu tren stack, khong can Arc), atomic va AtomicUsize::update (Rust 1.95),
//! RwLock, OnceLock/LazyLock cho khoi tao mot lan.

use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};
use std::sync::{LazyLock, RwLock};
use std::thread;

static CAU_HINH: LazyLock<Vec<&'static str>> = LazyLock::new(|| {
    println!("(khoi tao cau hinh - chi chay mot lan)");
    vec!["vi", "en"]
});

fn main() {
    let du_lieu: Vec<u64> = (1..=1_000_000).collect();
    let tong = AtomicU64::new(0);

    // thread::scope: cac luong con chac chan ket thuc truoc khi scope tra ve
    // -> duoc muon `du_lieu` va `tong` truc tiep.
    thread::scope(|s| {
        for phan in du_lieu.chunks(250_000) {
            let tong = &tong;
            s.spawn(move || {
                let t: u64 = phan.iter().sum();
                tong.fetch_add(t, Ordering::Relaxed);
            });
        }
    });
    println!("tong song song = {}", tong.load(Ordering::Relaxed));

    // update (1.95): doc-sua-ghi nguyen tu bang closure (vong CAS ben trong)
    let max_thay = AtomicUsize::new(0);
    thread::scope(|s| {
        for gia_tri in [17usize, 3, 42, 8] {
            let m = &max_thay;
            s.spawn(move || {
                m.update(Ordering::AcqRel, Ordering::Acquire, |cu| cu.max(gia_tri));
            });
        }
    });
    println!("max qua update = {}", max_thay.load(Ordering::Acquire));

    // RwLock: nhieu doc dong thoi, mot ghi
    let bang = RwLock::new(vec![1, 2, 3]);
    thread::scope(|s| {
        s.spawn(|| println!("doc: {:?}", bang.read().unwrap().len()));
        s.spawn(|| bang.write().unwrap().push(4));
    });
    println!("sau ghi: {:?}", bang.read().unwrap());

    println!("ngon ngu: {:?}", *CAU_HINH);
    println!("lan 2: {:?}", CAU_HINH.len());
}

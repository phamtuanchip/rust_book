//! Thread + channel (truyen thong diep) va Arc<Mutex<T>> (chia se trang thai).
//! Send/Sync dam bao luc bien dich: khong the vo tinh chia se du lieu khong an toan giua cac luong.

use std::sync::{Arc, Mutex, mpsc};
use std::thread;

fn main() {
    // 1. Channel: nhieu producer -> 1 consumer
    let (tx, rx) = mpsc::channel();
    let mut tay_cam = Vec::new();
    for id in 0..3 {
        let tx = tx.clone();
        tay_cam.push(thread::spawn(move || {
            let tong: u64 = (id * 1000..(id + 1) * 1000).sum();
            tx.send((id, tong)).unwrap();
        }));
    }
    drop(tx); // dong dau gui cuoi cung de vong lap nhan ket thuc
    let mut ket_qua: Vec<(u64, u64)> = rx.iter().collect();
    ket_qua.sort();
    println!("ket qua tung luong: {ket_qua:?}");
    for t in tay_cam {
        t.join().unwrap();
    }

    // 2. Arc<Mutex<T>>: chia se va sua cung mot du lieu
    let bo_dem = Arc::new(Mutex::new(0u64));
    let ds: Vec<_> = (0..8)
        .map(|_| {
            let bd = Arc::clone(&bo_dem);
            thread::spawn(move || {
                for _ in 0..10_000 {
                    *bd.lock().unwrap() += 1; // khoa tu mo khi guard bi drop
                }
            })
        })
        .collect();
    ds.into_iter().for_each(|t| t.join().unwrap());
    println!("bo dem = {} (dung 80000, khong data race)", bo_dem.lock().unwrap());

    // 3. Thu truyen Rc sang luong khac -> LOI bien dich: Rc khong phai Send
    // let rc = std::rc::Rc::new(1);
    // thread::spawn(move || println!("{rc}")); // E0277: `Rc<i32>` cannot be sent between threads safely
}

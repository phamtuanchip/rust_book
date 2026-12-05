//! async/await voi Tokio: hang nghin tac vu I/O tren vai luong he dieu hanh.
//! Future trong Rust la "luoi": khong lam gi cho den khi duoc .await hoac giao cho runtime.

use std::time::{Duration, Instant};
use tokio::sync::mpsc;
use tokio::time::sleep;

async fn goi_dich_vu(ten: &str, tre_ms: u64) -> String {
    sleep(Duration::from_millis(tre_ms)).await; // gia lap I/O mang
    format!("{ten} xong sau {tre_ms}ms")
}

#[tokio::main]
async fn main() {
    // 1. Tuan tu vs dong thoi
    let t = Instant::now();
    let a = goi_dich_vu("A", 100).await;
    let b = goi_dich_vu("B", 100).await;
    println!("tuan tu: {a}, {b} -> ~{}ms", t.elapsed().as_millis() / 100 * 100);

    let t = Instant::now();
    let (a, b) = tokio::join!(goi_dich_vu("A", 100), goi_dich_vu("B", 100));
    println!("join!  : {a}, {b} -> ~{}ms", t.elapsed().as_millis() / 100 * 100);

    // 2. 10_000 tac vu nhe: moi tac vu chi vai tram byte, khong phai 1 luong OS
    let t = Instant::now();
    let mut tasks = tokio::task::JoinSet::new();
    for i in 0..10_000u64 {
        tasks.spawn(async move {
            sleep(Duration::from_millis(50)).await;
            i
        });
    }
    let mut tong = 0;
    while let Some(r) = tasks.join_next().await {
        tong += r.unwrap();
    }
    println!("10000 task, tong id = {tong}, ~{}ms (khong phai 10000 x 50ms)", t.elapsed().as_millis() / 50 * 50);

    // 3. timeout + select!: huy tac vu cham
    let ket_qua = tokio::time::timeout(Duration::from_millis(50), goi_dich_vu("cham", 500)).await;
    println!("timeout: {}", if ket_qua.is_err() { "het gio, future bi huy" } else { "kip" });

    // 4. async closure (Rust 1.85) + channel
    let (tx, mut rx) = mpsc::channel::<String>(8);
    {
        let gui = async |msg: &str| tx.send(msg.to_uppercase()).await.unwrap();
        gui("xin").await;
        gui("chao").await;
    } // closure (dang muon tx) het scope
    drop(tx); // dong kenh de vong nhan ket thuc
    let mut nhan = vec![];
    while let Some(m) = rx.recv().await {
        nhan.push(m);
    }
    println!("nhan: {nhan:?}");
}

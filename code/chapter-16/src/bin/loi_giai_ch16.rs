//! Loi giai chuong 16: gioi han song song (bai 1), select uu tien (bai 2), thu lai co timeout (bai 5).
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;
use tokio::sync::{Semaphore, mpsc};
use tokio::task::JoinSet;
use tokio::time::{sleep, timeout};

async fn tai_co_gioi_han(so_viec: usize, toi_da: usize) -> (usize, usize) {
    let cua = Arc::new(Semaphore::new(toi_da));
    let dang_chay = Arc::new(AtomicUsize::new(0));
    let dinh = Arc::new(AtomicUsize::new(0));
    let mut nhom = JoinSet::new();
    for i in 0..so_viec {
        let (cua, dang_chay, dinh) = (Arc::clone(&cua), Arc::clone(&dang_chay), Arc::clone(&dinh));
        nhom.spawn(async move {
            let _ve = cua.acquire().await.unwrap(); // tra ve khi `_ve` bi drop
            dinh.fetch_max(dang_chay.fetch_add(1, Ordering::SeqCst) + 1, Ordering::SeqCst);
            sleep(Duration::from_millis(5)).await;
            dang_chay.fetch_sub(1, Ordering::SeqCst);
            i
        });
    }
    (nhom.join_all().await.len(), dinh.load(Ordering::SeqCst))
}

async fn uu_tien() -> Vec<&'static str> {
    let (gui_khan, mut khan) = mpsc::channel(8);
    let (gui_thuong, mut thuong) = mpsc::channel(8);
    for m in ["thuong 1", "thuong 2"] {
        gui_thuong.send(m).await.unwrap();
    }
    gui_khan.send("KHAN").await.unwrap();
    drop((gui_khan, gui_thuong));
    let mut thu_tu = vec![];
    loop {
        tokio::select! {
            biased; // xet nhanh tu tren xuong thay vi ngau nhien
            Some(m) = khan.recv() => thu_tu.push(m),
            Some(m) = thuong.recv() => thu_tu.push(m),
            else => return thu_tu, // ca hai kenh da dong
        }
    }
}

// Ngan hang gia lap: hai lan dau treo, lan thu ba tra loi
async fn ngan_hang(lan: u32) -> &'static str {
    if lan < 3 {
        sleep(Duration::from_secs(60)).await;
    }
    "da thanh toan"
}

async fn hoi_trang_thai() -> Result<(&'static str, u32), &'static str> {
    let mut cho = Duration::from_millis(10);
    for lan in 1..=3 {
        match timeout(Duration::from_millis(50), ngan_hang(lan)).await {
            Ok(kq) => return Ok((kq, lan)),
            Err(_) if lan < 3 => {
                sleep(cho).await;
                cho *= 2;
            }
            Err(_) => {}
        }
    }
    Err("ngan hang khong tra loi")
}

#[tokio::main]
async fn main() {
    let (xong, dinh) = tai_co_gioi_han(100, 10).await;
    assert!(dinh <= 10);
    println!("bai 1: {xong} viec xong, cung luc khong qua 10: {}", dinh <= 10);
    println!("bai 2: {:?}", uu_tien().await);
    println!("bai 5: {:?}", hoi_trang_thai().await);
}

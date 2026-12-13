//! Loi giai chuong 24: LRU co phuong thuc doc (bai 1) va chia 16 manh, moi manh mot khoa (bai 2).
use std::collections::HashMap;
use std::hint::black_box;
use std::sync::Mutex;
use std::thread;
use std::time::Instant;

const KHONG: usize = usize::MAX;

struct Nut {
    khoa: u64,
    gia_tri: u64,
    truoc: usize,
    sau: usize,
}

struct Lru {
    vi_tri: HashMap<u64, usize>,
    nut: Vec<Nut>,
    dau: usize,
    cuoi: usize,
    suc_chua: usize,
}

impl Lru {
    fn new(suc_chua: usize) -> Self {
        Lru { vi_tri: HashMap::with_capacity(suc_chua), nut: Vec::with_capacity(suc_chua), dau: KHONG, cuoi: KHONG, suc_chua }
    }
    fn go(&mut self, i: usize) {
        let Nut { truoc, sau, .. } = self.nut[i];
        if truoc == KHONG { self.dau = sau } else { self.nut[truoc].sau = sau }
        if sau == KHONG { self.cuoi = truoc } else { self.nut[sau].truoc = truoc }
    }
    fn dat_len_dau(&mut self, i: usize) {
        (self.nut[i].truoc, self.nut[i].sau) = (KHONG, self.dau);
        if self.dau == KHONG { self.cuoi = i } else { self.nut[self.dau].truoc = i }
        self.dau = i;
    }
    /// Bai 1. Doc cung la "dung", nen phai doi thu tu: vi vay can &mut self, va can khoa doc quyen.
    fn doc(&mut self, khoa: u64) -> Option<u64> {
        let i = *self.vi_tri.get(&khoa)?;
        self.go(i);
        self.dat_len_dau(i);
        Some(self.nut[i].gia_tri)
    }
    fn ghi(&mut self, khoa: u64, gia_tri: u64) {
        if self.doc(khoa).is_some() {
            self.nut[self.dau].gia_tri = gia_tri; // `doc` vua dua nut nay len dau
            return;
        }
        let moi = Nut { khoa, gia_tri, truoc: KHONG, sau: KHONG };
        let i = if self.nut.len() < self.suc_chua {
            self.nut.push(moi);
            self.nut.len() - 1
        } else {
            let i = self.cuoi;
            self.go(i);
            self.vi_tri.remove(&self.nut[i].khoa);
            self.nut[i] = moi;
            i
        };
        self.vi_tri.insert(khoa, i);
        self.dat_len_dau(i);
    }
}

/// Chay 8 luong, moi luong 400 nghin thao tac (80% doc, 20% ghi). Tra ve trieu thao tac moi giay.
fn do_thong_luong(so_manh: u64) -> f64 {
    const LUONG: u64 = 8;
    const VIEC: u64 = 400_000;
    let manh: Vec<Mutex<Lru>> = (0..so_manh).map(|_| Mutex::new(Lru::new(160_000 / so_manh as usize))).collect();
    let t = Instant::now();
    thread::scope(|s| {
        for l in 0..LUONG {
            let manh = &manh;
            s.spawn(move || {
                let mut h = 0x9E37_79B9_7F4A_7C15 ^ (l + 1);
                for _ in 0..VIEC {
                    h ^= h << 13;
                    h ^= h >> 7;
                    h ^= h << 17;
                    let khoa = h % 200_000;
                    let mut m = manh[(khoa % so_manh) as usize].lock().unwrap();
                    if h >> 32 & 1023 < 819 { black_box(m.doc(khoa)); } else { m.ghi(khoa, h) }
                }
            });
        }
    });
    (LUONG * VIEC) as f64 / t.elapsed().as_secs_f64() / 1e6
}

fn main() {
    let mut c = Lru::new(2);
    c.ghi(1, 10);
    c.ghi(2, 20);
    c.doc(1); // 1 vua duoc dung, nen 2 thanh phan tu cu nhat
    c.ghi(3, 30);
    println!("bai 1: {:?} {:?} {:?}", c.doc(1), c.doc(2), c.doc(3));
    assert_eq!((c.doc(1), c.doc(2), c.doc(3)), (Some(10), None, Some(30)));

    for so_manh in [1, 4, 16, 64] {
        println!("bai 2: {so_manh:2} manh {:6.1} trieu thao tac/giay", do_thong_luong(so_manh));
    }
}

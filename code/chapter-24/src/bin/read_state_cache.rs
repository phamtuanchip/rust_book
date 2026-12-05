//! Mo phong dich vu "Read States" kieu Discord: cache LRU giu trang thai "da doc toi tin nhan nao"
//! cua hang trieu cap (nguoi dung, kenh). Rust khong co GC -> do tre moi thao tac on dinh,
//! khong co dot tang vot dinh ky do bo thu gom rac quet heap.

use std::collections::HashMap;
use std::time::Instant;

/// LRU co dinh dung luong: HashMap + danh sach lien ket doi luu bang chi so trong Vec (khong con tro, khong unsafe).
struct Lru {
    map: HashMap<u64, usize>,
    nut: Vec<Nut>,
    dau: usize, // moi dung nhat
    cuoi: usize, // cu nhat -> bi day ra
    suc_chua: usize,
}
struct Nut {
    khoa: u64,
    tin_cuoi: u64,
    truoc: usize,
    sau: usize,
}
const KHONG: usize = usize::MAX;

impl Lru {
    fn new(suc_chua: usize) -> Self {
        Lru { map: HashMap::with_capacity(suc_chua), nut: Vec::with_capacity(suc_chua), dau: KHONG, cuoi: KHONG, suc_chua }
    }
    fn tach(&mut self, i: usize) {
        let (t, s) = (self.nut[i].truoc, self.nut[i].sau);
        if t != KHONG { self.nut[t].sau = s } else { self.dau = s }
        if s != KHONG { self.nut[s].truoc = t } else { self.cuoi = t }
    }
    fn len_dau(&mut self, i: usize) {
        self.nut[i].truoc = KHONG;
        self.nut[i].sau = self.dau;
        if self.dau != KHONG { self.nut[self.dau].truoc = i }
        self.dau = i;
        if self.cuoi == KHONG { self.cuoi = i }
    }
    /// Cap nhat "da doc toi tin nhan `tin`" cho khoa (nguoi dung, kenh).
    fn danh_dau_da_doc(&mut self, khoa: u64, tin: u64) {
        if let Some(&i) = self.map.get(&khoa) {
            self.nut[i].tin_cuoi = self.nut[i].tin_cuoi.max(tin);
            self.tach(i);
            self.len_dau(i);
            return;
        }
        let i = if self.nut.len() < self.suc_chua {
            self.nut.push(Nut { khoa, tin_cuoi: tin, truoc: KHONG, sau: KHONG });
            self.nut.len() - 1
        } else {
            // Day ra phan tu cu nhat va TAI SU DUNG o nho cua no: khong cap phat moi
            let i = self.cuoi;
            self.tach(i);
            self.map.remove(&self.nut[i].khoa);
            self.nut[i].khoa = khoa;
            self.nut[i].tin_cuoi = tin;
            i
        };
        self.map.insert(khoa, i);
        self.len_dau(i);
    }
}

fn main() {
    let suc_chua = 1_000_000;
    let mut cache = Lru::new(suc_chua);
    let mut s: u64 = 42;
    let mut ngau_nhien = move || {
        s ^= s << 13;
        s ^= s >> 7;
        s ^= s << 17;
        s
    };

    // 5 trieu thao tac tren 2 trieu khoa (cache chi chua 1 trieu -> lien tuc day ra)
    let lo = 1000;
    let mut do_tre_lo = Vec::new(); // micro giay cho moi lo 1000 thao tac
    let t_tong = Instant::now();
    for _ in 0..5_000 {
        let t = Instant::now();
        for _ in 0..lo {
            let r = ngau_nhien();
            cache.danh_dau_da_doc(r % 2_000_000, r >> 32);
        }
        do_tre_lo.push(t.elapsed().as_secs_f64() * 1e6);
    }
    let tong_ms = t_tong.elapsed().as_millis();
    do_tre_lo.sort_by(f64::total_cmp);
    let p = |q: f64| do_tre_lo[((do_tre_lo.len() - 1) as f64 * q) as usize];
    println!("5 trieu cap nhat, cache {} phan tu, tong {tong_ms} ms", cache.map.len());
    println!("do tre moi lo 1000 thao tac (us): p50 {:.0} | p99 {:.0} | p99.9 {:.0} | max {:.0}", p(0.5), p(0.99), p(0.999), p(1.0));
    println!("(so do phu thuoc may; dieu dang chu y la khong co dot tang dinh ky do GC)");
}

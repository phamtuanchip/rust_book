//! Loi giai chuong 15.
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, mpsc};
use std::thread;

// Bai 1: moi luong mot bang rieng, gop o cuoi
fn dem_tu(tai_lieu: &[&str]) -> BTreeMap<String, u32> {
    thread::scope(|s| {
        let luong: Vec<_> = tai_lieu
            .iter()
            .map(|van_ban| {
                s.spawn(|| {
                    let mut dem = BTreeMap::new();
                    for tu in van_ban.split_whitespace() {
                        *dem.entry(tu.to_lowercase()).or_insert(0) += 1;
                    }
                    dem
                })
            })
            .collect(); // phai collect de MOI luong deu chay truoc khi join
        luong.into_iter().flat_map(|l| l.join().unwrap()).fold(BTreeMap::new(), |mut m, (tu, n)| {
            *m.entry(tu).or_insert(0) += n;
            m
        })
    })
}

// Bai 2
type Viec = Box<dyn FnOnce() + Send>;

struct NhomTho {
    gui: Option<mpsc::Sender<Viec>>,
    tho: Vec<thread::JoinHandle<()>>,
}

impl NhomTho {
    fn new(n: usize) -> Self {
        let (gui, nhan) = mpsc::channel::<Viec>();
        let nhan = Arc::new(Mutex::new(nhan));
        let tho = (0..n)
            .map(|_| {
                let nhan = Arc::clone(&nhan);
                thread::spawn(move || {
                    loop {
                        // Khoa chi giu trong cau lenh nay, khong giu luc lam viec
                        let viec = nhan.lock().unwrap().recv();
                        let Ok(viec) = viec else { break };
                        viec();
                    }
                })
            })
            .collect();
        NhomTho { gui: Some(gui), tho }
    }
    fn giao(&self, viec: impl FnOnce() + Send + 'static) {
        self.gui.as_ref().unwrap().send(Box::new(viec)).unwrap();
    }
}

impl Drop for NhomTho {
    fn drop(&mut self) {
        drop(self.gui.take()); // dong kenh -> recv tra Err -> tho nghi
        for t in self.tho.drain(..) {
            t.join().unwrap();
        }
    }
}

// Bai 4: luon khoa tai khoan co ma nho hon truoc, nen khong bao gio cho vong
struct TaiKhoan {
    ma: u32,
    so_du: Mutex<i64>,
}

fn chuyen(tu: &TaiKhoan, sang: &TaiKhoan, so_tien: i64) {
    assert_ne!(tu.ma, sang.ma, "khoa hai lan cung mot mutex la tu khoa minh");
    let (truoc, sau) = if tu.ma < sang.ma { (tu, sang) } else { (sang, tu) };
    let mut a = truoc.so_du.lock().unwrap();
    let mut b = sau.so_du.lock().unwrap();
    let (nguon, dich) = if tu.ma < sang.ma { (&mut a, &mut b) } else { (&mut b, &mut a) };
    **nguon -= so_tien;
    **dich += so_tien;
}

fn main() {
    println!("bai 1: {:?}", dem_tu(&["rust nhanh", "Rust an toan", "nhanh va an toan"]));

    // Bai 2 + 3: 8 tho lam 5000 viec, bo dem khong bao gio vuot 1000
    let dem = Arc::new(AtomicU64::new(0));
    let nhom = NhomTho::new(8);
    for _ in 0..5000 {
        let dem = Arc::clone(&dem);
        nhom.giao(move || {
            dem.update(Ordering::Relaxed, Ordering::Relaxed, |n| (n + 1).min(1000));
        });
    }
    drop(nhom); // cho moi viec xong
    println!("bai 2 va 3: {}", dem.load(Ordering::Relaxed));

    let (a, b) = (TaiKhoan { ma: 1, so_du: Mutex::new(1000) }, TaiKhoan { ma: 2, so_du: Mutex::new(1000) });
    thread::scope(|s| {
        s.spawn(|| (0..10_000).for_each(|_| chuyen(&a, &b, 1)));
        s.spawn(|| (0..10_000).for_each(|_| chuyen(&b, &a, 1)));
    });
    println!("bai 4: {} va {}", a.so_du.lock().unwrap(), b.so_du.lock().unwrap());
}

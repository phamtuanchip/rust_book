//! Loi giai chuong 27: quicksort bang rayon::join (bai 1) va false sharing (bai 4).
use rayon::prelude::*;
use std::sync::atomic::{AtomicU64, Ordering};
use std::thread;
use std::time::Instant;

fn quicksort<T: Ord + Send>(xs: &mut [T]) {
    if xs.len() <= 5_000 {
        xs.sort_unstable(); // khoi nho: chia tiep ton hon la lam luon
        return;
    }
    let (giua, cuoi) = (xs.len() / 2, xs.len() - 1);
    xs.swap(giua, cuoi);
    let mut ranh = 0;
    for i in 0..cuoi {
        if xs[i] < xs[cuoi] {
            xs.swap(i, ranh);
            ranh += 1;
        }
    }
    xs.swap(ranh, cuoi);
    // Hai nua khong giao nhau, nen hai luong cung sua duoc
    let (trai, phai) = xs.split_at_mut(ranh);
    rayon::join(|| quicksort(trai), || quicksort(&mut phai[1..]));
}

fn ms(f: impl FnOnce()) -> f64 {
    let t = Instant::now();
    f();
    t.elapsed().as_secs_f64() * 1e3
}

#[derive(Default)]
#[repr(align(128))] // moi bo dem mot cache line rieng
struct CoDem(AtomicU64);

fn dem<T: Default + Sync>(lay: fn(&T) -> &AtomicU64) -> f64 {
    let o: [T; 4] = std::array::from_fn(|_| T::default());
    let t = ms(|| {
        thread::scope(|s| {
            for x in &o {
                s.spawn(move || (0..5_000_000).for_each(|_| { lay(x).fetch_add(1, Ordering::Relaxed); }));
            }
        });
    });
    assert_eq!(o.iter().map(|x| lay(x).load(Ordering::Relaxed)).sum::<u64>(), 20_000_000);
    t
}

fn main() {
    let goc: Vec<u64> = (0..3_000_000u64).map(|i| i.wrapping_mul(0x9E37_79B9_7F4A_7C15) >> 20).collect();
    let (mut a, mut b, mut c) = (goc.clone(), goc.clone(), goc);
    let t1 = ms(|| a.sort_unstable());
    let t2 = ms(|| quicksort(&mut b));
    let t3 = ms(|| c.par_sort_unstable());
    assert!(a == b && a == c);
    println!("bai 1: sort_unstable {t1:.0} ms | quicksort + join {t2:.0} ms | par_sort_unstable {t3:.0} ms");

    let chung = dem::<AtomicU64>(|x| x);
    let rieng = dem::<CoDem>(|x| &x.0);
    println!("bai 4: chung cache line {chung:.0} ms | moi bo dem mot line {rieng:.0} ms");
}

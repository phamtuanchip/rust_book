//! Loi giai chuong 21: algebraic f64 (bai 1) va chia khoi ma tran (bai 3).
use std::hint::black_box;
use std::time::Instant;

const N: usize = 2048;
const KHOI: usize = 64;

// Lay trung vi cua 9 lan do, sau 2 lan lam nong
fn do_ms<T>(mut f: impl FnMut() -> T) -> f64 {
    let mut ms: Vec<f64> = (0..11)
        .map(|_| {
            let t = Instant::now();
            black_box(f());
            t.elapsed().as_secs_f64() * 1e3
        })
        .skip(2)
        .collect();
    ms.sort_by(f64::total_cmp);
    ms[ms.len() / 2]
}

fn theo_hang(m: &[u32]) -> u64 {
    (0..N).map(|h| (0..N).map(|c| u64::from(m[h * N + c])).sum::<u64>()).sum()
}

fn theo_cot(m: &[u32]) -> u64 {
    (0..N).map(|c| (0..N).map(|h| u64::from(m[h * N + c])).sum::<u64>()).sum()
}

// Van di theo cot, nhung chi trong mot khoi 64 x 64 (16 KB, vua cache L1)
fn theo_cot_chia_khoi(m: &[u32]) -> u64 {
    let mut tong = 0;
    for h0 in (0..N).step_by(KHOI) {
        for c0 in (0..N).step_by(KHOI) {
            for c in c0..c0 + KHOI {
                for h in h0..h0 + KHOI {
                    tong += u64::from(m[h * N + c]);
                }
            }
        }
    }
    tong
}

fn main() {
    let m: Vec<u32> = (0..(N * N) as u32).map(|i| i % 1000).collect();
    assert_eq!(theo_hang(&m), theo_cot(&m));
    assert_eq!(theo_hang(&m), theo_cot_chia_khoi(&m));
    println!("theo hang            {:7.2} ms", do_ms(|| theo_hang(black_box(&m))));
    println!("theo cot             {:7.2} ms", do_ms(|| theo_cot(black_box(&m))));
    println!("theo cot, chia khoi  {:7.2} ms", do_ms(|| theo_cot_chia_khoi(black_box(&m))));

    let xs: Vec<f64> = (0..1_000_000).map(|i| f64::from(i % 100) * 0.04).collect();
    let tuan_tu = |xs: &[f64]| xs.iter().fold(0.0f64, |t, x| t + x);
    let dai_so = |xs: &[f64]| xs.iter().fold(0.0f64, |t, x| t.algebraic_add(*x));
    println!("f64 tuan tu          {:7.2} ms", do_ms(|| tuan_tu(black_box(&xs))));
    println!("f64 algebraic_add    {:7.2} ms", do_ms(|| dai_so(black_box(&xs))));
    println!("lech nhau {:.1e}", (tuan_tu(&xs) - dai_so(&xs)).abs());
}

//! Song song du lieu tren CPU voi Rayon: par_iter, join (fork-join), par_sort.
//! Doi `.iter()` thanh `.par_iter()` - borrow checker van dam bao khong co data race.

use rayon::prelude::*;
use std::time::Instant;

fn mandelbrot(cx: f64, cy: f64, max: u32) -> u32 {
    let (mut x, mut y, mut i) = (0.0, 0.0, 0);
    while x * x + y * y <= 4.0 && i < max {
        (x, y) = (x * x - y * y + cx, 2.0 * x * y + cy);
        i += 1;
    }
    i
}

// Fork-join: chia doi de quy, hai nua chay song song khi co luong ranh (work stealing)
fn tong_de_quy(xs: &[u64]) -> u64 {
    if xs.len() <= 10_000 {
        return xs.iter().sum();
    }
    let (a, b) = xs.split_at(xs.len() / 2);
    let (ta, tb) = rayon::join(|| tong_de_quy(a), || tong_de_quy(b));
    ta + tb
}

fn main() {
    let (w, h, max) = (1600usize, 1200usize, 500);
    let diem = |idx: usize| {
        let (px, py) = (idx % w, idx / w);
        mandelbrot(px as f64 / w as f64 * 3.5 - 2.5, py as f64 / h as f64 * 2.4 - 1.2, max)
    };

    let t = Instant::now();
    let a: Vec<u32> = (0..w * h).map(diem).collect();
    let ms1 = t.elapsed().as_secs_f64() * 1e3;
    let t = Instant::now();
    let b: Vec<u32> = (0..w * h).into_par_iter().map(diem).collect();
    let ms2 = t.elapsed().as_secs_f64() * 1e3;
    assert_eq!(a, b);
    println!("Mandelbrot {w}x{h}: tuan tu {ms1:.0} ms, par_iter {ms2:.0} ms ({:.1}x, {} luong)", ms1 / ms2, rayon::current_num_threads());

    // In anh nho bang ky tu (thu nho 40 lan)
    for y in (0..h).step_by(80) {
        let dong: String = (0..w).step_by(32).map(|x| if b[y * w + x] >= max { '#' } else if b[y * w + x] > 20 { '+' } else { '.' }).collect();
        println!("{dong}");
    }

    let xs: Vec<u64> = (1..=10_000_000).collect();
    println!("tong fork-join = {}", tong_de_quy(&xs));

    let mut v: Vec<u64> = (0..5_000_000u64).map(|i| i.wrapping_mul(2_654_435_761) % 1_000_003).collect();
    let t = Instant::now();
    v.par_sort_unstable();
    println!("par_sort 5 trieu so: {:.0} ms, da sap xep: {}", t.elapsed().as_secs_f64() * 1e3, v.is_sorted());
}

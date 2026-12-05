//! Do va toi uu hieu nang: black_box chong toi uu "an gian", cache locality,
//! vector hoa so thuc voi algebraic_add (Rust 1.98) va SIMD tuong minh qua std::arch + phat hien CPU luc chay.

use std::hint::black_box;
use std::time::Instant;

fn do_thoi_gian<F: FnMut() -> R, R>(ten: &str, lan: u32, mut f: F) -> f64 {
    let _ = black_box(f()); // lam nong
    let t = Instant::now();
    for _ in 0..lan {
        black_box(f());
    }
    let ms = t.elapsed().as_secs_f64() * 1e3 / lan as f64;
    println!("{ten:<38} {ms:8.3} ms");
    ms
}

// Cong tuan tu chuan IEEE: trinh bien dich KHONG duoc doi thu tu cong -> kho vector hoa
fn tong_thuong(xs: &[f32]) -> f32 {
    xs.iter().fold(0.0, |s, &x| s + x)
}
// algebraic_add: cho phep ket hop lai (reassociate) -> LLVM duoc vector hoa
fn tong_algebraic(xs: &[f32]) -> f32 {
    xs.iter().fold(0.0, |s: f32, &x| s.algebraic_add(x))
}

#[cfg(target_arch = "x86_64")]
fn tong_avx2(xs: &[f32]) -> Option<f32> {
    if !is_x86_feature_detected!("avx2") {
        return None;
    }
    #[target_feature(enable = "avx2")]
    fn trong(xs: &[f32]) -> f32 {
        use std::arch::x86_64::*;
        let mut acc = _mm256_setzero_ps();
        let (khoi, du) = xs.as_chunks::<8>();
        for k in khoi {
            // SAFETY: k co dung 8 f32; loadu khong yeu cau can chinh.
            acc = _mm256_add_ps(acc, unsafe { _mm256_loadu_ps(k.as_ptr()) });
        }
        let mut mang = [0f32; 8];
        // SAFETY: mang co 8 phan tu.
        unsafe { _mm256_storeu_ps(mang.as_mut_ptr(), acc) };
        mang.iter().sum::<f32>() + du.iter().sum::<f32>()
    }
    // SAFETY: da kiem tra CPU ho tro avx2 o tren.
    Some(unsafe { trong(xs) })
}
#[cfg(not(target_arch = "x86_64"))]
fn tong_avx2(_: &[f32]) -> Option<f32> {
    None
}

fn main() {
    let n = 4_000_000;
    let xs: Vec<f32> = (0..n).map(|i| (i % 100) as f32 * 0.01).collect();

    let t1 = do_thoi_gian("tong f32 tuan tu (IEEE)", 20, || tong_thuong(black_box(&xs)));
    let t2 = do_thoi_gian("tong f32 algebraic_add (vector hoa)", 20, || tong_algebraic(black_box(&xs)));
    if tong_avx2(&xs).is_some() {
        do_thoi_gian("tong f32 AVX2 tuong minh", 20, || tong_avx2(black_box(&xs)));
    } else {
        println!("CPU khong co AVX2 (hoac khong phai x86_64): bo qua");
    }
    println!("algebraic nhanh gap ~{:.1} lan", t1 / t2);
    println!("ket qua: {:.1} / {:.1}", tong_thuong(&xs), tong_algebraic(&xs));

    // Cache: duyet ma tran theo hang (lien tuc) vs theo cot (nhay coc)
    let m = 2048;
    let a: Vec<u32> = (0..m * m).map(|i| i as u32).collect();
    let h = do_thoi_gian("duyet theo hang (than thien cache)", 5, || {
        let a = black_box(&a); // ngan trinh bien dich tinh truoc ket qua ngoai vong do
        let mut s = 0u64;
        for i in 0..m {
            for j in 0..m {
                s += a[i * m + j] as u64;
            }
        }
        s
    });
    let c = do_thoi_gian("duyet theo cot (cache miss)", 5, || {
        let a = black_box(&a);
        let mut s = 0u64;
        for j in 0..m {
            for i in 0..m {
                s += a[i * m + j] as u64;
            }
        }
        s
    });
    println!("theo cot cham hon ~{:.1} lan", c / h);
}

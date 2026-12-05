//! Nhan ma tran 1024x1024: CPU (1 luong) vs GPU naive vs GPU tiled (bo nho chia se).
//! Thoi gian phu thuoc may; sach in ket qua do tren may tac gia.

use chapter_29::Gpu;
use std::time::Instant;

const SHADER: &str = include_str!("../shaders/matmul.wgsl");
const N: u32 = 1024;

#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct Params {
    n: u32,
}

fn cpu_matmul(a: &[f32], b: &[f32], n: usize) -> Vec<f32> {
    let mut c = vec![0f32; n * n];
    // Thu tu i-k-j: duyet B theo hang -> than thien voi cache CPU.
    for i in 0..n {
        for k in 0..n {
            let aik = a[i * n + k];
            for j in 0..n {
                c[i * n + j] += aik * b[k * n + j];
            }
        }
    }
    c
}

fn max_diff(x: &[f32], y: &[f32]) -> f32 {
    x.iter().zip(y).map(|(p, q)| (p - q).abs()).fold(0.0, f32::max)
}

fn main() {
    let Some(gpu) = Gpu::new() else {
        println!("Khong co GPU/adapter: bo qua vi du.");
        return;
    };
    let size = match std::env::args().nth(1) {
        Some(s) => s.parse::<u32>().expect("kich thuoc ma tran phai la so nguyen duong"),
        None => N,
    };
    assert!((1..=N).contains(&size), "kich thuoc nam trong 1..={N}");
    let n = size as usize;
    // Gia tri nho, lap lai -> tong chinh xac trong f32, de so sanh.
    let a: Vec<f32> = (0..n * n).map(|i| (i % 7) as f32 - 3.0).collect();
    let b: Vec<f32> = (0..n * n).map(|i| (i % 5) as f32 - 2.0).collect();

    let t = Instant::now();
    let cpu = cpu_matmul(&a, &b, n);
    let cpu_ms = t.elapsed().as_secs_f64() * 1e3;

    let buf_a = gpu.storage("a", &a, false);
    let buf_b = gpu.storage("b", &b, false);
    let buf_c = gpu.storage("c", &vec![0f32; n * n], true);
    let params = gpu.uniform("params", &Params { n: size });
    let groups = (size.div_ceil(16), size.div_ceil(16), 1);
    let bufs = [&buf_a, &buf_b, &buf_c, &params];

    // Chay mot lan de "lam nong" (bien dich shader, khoi tao driver) roi moi do.
    for entry in ["naive", "tiled"] {
        let _: Vec<f32> = gpu.run(SHADER, entry, &bufs, groups, &buf_c);
        let t = Instant::now();
        let out: Vec<f32> = gpu.run(SHADER, entry, &bufs, groups, &buf_c);
        let ms = t.elapsed().as_secs_f64() * 1e3;
        assert_eq!(out.len(), cpu.len(), "so phan tu {entry}");
        assert!(out.iter().all(|x| x.is_finite()), "ket qua {entry} khong huu han");
        let err = max_diff(&out, &cpu);
        assert_eq!(err, 0.0, "ket qua {entry} khac CPU; kich thuoc {size}");
        println!("GPU {entry:<5}: {ms:8.2} ms (gom ca doc ket qua ve CPU), sai lech toi da {err}");
    }
    println!("CPU 1 luong: {cpu_ms:8.2} ms");
    println!("Phep tinh: {:.2} GFLOP", 2.0 * (n as f64).powi(3) / 1e9);
}

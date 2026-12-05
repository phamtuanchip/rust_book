//! Suy luan (inference) mot mang MLP 2 lop tren GPU cho 8192 mau cung luc:
//!   64 dac trung -> 256 neuron an (ReLU) -> 10 lop dau ra -> argmax.
//! Diem then chot cua cac framework ML that (Burn, Candle...): du lieu trung gian (lop an)
//! nam YEN tren GPU giua hai lop, chi ket qua cuoi moi chep ve CPU.

use chapter_29::Gpu;
use std::time::Instant;

const SHADER: &str = include_str!("../shaders/dense.wgsl");
const BATCH: u32 = 8192;
const IN: u32 = 64;
const HIDDEN: u32 = 256;
const OUT: u32 = 10;

#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct Dims {
    batch: u32,
    inp: u32,
    out: u32,
    relu: u32,
}

/// So gia ngau nhien tat dinh (LCG) de ket qua lap lai duoc giua cac lan chay.
fn pseudo(n: usize, seed: u32) -> Vec<f32> {
    let mut s = seed;
    (0..n)
        .map(|_| {
            s = s.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            ((s >> 8) as f32 / (1u32 << 24) as f32) - 0.5
        })
        .collect()
}

fn dense_cpu(x: &[f32], w: &[f32], b: &[f32], batch: usize, inp: usize, out: usize, relu: bool) -> Vec<f32> {
    let mut y = vec![0f32; batch * out];
    for r in 0..batch {
        for j in 0..out {
            let mut acc = b[j];
            for k in 0..inp {
                acc += x[r * inp + k] * w[k * out + j];
            }
            y[r * out + j] = if relu { acc.max(0.0) } else { acc };
        }
    }
    y
}

fn argmax(row: &[f32]) -> usize {
    row.iter().enumerate().max_by(|a, b| a.1.total_cmp(b.1)).map(|(i, _)| i).unwrap()
}

fn main() {
    let Some(gpu) = Gpu::new() else {
        println!("Khong co GPU/adapter: bo qua vi du.");
        return;
    };
    let (b, i, h, o) = (BATCH as usize, IN as usize, HIDDEN as usize, OUT as usize);
    let x = pseudo(b * i, 1);
    let (w1, b1) = (pseudo(i * h, 2), pseudo(h, 3));
    let (w2, b2) = (pseudo(h * o, 4), pseudo(o, 5));

    // CPU tham chieu
    let t = Instant::now();
    let h_cpu = dense_cpu(&x, &w1, &b1, b, i, h, true);
    let y_cpu = dense_cpu(&h_cpu, &w2, &b2, b, h, o, false);
    let cpu_ms = t.elapsed().as_secs_f64() * 1e3;

    // GPU: nap trong so mot lan (giong nap model), roi chay 2 lop trong CUNG mot command buffer.
    let pipeline = gpu.pipeline(SHADER, "dense");
    let (gx, gw1, gb1) = (gpu.storage("x", &x, false), gpu.storage("w1", &w1, false), gpu.storage("b1", &b1, false));
    let (gw2, gb2) = (gpu.storage("w2", &w2, false), gpu.storage("b2", &b2, false));
    let g_hidden = gpu.storage("hidden", &vec![0f32; b * h], false); // khong bao gio ve CPU
    let g_y = gpu.storage("y", &vec![0f32; b * o], true);
    let d1 = gpu.uniform("d1", &Dims { batch: BATCH, inp: IN, out: HIDDEN, relu: 1 });
    let d2 = gpu.uniform("d2", &Dims { batch: BATCH, inp: HIDDEN, out: OUT, relu: 0 });
    let bg1 = gpu.bind(&pipeline, &[&gx, &gw1, &gb1, &g_hidden, &d1]);
    let bg2 = gpu.bind(&pipeline, &[&g_hidden, &gw2, &gb2, &g_y, &d2]);

    let infer = || -> Vec<f32> {
        let mut enc = gpu.device.create_command_encoder(&Default::default());
        {
            let mut pass = enc.begin_compute_pass(&Default::default());
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &bg1, &[]);
            pass.dispatch_workgroups(HIDDEN.div_ceil(8), BATCH.div_ceil(32), 1);
            pass.set_bind_group(0, &bg2, &[]); // lop 2 doc `hidden` ngay tren GPU
            pass.dispatch_workgroups(OUT.div_ceil(8), BATCH.div_ceil(32), 1);
        }
        gpu.queue.submit([enc.finish()]);
        gpu.read(&g_y)
    };
    let _ = infer(); // lam nong
    let t = Instant::now();
    let y_gpu = infer();
    let gpu_ms = t.elapsed().as_secs_f64() * 1e3;

    assert_eq!(y_gpu.len(), y_cpu.len(), "so logit GPU khac CPU");
    assert!(y_gpu.iter().all(|x| x.is_finite()), "logit GPU khong huu han");
    let max_err = y_gpu.iter().zip(&y_cpu).map(|(p, q)| (p - q).abs()).fold(0.0, f32::max);
    // Nguong cho bo du lieu mau; FMA va thu tu tinh co the khac giua CPU va GPU.
    assert!(max_err <= 1e-3, "sai so logit vuot nguong: {max_err}");
    let same_class = (0..b).filter(|&r| argmax(&y_gpu[r * o..][..o]) == argmax(&y_cpu[r * o..][..o])).count();
    println!("{BATCH} mau, mang {IN}->{HIDDEN}->{OUT}");
    println!("CPU: {cpu_ms:.2} ms | GPU: {gpu_ms:.2} ms");
    println!("Sai lech so thuc lon nhat: {max_err:.2e}");
    println!("Mau cho cung lop du doan: {same_class}/{BATCH}");
    println!("Lop du doan cua 8 mau dau: {:?}", (0..8).map(|r| argmax(&y_gpu[r * o..][..o])).collect::<Vec<_>>());
}

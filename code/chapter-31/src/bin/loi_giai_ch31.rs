//! Loi giai chuong 31: mang ba lop + softmax tren GPU (bai 1), gia cua viec chep du lieu
//! trung gian ve CPU (bai 2), va danh sach mau "sat nguong" can nguoi xem (bai 5).

use chapter_29::Gpu;
use std::time::Instant;

const DENSE: &str = include_str!("../shaders/dense.wgsl");
const SOFTMAX: &str = include_str!("../shaders/softmax.wgsl");
const LO: u32 = 8192;
/// So neuron: 64 dac trung, hai lop an, 10 lop dau ra.
const TANG: [u32; 4] = [64, 256, 128, 10];

#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct Dims {
    batch: u32,
    inp: u32,
    out: u32,
    relu: u32,
}

/// So gia ngau nhien tat dinh trong [-0.5, 0.5), nhan them `he_so`.
fn so_gia(n: u32, hat: u32, he_so: f32) -> Vec<f32> {
    let mut s = hat;
    (0..n)
        .map(|_| {
            s = s.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            (((s >> 8) as f32 / (1u32 << 24) as f32) - 0.5) * he_so
        })
        .collect()
}

/// Ban tham chieu tren CPU: viet don gian, de doc, de tin.
fn cpu(x: &[f32], lop: &[(Vec<f32>, Vec<f32>)]) -> Vec<f32> {
    let mut vao = x.to_vec();
    for (l, (w, b)) in lop.iter().enumerate() {
        let (i, o) = (TANG[l] as usize, TANG[l + 1] as usize);
        vao = vao
            .chunks(i)
            .flat_map(|hang| {
                (0..o).map(move |j| {
                    let z = b[j] + hang.iter().enumerate().map(|(k, v)| v * w[k * o + j]).sum::<f32>();
                    if l + 2 < TANG.len() { z.max(0.0) } else { z }
                })
            })
            .collect();
    }
    vao.chunks(TANG[3] as usize)
        .flat_map(|z| {
            let m = z.iter().copied().fold(f32::MIN, f32::max);
            let tong: f32 = z.iter().map(|v| (v - m).exp()).sum();
            z.iter().map(move |v| (v - m).exp() / tong)
        })
        .collect()
}

/// (lop co xac suat cao nhat, khoang cach toi lop dung thu hai)
fn quyet_dinh(p: &[f32]) -> (usize, f32) {
    let mut thu_tu: Vec<usize> = (0..p.len()).collect();
    thu_tu.sort_by(|&a, &b| p[b].total_cmp(&p[a]));
    (thu_tu[0], p[thu_tu[0]] - p[thu_tu[1]])
}

fn trung_vi(mut v: Vec<f64>) -> f64 {
    v.sort_by(f64::total_cmp);
    v[v.len() / 2]
}

fn main() {
    let Some(gpu) = Gpu::new() else {
        println!("Khong co GPU/adapter: bo qua vi du.");
        return;
    };
    let x = so_gia(LO * TANG[0], 1, 1.0);
    let lop: Vec<_> = (0..3)
        .map(|l| (so_gia(TANG[l] * TANG[l + 1], 2 + 2 * l as u32, 0.5), so_gia(TANG[l + 1], 3 + 2 * l as u32, 0.5)))
        .collect();

    // tam[0] la dau vao, tam[1] va tam[2] la lop an, tam[3] la logit.
    let mut tam = vec![gpu.storage("x", &x, false)];
    for o in &TANG[1..] {
        tam.push(gpu.storage("tam", &vec![0f32; (LO * o) as usize], true));
    }
    let dense = gpu.pipeline(DENSE, "dense");
    let softmax = gpu.pipeline(SOFTMAX, "softmax");
    let gan: Vec<_> = (0..3)
        .map(|l| {
            let (w, b) = (gpu.storage("w", &lop[l].0, false), gpu.storage("b", &lop[l].1, false));
            let d = Dims { batch: LO, inp: TANG[l], out: TANG[l + 1], relu: u32::from(l < 2) };
            gpu.bind(&dense, &[&tam[l], &w, &b, &tam[l + 1], &gpu.uniform("d", &d)])
        })
        .collect();
    let g_p = gpu.storage("p", &vec![0f32; (LO * TANG[3]) as usize], true);
    let gan_softmax = gpu.bind(&softmax, &[&tam[3], &g_p, &gpu.uniform("d", &[LO, TANG[3]])]);

    // `qua_cpu`: sau moi lop an, keo du lieu ve CPU roi day lai len GPU - dung cai bay "debug roi quen bo".
    let suy_luan = |qua_cpu: bool| -> Vec<f32> {
        let mut enc = gpu.device.create_command_encoder(&Default::default());
        for l in 0..3 {
            {
                let mut pass = enc.begin_compute_pass(&Default::default());
                pass.set_pipeline(&dense);
                pass.set_bind_group(0, &gan[l], &[]);
                pass.dispatch_workgroups(TANG[l + 1].div_ceil(8), LO.div_ceil(32), 1);
            }
            if qua_cpu && l < 2 {
                let day = std::mem::replace(&mut enc, gpu.device.create_command_encoder(&Default::default()));
                gpu.queue.submit([day.finish()]);
                let ve_cpu: Vec<f32> = gpu.read(&tam[l + 1]);
                gpu.queue.write_buffer(&tam[l + 1], 0, bytemuck::cast_slice(&ve_cpu));
            }
        }
        {
            let mut pass = enc.begin_compute_pass(&Default::default());
            pass.set_pipeline(&softmax);
            pass.set_bind_group(0, &gan_softmax, &[]);
            pass.dispatch_workgroups(LO.div_ceil(64), 1, 1);
        }
        gpu.queue.submit([enc.finish()]);
        gpu.read(&g_p)
    };
    let do_ms = |qua_cpu: bool| {
        suy_luan(qua_cpu); // lam nong
        trung_vi(
            (0..9)
                .map(|_| {
                    let t = Instant::now();
                    suy_luan(qua_cpu);
                    t.elapsed().as_secs_f64() * 1e3
                })
                .collect(),
        )
    };

    // Bai 1: so voi ban CPU
    let (p_gpu, p_cpu) = (suy_luan(false), cpu(&x, &lop));
    assert_eq!(p_gpu, suy_luan(true), "chep qua CPU khong duoc lam doi ket qua");
    let o = TANG[3] as usize;
    assert!(p_gpu.chunks(o).all(|p| (p.iter().sum::<f32>() - 1.0).abs() < 1e-4), "xac suat phai co tong bang 1");
    let lech = p_gpu.iter().zip(&p_cpu).map(|(a, b)| (a - b).abs()).fold(0.0, f32::max);
    assert!(lech < 1e-3, "lech {lech}");
    println!("bai 1: mang {TANG:?} + softmax, {LO} mau, xac suat lech toi da {lech:.1e}");

    // Bai 2: gia cua viec chep qua lai
    println!("bai 2: giu tren GPU {:.2} ms | chep ve CPU giua cac lop {:.2} ms", do_ms(false), do_ms(true));

    // Bai 5: mau sat nguong
    let (mut sat, mut khac, mut khac_ngoai_vung) = (0, 0, 0);
    for (g, c) in p_gpu.chunks(o).zip(p_cpu.chunks(o)) {
        let ((lop_g, cach), (lop_c, _)) = (quyet_dinh(g), quyet_dinh(c));
        let dang_ngo = cach < 0.01;
        sat += u32::from(dang_ngo);
        khac += u32::from(lop_g != lop_c);
        khac_ngoai_vung += u32::from(lop_g != lop_c && !dang_ngo);
    }
    assert_eq!(khac_ngoai_vung, 0, "bat dong chi duoc xay ra o mau sat nguong");
    println!("bai 5: {sat} mau sat nguong (cach lop thu hai duoi 0.01), {khac} mau GPU va CPU bat dong");
}

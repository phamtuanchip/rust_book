//! Loi giai chuong 29: saxpy voi uniform (bai 1), tao pipeline mot lan roi do (bai 2),
//! kernel tinh khoi 2x2 (bai 3). Thoi gian phu thuoc may.

use chapter_29::Gpu;
use std::time::Instant;

const LOI_GIAI: &str = include_str!("../shaders/loi_giai.wgsl");
const MATMUL: &str = include_str!("../shaders/matmul.wgsl");

/// Khop tung byte voi `struct Saxpy` trong WGSL: f32 roi u32, khong co dem.
#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct Saxpy {
    a: f32,
    n: u32,
}

fn bai_1(gpu: &Gpu) {
    let n = 1000u32; // co y khong chia het cho 256
    let x: Vec<f32> = (0..n).map(|i| i as f32).collect();
    let y = vec![1.0f32; n as usize];
    let (bx, by) = (gpu.storage("x", &x, false), gpu.storage("y", &y, true));
    let tham_so = gpu.uniform("s", &Saxpy { a: 2.0, n });
    let nhom = n.div_ceil(256);
    let kq: Vec<f32> = gpu.run(LOI_GIAI, "saxpy", &[&bx, &by, &tham_so], (nhom, 1, 1), &by);
    assert!(kq.iter().zip(&x).all(|(k, x)| *k == 2.0 * x + 1.0));
    println!("bai 1: {nhom} workgroup, {} luong thua; y[..4] = {:?}", nhom * 256 - n, &kq[..4]);
}

fn trung_vi(mut v: Vec<f64>) -> f64 {
    v.sort_by(f64::total_cmp);
    v[v.len() / 2]
}

/// Tao pipeline va bind group MOT lan, roi do trung vi cua 9 lan gui lenh va cho GPU xong.
fn do_kernel(gpu: &Gpu, ma: &str, ten: &str, bufs: &[&wgpu::Buffer], nhom: u32) -> (f64, f64) {
    let t = Instant::now();
    let pipeline = gpu.pipeline(ma, ten);
    let bind = gpu.bind(&pipeline, bufs);
    let dung_ms = t.elapsed().as_secs_f64() * 1e3;
    let mot_lan = || {
        let t = Instant::now();
        let mut enc = gpu.device.create_command_encoder(&Default::default());
        {
            let mut pass = enc.begin_compute_pass(&Default::default());
            pass.set_pipeline(&pipeline);
            pass.set_bind_group(0, &bind, &[]);
            pass.dispatch_workgroups(nhom, nhom, 1);
        }
        gpu.queue.submit([enc.finish()]);
        gpu.device.poll(wgpu::PollType::wait_indefinitely()).expect("GPU khong phan hoi");
        t.elapsed().as_secs_f64() * 1e3
    };
    mot_lan(); // lam nong
    (dung_ms, trung_vi((0..9).map(|_| mot_lan()).collect()))
}

fn bai_2_3(gpu: &Gpu) {
    let n = 1024u32;
    let nn = (n * n) as usize;
    let a: Vec<f32> = (0..nn).map(|i| (i % 7) as f32 - 3.0).collect();
    let b: Vec<f32> = (0..nn).map(|i| (i % 5) as f32 - 2.0).collect();
    let (ba, bb) = (gpu.storage("a", &a, false), gpu.storage("b", &b, false));
    let bc = gpu.storage("c", &vec![0f32; nn], true);
    let tham_so = gpu.uniform("p", &n);
    let bufs = [&ba, &bb, &bc, &tham_so];

    let mut dap_an: Option<Vec<f32>> = None;
    for (ma, ten) in [(MATMUL, "naive"), (MATMUL, "tiled"), (LOI_GIAI, "khoi_2x2")] {
        gpu.queue.write_buffer(&bc, 0, bytemuck::cast_slice(&vec![f32::NAN; nn]));
        let (dung, chay) = do_kernel(gpu, ma, ten, &bufs, n / 16);
        let kq: Vec<f32> = gpu.read(&bc);
        assert!(kq.iter().all(|v| v.is_finite()), "{ten} bo sot o");
        // Ba kernel phai cho cung mot ket qua (du lieu la so nguyen nho nen khong co sai so).
        assert_eq!(*dap_an.get_or_insert_with(|| kq.clone()), kq, "{ten} khac naive");
        println!("{ten:<9} dung pipeline {dung:6.2} ms | moi lan chay {chay:6.2} ms");
    }
}

fn main() {
    let Some(gpu) = Gpu::new() else {
        println!("Khong co GPU/adapter: bo qua vi du.");
        return;
    };
    bai_1(&gpu);
    bai_2_3(&gpu);
}

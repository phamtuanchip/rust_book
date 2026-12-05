//! Cong hai vector 1 trieu phan tu tren GPU bang compute shader WGSL, so sanh voi ket qua CPU.

use chapter_29::Gpu;

const SHADER: &str = include_str!("../shaders/vector_add.wgsl");

fn main() {
    let Some(gpu) = Gpu::new() else {
        println!("Khong co GPU/adapter: bo qua vi du.");
        return;
    };
    let n: u32 = 1 << 20; // 1_048_576 phan tu
    let a: Vec<f32> = (0..n).map(|i| i as f32).collect();
    let b: Vec<f32> = (0..n).map(|i| (n - i) as f32 * 0.5).collect();

    let buf_a = gpu.storage("a", &a, false);
    let buf_b = gpu.storage("b", &b, false);
    let buf_out = gpu.storage("out", &vec![0f32; n as usize], true);

    let workgroups = n.div_ceil(256); // 256 = @workgroup_size trong shader
    let out: Vec<f32> = gpu.run(SHADER, "main", &[&buf_a, &buf_b, &buf_out], (workgroups, 1, 1), &buf_out);

    let cpu: Vec<f32> = a.iter().zip(&b).map(|(x, y)| x + y).collect();
    let sai = out.iter().zip(&cpu).filter(|(g, c)| g != c).count();
    assert_eq!(out.len(), cpu.len(), "so phan tu GPU khac CPU");
    assert_eq!(sai, 0, "ket qua GPU khac CPU");
    println!("{n} phan tu, {workgroups} workgroup x 256 luong");
    println!("out[0..4]   = {:?}", &out[..4]);
    println!("out[n-2..n] = {:?}", &out[n as usize - 2..]);
    println!("So phan tu khac CPU: {sai}");
}

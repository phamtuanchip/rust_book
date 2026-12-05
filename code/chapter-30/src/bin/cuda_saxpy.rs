//! SAXPY (y = a*x + y) tren GPU NVIDIA qua CUDA Driver API, dung crate `cudarc`.
//! Kernel viet bang CUDA C, bien dich luc chay bang NVRTC thanh PTX roi nap vao GPU.
//! Tren may khong co driver NVIDIA, chuong trinh bao ro va thoat binh thuong.

use cudarc::driver::{CudaContext, LaunchConfig, PushKernelArg};

const KERNEL: &str = r#"
extern "C" __global__ void saxpy(float a, const float* x, float* y, unsigned int n) {
    unsigned int i = blockIdx.x * blockDim.x + threadIdx.x;   // chi so luong toan cuc
    if (i < n) {
        y[i] = a * x[i] + y[i];
    }
}
"#;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // cudarc nap thu vien CUDA dong (nvcuda.dll / libcuda.so) luc chay: kiem tra truoc cho chac.
    // SAFETY: chi thu mo thu vien, khong goi ham CUDA nao.
    let co_driver = unsafe { cudarc::driver::sys::is_culib_present() && cudarc::nvrtc::sys::is_culib_present() };
    if !co_driver {
        println!("Khong tim thay CUDA driver/NVRTC (can GPU NVIDIA + driver + CUDA toolkit). Bo qua.");
        return Ok(());
    }

    let ctx = CudaContext::new(0)?; // GPU so 0
    let stream = ctx.default_stream();
    println!("GPU: {}", ctx.name()?);

    let ptx = cudarc::nvrtc::compile_ptx(KERNEL)?;
    let module = ctx.load_module(ptx)?;
    let saxpy = module.load_function("saxpy")?;

    let n: u32 = 1 << 20;
    let x: Vec<f32> = (0..n).map(|i| i as f32).collect();
    let y: Vec<f32> = vec![1.0; n as usize];
    let x_dev = stream.clone_htod(&x)?; // host -> device
    let mut y_dev = stream.clone_htod(&y)?;

    let a = 2.0f32;
    let mut launch = stream.launch_builder(&saxpy);
    launch.arg(&a).arg(&x_dev).arg(&mut y_dev).arg(&n);
    // SAFETY: so luong va kieu tham so khop chu ky kernel `saxpy` o tren.
    unsafe { launch.launch(LaunchConfig::for_num_elems(n)) }?;

    let y_host = stream.clone_dtoh(&y_dev)?; // device -> host (dong bo stream)
    let sai = (0..n as usize).filter(|&i| y_host[i] != a * x[i] + y[i]).count();
    println!("y[0..4] = {:?}, so phan tu sai: {sai}", &y_host[..4]);
    Ok(())
}

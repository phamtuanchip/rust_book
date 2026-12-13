//! Liet ke moi GPU (adapter) ma wgpu nhin thay tren may: ten, backend (Vulkan/DX12/Metal/GL), loai thiet bi
//! va mot so gioi han quan trong cho compute shader.
//! Tren may khong co GPU (vd. CI), co the thay adapter phan mem nhu llvmpipe (lavapipe) hoac WARP.

fn main() {
    // `_from_env`: cho phep chon backend bang bien moi truong WGPU_BACKEND (Instance::default() thi khong).
    let instance = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
    let adapters = pollster::block_on(instance.enumerate_adapters(wgpu::Backends::all()));
    if adapters.is_empty() {
        println!("Khong tim thay adapter nao (may khong co GPU/driver Vulkan, DX12, Metal hay GL).");
        return;
    }
    // Ten GPU khac nhau giua cac may; sach in so luong va thong tin chung.
    println!("So adapter: {}", adapters.len());
    for (i, a) in adapters.iter().enumerate() {
        let info = a.get_info();
        let lim = a.limits();
        println!("#{i}: {} | backend {:?} | loai {:?}", info.name, info.backend, info.device_type);
        println!(
            "    workgroup toi da: {} invocation, kich thuoc ({}, {}, {}); shared memory {} KiB; storage buffer toi da {} MiB",
            lim.max_compute_invocations_per_workgroup,
            lim.max_compute_workgroup_size_x,
            lim.max_compute_workgroup_size_y,
            lim.max_compute_workgroup_size_z,
            lim.max_compute_workgroup_storage_size / 1024,
            lim.max_storage_buffer_binding_size / (1024 * 1024),
        );
    }
}

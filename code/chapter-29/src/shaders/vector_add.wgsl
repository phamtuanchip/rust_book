// Moi invocation (luong GPU) cong mot phan tu: out[i] = a[i] + b[i].
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> out: array<f32>;

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
    let i = id.x;
    // So luong co the it hon workgroups * 256: luong thua phai dung lai.
    if (i < arrayLength(&out)) {
        out[i] = a[i] + b[i];
    }
}

// Softmax theo tung hang: p[j] = exp(z[j] - max) / tong. Tru max truoc de exp khong tran so.
struct Dims { batch: u32, out: u32 }

@group(0) @binding(0) var<storage, read> z: array<f32>;
@group(0) @binding(1) var<storage, read_write> p: array<f32>;
@group(0) @binding(2) var<uniform> d: Dims;

@compute @workgroup_size(64)
fn softmax(@builtin(global_invocation_id) id: vec3<u32>) {
    let r = id.x; // moi invocation lo tron mot mau
    if (r >= d.batch) { return; }
    var lon_nhat = z[r * d.out];
    for (var j = 1u; j < d.out; j++) { lon_nhat = max(lon_nhat, z[r * d.out + j]); }
    var tong = 0.0;
    for (var j = 0u; j < d.out; j++) { tong += exp(z[r * d.out + j] - lon_nhat); }
    for (var j = 0u; j < d.out; j++) { p[r * d.out + j] = exp(z[r * d.out + j] - lon_nhat) / tong; }
}

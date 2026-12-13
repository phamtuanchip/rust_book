// Loi giai bai 1 (saxpy) va bai 3 (moi invocation tinh mot khoi 2x2 o cua C = A x B).

struct Saxpy { a: f32, n: u32 }

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> y: array<f32>;
@group(0) @binding(2) var<uniform> s: Saxpy;

@compute @workgroup_size(256)
fn saxpy(@builtin(global_invocation_id) id: vec3<u32>) {
    let i = id.x;
    if (i < s.n) {
        y[i] = s.a * x[i] + y[i];
    }
}

struct Params { n: u32 }

@group(0) @binding(0) var<storage, read> ma: array<f32>;
@group(0) @binding(1) var<storage, read> mb: array<f32>;
@group(0) @binding(2) var<storage, read_write> mc: array<f32>;
@group(0) @binding(3) var<uniform> p: Params;

// n phai chan. Moi vong doc 4 so, dung cho 4 phep nhan-cong: moi so duoc dung 2 lan.
@compute @workgroup_size(8, 8)
fn khoi_2x2(@builtin(global_invocation_id) id: vec3<u32>) {
    let r = id.y * 2u;
    let c = id.x * 2u;
    if (r >= p.n || c >= p.n) { return; }
    var acc = vec4<f32>(0.0); // (r,c) (r,c+1) (r+1,c) (r+1,c+1)
    for (var k = 0u; k < p.n; k++) {
        let a0 = ma[r * p.n + k];
        let a1 = ma[(r + 1u) * p.n + k];
        let b0 = mb[k * p.n + c];
        let b1 = mb[k * p.n + c + 1u];
        acc += vec4<f32>(a0, a0, a1, a1) * vec4<f32>(b0, b1, b0, b1);
    }
    mc[r * p.n + c] = acc.x;
    mc[r * p.n + c + 1u] = acc.y;
    mc[(r + 1u) * p.n + c] = acc.z;
    mc[(r + 1u) * p.n + c + 1u] = acc.w;
}

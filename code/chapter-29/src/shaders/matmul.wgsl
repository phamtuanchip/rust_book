// C = A x B, ma tran vuong n x n, luu theo hang (row-major).
// Hai kernel: `naive` (moi luong doc thang tu global memory)
// va `tiled` (ca workgroup nap tung o 16x16 vao bo nho chia se `var<workgroup>` roi dung lai 16 lan).

struct Params { n: u32 }

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;
@group(0) @binding(3) var<uniform> p: Params;

const TILE: u32 = 16u;

@compute @workgroup_size(16, 16)
fn naive(@builtin(global_invocation_id) id: vec3<u32>) {
    let row = id.y;
    let col = id.x;
    if (row >= p.n || col >= p.n) { return; }
    var acc = 0.0;
    for (var k = 0u; k < p.n; k++) {
        acc += a[row * p.n + k] * b[k * p.n + col];
    }
    c[row * p.n + col] = acc;
}

var<workgroup> tile_a: array<array<f32, 16>, 16>;
var<workgroup> tile_b: array<array<f32, 16>, 16>;

@compute @workgroup_size(16, 16)
fn tiled(@builtin(global_invocation_id) id: vec3<u32>,
         @builtin(local_invocation_id) lid: vec3<u32>) {
    let row = id.y;
    let col = id.x;
    var acc = 0.0;
    let tiles = (p.n + TILE - 1u) / TILE;
    for (var t = 0u; t < tiles; t++) {
        // Moi luong nap MOT phan tu cua A va MOT phan tu cua B vao bo nho chia se.
        let ac = t * TILE + lid.x;
        let br = t * TILE + lid.y;
        // select khong phai short-circuit: chi doc storage khi chi so hop le.
        tile_a[lid.y][lid.x] = 0.0;
        tile_b[lid.y][lid.x] = 0.0;
        if (row < p.n && ac < p.n) {
            tile_a[lid.y][lid.x] = a[row * p.n + ac];
        }
        if (br < p.n && col < p.n) {
            tile_b[lid.y][lid.x] = b[br * p.n + col];
        }
        workgroupBarrier(); // cho ca nhom nap xong
        for (var k = 0u; k < TILE; k++) {
            acc += tile_a[lid.y][k] * tile_b[k][lid.x];
        }
        workgroupBarrier(); // cho ca nhom dung xong truoc khi ghi de o tiep theo
    }
    if (row < p.n && col < p.n) {
        c[row * p.n + col] = acc;
    }
}

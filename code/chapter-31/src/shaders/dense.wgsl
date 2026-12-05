// Mot lop "dense" cua mang no-ron: Y = act(X * W + bias)
// X: batch x in, W: in x out, Y: batch x out (row-major). act = ReLU neu relu == 1.
struct Dims { batch: u32, inp: u32, out: u32, relu: u32 }

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> y: array<f32>;
@group(0) @binding(4) var<uniform> d: Dims;

@compute @workgroup_size(8, 32)
fn dense(@builtin(global_invocation_id) id: vec3<u32>) {
    let j = id.x; // neuron dau ra
    let r = id.y; // mau trong batch
    if (r >= d.batch || j >= d.out) { return; }
    var acc = bias[j];
    for (var k = 0u; k < d.inp; k++) {
        acc += x[r * d.inp + k] * w[k * d.out + j];
    }
    if (d.relu == 1u) { acc = max(acc, 0.0); }
    y[r * d.out + j] = acc;
}

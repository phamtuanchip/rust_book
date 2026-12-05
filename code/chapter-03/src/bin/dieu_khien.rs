//! if la bieu thuc, loop tra gia tri, nhan vong lap, while, for va match.

fn phan_loai(n: i32) -> &'static str {
    match n {
        i32::MIN..=-1 => "am",
        0 => "khong",
        1..=9 => "mot chu so",
        _ => "lon",
    }
}

fn fibonacci(n: u32) -> u64 {
    let (mut a, mut b) = (0u64, 1u64);
    for _ in 0..n {
        (a, b) = (b, a + b); // gan destructuring
    }
    a
}

fn main() {
    let nhiet_do = 31;
    let thoi_tiet = if nhiet_do > 30 { "nong" } else { "mat" }; // if tra ve gia tri
    println!("Troi {thoi_tiet}");

    // loop co the `break` kem gia tri
    let mut dem = 0;
    let ket_qua = loop {
        dem += 1;
        if dem * dem > 50 {
            break dem;
        }
    };
    println!("So nho nhat co binh phuong > 50: {ket_qua}");

    // Nhan vong lap de thoat vong ngoai
    'ngoai: for i in 1..10 {
        for j in 1..10 {
            if i * j == 42 {
                println!("Tim thay {i} x {j} = 42");
                break 'ngoai;
            }
        }
    }

    for n in [-5, 0, 7, 120] {
        println!("{n}: {}", phan_loai(n));
    }
    println!("fib(50) = {}", fibonacci(50));
}

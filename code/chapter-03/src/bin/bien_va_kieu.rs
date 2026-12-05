//! Bien, shadowing, kieu so, tran so (overflow), tuple, mang, ep kieu.

fn main() {
    // 1. Bat bien mac dinh, shadowing tao bien moi cung ten
    let x = 5;
    let x = x * 2; // shadowing: bien moi, co the doi kieu
    let x = format!("gia tri {x}");
    println!("{x}");

    // 2. Kieu so co kich thuoc ro rang
    let a: u8 = 250;
    let b: i64 = -9_000_000_000;
    let c = 2.5e-3_f64;
    println!("u8 max = {}, i64 = {b}, f64 = {c}", u8::MAX);

    // 3. Tran so: debug thi panic, release thi quay vong -> dung ham ro y dinh
    println!("checked_add  : {:?}", a.checked_add(10));   // None
    println!("wrapping_add : {}", a.wrapping_add(10));    // 4
    println!("saturating   : {}", a.saturating_add(10));  // 255
    println!("overflowing  : {:?}", a.overflowing_add(10)); // (4, true)

    // 4. Tuple va mang
    let diem: (i32, f64, char) = (10, 2.5, 'R');
    let (n, f, ch) = diem; // destructuring
    let mang = [0u32; 5];
    println!("tuple: {n} {f} {ch}; mang {mang:?} co {} phan tu", mang.len());

    // 5. Ep kieu tuong minh bang `as` (co the cat bit!) va TryFrom (an toan)
    let lon: i32 = 300;
    println!("300 as u8 = {}", lon as u8); // 44: cat bit
    println!("u8::try_from(300) = {:?}", u8::try_from(lon).is_err());

    // 6. Toi uu bit (Rust 1.97+): bit_width, isolate_highest_one
    let m: u32 = 0b0101_1000;
    println!("bit_width({m}) = {}, bit cao nhat = {}", m.bit_width(), m.isolate_highest_one());
}

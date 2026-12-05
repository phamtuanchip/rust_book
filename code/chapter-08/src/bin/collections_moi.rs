//! Mot so API moi cua collections trong Rust 1.93-1.100.

fn main() {
    // Vec::from_fn (1.100): tao vector tu ham cua chi so
    let binh_phuong: Vec<u64> = Vec::from_fn(6, |i| (i * i) as u64);
    println!("from_fn: {binh_phuong:?}");

    // push_mut (1.95): push va nhan lai &mut toi phan tu vua them
    let mut ds: Vec<String> = Vec::new();
    let moi = ds.push_mut(String::from("ban nhap"));
    moi.push_str(" (da sua)");
    println!("push_mut: {ds:?}");

    // into_parts / from_parts (1.99): tach Vec thanh (con tro, len, cap) - dung cho FFI
    let v = vec![1u32, 2, 3];
    let (ptr, len, cap) = v.into_parts();
    println!("into_parts: len={len}, cap={cap}");
    // SAFETY: ptr/len/cap lay tu chinh Vec<u32> o tren, chua bi giai phong.
    let v = unsafe { Vec::from_parts(ptr, len, cap) };
    println!("from_parts: {v:?}");

    // VecDeque::retain_back (1.99) va pop_back_if (1.93)
    let mut dq: std::collections::VecDeque<i32> = (1..=8).collect();
    let cuoi = dq.pop_back_if(|x| *x % 2 == 0);
    println!("pop_back_if chan: {cuoi:?}, con {dq:?}");

    // str::strip_circumfix (1.98): bo cap dau-cuoi
    println!("strip_circumfix: {:?}", "[noi dung]".strip_circumfix('[', ']'));

    // bool::toggle (1.100)
    let mut bat = false;
    bat.toggle();
    println!("toggle: {bat}");
}

//! Loi giai chuong 1: tong so chan, viet ham, sua dau `;`,
//! doan ket qua shadowing, va thay ham long bang tham so hoac closure.

// Bai 2: hai ham nho, kieu ro rang, bieu thuc cuoi la gia tri tra ve.
fn dien_tich(dai: u32, rong: u32) -> u32 {
    dai * rong
}

fn chu_vi(dai: u32, rong: u32) -> u32 {
    2 * (dai + rong)
}

// Bai 3, cach 1: bo dau `;` o dong cuoi.
fn cong(a: i32, b: i32) -> i32 {
    a + b
}

// Bai 3, cach 2: giu `;` nhung viet `return` ro rang.
// Clippy coi `return` o dong cuoi la thua (needless_return); o day co y giu de so sanh.
#[allow(clippy::needless_return)]
fn cong_return(a: i32, b: i32) -> i32 {
    return a + b;
}

// Bai 5, cach 1: dua gia tri vao qua tham so.
fn nhan(n: u64, he_so: u64) -> u64 {
    n * he_so
}

fn main() {
    // Bai 1: hai cach cho cung ket qua.
    let mut tong = 0;
    for n in 1..=100 {
        if n % 2 == 0 {
            tong += n;
        }
    }
    let tong_2: i32 = (2..=100).step_by(2).sum();
    assert_eq!(tong, tong_2);
    println!("bai 1: tong cac so chan tu 1 den 100 = {tong}");

    // Bai 2
    assert_eq!((dien_tich(3, 4), chu_vi(3, 4)), (12, 14));
    println!(
        "bai 2: 3 x 4 -> dien tich {}, chu vi {}",
        dien_tich(3, 4),
        chu_vi(3, 4)
    );

    // Bai 3
    assert_eq!(cong(2, 3), cong_return(2, 3));
    println!("bai 3: cong(2, 3) = {}", cong(2, 3));

    // Bai 4: dung doan ma trong sach, ghi lai tung dong in ra.
    let mut da_in = Vec::new();
    let a = 1;
    let a = a + 1;
    {
        let a = a * 10;
        da_in.push(format!("{a}"));
    }
    da_in.push(format!("{a}"));
    let mut b = a;
    b += 5;
    da_in.push(format!("{a} {b}"));
    assert_eq!(da_in, ["20", "2", "2 7"]);
    println!("bai 4: {}", da_in.join(" | "));

    // Bai 5, cach 2: closure bat `he_so` tu moi truong.
    let he_so = 3;
    let nhan_closure = |n: u64| n * he_so;
    assert_eq!(nhan(21, he_so), nhan_closure(21));
    println!("bai 5: nhan(21, 3) = {} = closure(21)", nhan(21, he_so));
}

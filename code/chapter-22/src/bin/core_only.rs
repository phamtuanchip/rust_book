//! Dung thu vien no_std tu chuong trinh thuong (std). Tren MCU, cung code nay chay trong vong lap firmware.

use chapter_22::{VongDem, crc8, so_thanh_chuoi};

// Tinh luc bien dich: khong ton chu ky CPU nao khi chay
const CRC_HELLO: u8 = crc8(b"123456789");

fn main() {
    let mut q: VongDem<u16, 4> = VongDem::default();
    for gia_tri in [100, 200, 300, 400, 500] {
        match q.day(gia_tri) {
            Ok(()) => println!("day {gia_tri} (dang co {})", q.len()),
            Err(x) => println!("day {x}: DAY, tu choi (khong cap phat them)"),
        }
    }
    while let Some(x) = q.lay() {
        print!("{x} ");
    }
    println!("| rong? {}", q.is_empty());

    println!("CRC-8(\"123456789\") = {CRC_HELLO:#04x} (gia tri kiem tra chuan cua CRC-8 la 0xf4)");
    let mut buf = core::fmt::NumBuffer::new();
    println!("so_thanh_chuoi: '{}'", so_thanh_chuoi(4_294_967_295, &mut buf));
    println!("kich thuoc VongDem<u16,4> = {} byte (tat ca tren stack)", size_of::<VongDem<u16, 4>>());
}

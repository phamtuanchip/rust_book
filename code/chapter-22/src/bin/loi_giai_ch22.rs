//! Loi giai chuong 22: bang CRC sinh luc bien dich (bai 2), day_ghi_de (bai 5).
use chapter_22::{VongDem, crc8};

const fn sinh_bang() -> [u8; 256] {
    let mut bang = [0; 256];
    let mut i = 0;
    while i < 256 {
        bang[i] = crc8(&[i as u8]);
        i += 1;
    }
    bang
}

// `static`: mot ban duy nhat nam trong vung chi doc (flash tren vi dieu khien)
static BANG: [u8; 256] = sinh_bang();

fn crc8_bang(du_lieu: &[u8]) -> u8 {
    du_lieu.iter().fold(0, |crc, b| BANG[usize::from(crc ^ b)])
}

// Ten ham noi ro hau qua; tra ve phan tu bi bo de nguoi goi con ghi log duoc
fn day_ghi_de<T: Copy, const N: usize>(v: &mut VongDem<T, N>, x: T) -> Option<T> {
    let Err(x) = v.day(x) else { return None };
    let bi_bo = v.lay();
    let _ = v.day(x); // vua lay mot phan tu ra nen chac chan con cho
    bi_bo
}

fn main() {
    const { assert!(crc8(b"123456789") == 0xf4) }; // sai la khong bien dich duoc
    println!("bai 2: {:#04x} = {:#04x}", crc8(b"123456789"), crc8_bang(b"123456789"));
    for n in 0..=255u8 {
        let du_lieu = [n, n.wrapping_mul(7), 0x5a];
        assert_eq!(crc8(&du_lieu), crc8_bang(&du_lieu));
    }

    let mut v = VongDem::<u16, 3>::default();
    let bi_bo: Vec<_> = (1..=5).filter_map(|x| day_ghi_de(&mut v, x)).collect();
    let con_lai: Vec<_> = std::iter::from_fn(|| v.lay()).collect();
    println!("bai 5: bi bo {bi_bo:?}, con lai {con_lai:?}");
}

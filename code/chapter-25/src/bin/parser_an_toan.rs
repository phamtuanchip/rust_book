//! "Fuzz" thu cong: nem 1 trieu goi tin ngau nhien vao bo phan tich TLV, kiem chung no
//! KHONG BAO GIO panic hay doc qua bien - dieu ma parser C viet tay rat kho dam bao.

use chapter_25::{LoiTlv, phan_tich_tlv};

fn main() {
    let hop_le = [1, 0, 3, b'a', b'b', b'c', 2, 0, 0, 9, 0, 1, 0xff];
    println!("hop le: {:?}", phan_tich_tlv(&hop_le));
    println!("cut cut: {:?}", phan_tich_tlv(&[1, 0]));
    println!("khai bao dai qua: {:?}", phan_tich_tlv(&[7, 0xff, 0xff, 1, 2]));

    let mut s: u32 = 2026;
    let mut rand = move || {
        s ^= s << 13;
        s ^= s >> 17;
        s ^= s << 5;
        s
    };
    let (mut ok, mut cut, mut dai) = (0, 0, 0);
    for _ in 0..1_000_000 {
        let len = (rand() % 24) as usize;
        let goi: Vec<u8> = (0..len).map(|_| (rand() % 8) as u8).collect(); // byte nho -> hay ra do dai hop le
        match std::panic::catch_unwind(|| phan_tich_tlv(&goi).map(|v| v.len())) {
            Ok(Ok(_)) => ok += 1,
            Ok(Err(LoiTlv::CutCut { .. })) => cut += 1,
            Ok(Err(LoiTlv::DaiQua { .. })) => dai += 1,
            Err(_) => panic!("parser panic voi {goi:?}"),
        }
    }
    println!("1_000_000 goi ngau nhien: {ok} hop le, {cut} cut cut, {dai} do dai sai, 0 panic");
}

//! Iterator: chuoi bien doi luoi (lazy), bien dich thanh vong lap chat nhu viet tay.

#[derive(Debug)]
struct DonHang {
    khach: &'static str,
    so_tien: u32,
    da_tra: bool,
}

// Iterator tu dinh nghia: chi can next()
struct Collatz(u64);
impl Iterator for Collatz {
    type Item = u64;
    fn next(&mut self) -> Option<u64> {
        if self.0 == 1 {
            return None;
        }
        self.0 = if self.0.is_multiple_of(2) { self.0 / 2 } else { 3 * self.0 + 1 };
        Some(self.0)
    }
}

fn main() {
    let don = [
        DonHang { khach: "An", so_tien: 120, da_tra: true },
        DonHang { khach: "Binh", so_tien: 80, da_tra: false },
        DonHang { khach: "An", so_tien: 50, da_tra: true },
        DonHang { khach: "Chi", so_tien: 300, da_tra: true },
    ];

    let doanh_thu: u32 = don.iter().filter(|d| d.da_tra).map(|d| d.so_tien).sum();
    println!("doanh thu da tra: {doanh_thu}");

    let lon_nhat = don.iter().max_by_key(|d| d.so_tien).map(|d| d.khach);
    println!("don lon nhat cua: {lon_nhat:?}");

    let (tra, chua): (Vec<_>, Vec<_>) = don.iter().partition(|d| d.da_tra);
    println!("{} don da tra, {} chua tra: {:?}", tra.len(), chua.len(), chua);

    // Chuoi dai van luoi: chi tinh den khi can 5 phan tu
    let so_nguyen_to: Vec<u32> = (2..)
        .filter(|n| (2..*n).take_while(|d| d * d <= *n).all(|d| n % d != 0))
        .take(5)
        .collect();
    println!("5 so nguyen to dau: {so_nguyen_to:?}");

    let buoc = Collatz(27).count();
    let dinh = Collatz(27).max().unwrap();
    println!("Collatz(27): {buoc} buoc, dinh {dinh}");

    // zip, enumerate, rev, step_by, chunks, windows, flat_map, scan
    let tong_luy_ke: Vec<i32> = [1, 2, 3, 4].iter().scan(0, |s, x| { *s += x; Some(*s) }).collect();
    println!("luy ke: {tong_luy_ke:?}");
    let cap: Vec<_> = "abc".chars().zip(1..).collect();
    println!("zip: {cap:?}");
    let phang: Vec<char> = ["ab", "cd"].iter().flat_map(|s| s.chars()).rev().collect();
    println!("flat_map+rev: {phang:?}");
}

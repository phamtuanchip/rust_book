//! Loi giai chuong 10: dong dai nhat (bai 1), CauHinh (bai 2), parser sao ke khong sao chep (bai 5).

// Bai 1: mot tham chieu dau vao -> quy tac luoc bo lo het, khong can viet 'a
fn dong_dai_nhat(van_ban: &str) -> &str {
    van_ban.lines().max_by_key(|d| d.chars().count()).unwrap_or("")
}

struct CauHinh<'a> {
    dong: Vec<&'a str>,
}

impl<'a> CauHinh<'a> {
    // Viet ro &'a str: ket qua song theo VAN BAN, khong theo `self`
    fn dau_tien(&self) -> Option<&'a str> {
        self.dong.first().copied()
    }
}

#[derive(Debug, PartialEq)]
struct DongSaoKe<'a> {
    ma: &'a str,
    tai_khoan: &'a str,
    so_tien: u64,
    noi_dung: &'a str,
}

fn doc_dong(dong: &str) -> Option<DongSaoKe<'_>> {
    // splitn(4): noi dung co chua '|' thi van giu nguyen trong truong cuoi
    let mut truong = dong.splitn(4, '|');
    Some(DongSaoKe {
        ma: truong.next()?,
        tai_khoan: truong.next()?,
        so_tien: truong.next()?.parse().ok()?,
        noi_dung: truong.next()?,
    })
}

fn main() {
    println!("bai 1: {}", dong_dai_nhat("ngan\nmột dòng dài hơn\nvua vua"));

    let van_ban = String::from("host=db\nport=5432");
    let dau = {
        let ch = CauHinh { dong: van_ban.lines().collect() };
        ch.dau_tien()
    }; // `ch` da mat, `dau` van dung duoc vi no tro vao `van_ban`
    println!("bai 2: {dau:?}");

    let bo_dem = String::from("GD7781|00110042|250000|thanh toan|hoa don\nGD7782|00110043|abc|sai so tien");
    for dong in bo_dem.lines() {
        match doc_dong(dong) {
            Some(gd) => {
                let trong_bo_dem = bo_dem.as_bytes().as_ptr_range().contains(&gd.ma.as_ptr());
                println!("bai 5: {gd:?}, tro vao bo dem: {trong_bo_dem}");
                assert!(trong_bo_dem);
            }
            None => println!("bai 5: bo qua dong hong '{dong}'"),
        }
    }
}

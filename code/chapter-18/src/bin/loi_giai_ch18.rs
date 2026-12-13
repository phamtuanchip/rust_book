//! Loi giai chuong 18: hashset! (bai 1), enum_str! (bai 2), dinh_nghia_truong! (bai 5).
use std::collections::HashSet;

macro_rules! hashset {
    ($($x:expr),* $(,)?) => { HashSet::from([$($x),*]) };
}

macro_rules! enum_str {
    ($ten:ident { $($bien_the:ident),* $(,)? }) => {
        #[derive(Clone, Copy)]
        enum $ten { $($bien_the),* }
        impl $ten {
            const TAT_CA: &[$ten] = &[$($ten::$bien_the),*];
            fn ten(&self) -> &'static str {
                match self { $($ten::$bien_the => stringify!($bien_the)),* }
            }
        }
    };
}

enum_str!(TrangThai { ChoXuLy, DaThanhToan, TuChoi });

#[derive(Debug, PartialEq)]
enum Loi {
    ThieuDuLieu(&'static str),
    KhongPhaiSo(&'static str),
}

// Doc `n` byte dau, day con tro toi phan con lai
fn lay<'a>(du_lieu: &mut &'a [u8], n: usize, ten: &'static str) -> Result<&'a str, Loi> {
    let (dau, con_lai) = du_lieu.split_at_checked(n).ok_or(Loi::ThieuDuLieu(ten))?;
    *du_lieu = con_lai;
    std::str::from_utf8(dau).map_err(|_| Loi::KhongPhaiSo(ten))
}

// Mot quy tac noi bo cho moi kieu doc: CODINH(n) va LLVAR(max)
macro_rules! doc_truong {
    ($d:ident, $ten:ident, CODINH($n:literal)) => {
        lay(&mut $d, $n, stringify!($ten))?
    };
    ($d:ident, $ten:ident, LLVAR($max:literal)) => {{
        let dai: usize = lay(&mut $d, 2, stringify!($ten))?.parse().map_err(|_| Loi::KhongPhaiSo(stringify!($ten)))?;
        lay(&mut $d, dai.min($max), stringify!($ten))?
    }};
}

macro_rules! dinh_nghia_truong {
    ($($so:literal => $ten:ident: $cach:ident($n:literal)),* $(,)?) => {
        #[derive(Debug)]
        struct ThongDiep<'a> { $($ten: &'a str),* }
        impl<'a> ThongDiep<'a> {
            const SO_TRUONG: &'static [u8] = &[$($so),*];
            fn doc(mut du_lieu: &'a [u8]) -> Result<Self, Loi> {
                $(let $ten = doc_truong!(du_lieu, $ten, $cach($n));)*
                Ok(Self { $($ten),* })
            }
            fn in_ra(&self) {
                $(println!("  truong {:3} {:12} {}", $so, stringify!($ten), self.$ten);)*
            }
        }
    };
}

dinh_nghia_truong! {
    2  => so_the: LLVAR(19),
    3  => ma_xu_ly: CODINH(6),
    4  => so_tien: CODINH(12),
    11 => so_vet: CODINH(6),
    39 => ma_phan_hoi: CODINH(2),
}

fn main() {
    println!("bai 1: {} phan tu khac nhau", hashset!["VND", "USD", "VND"].len());
    let ten: Vec<_> = TrangThai::TAT_CA.iter().map(TrangThai::ten).collect();
    println!("bai 2: {ten:?}");
    println!("bai 5: truong {:?}", ThongDiep::SO_TRUONG);
    println!("bai 5: {:?}", ThongDiep::doc(b"16400000123456789000").map(|t| t.so_the));
    if let Ok(t) = ThongDiep::doc(b"16400000123456789000000000000025000000004200") {
        t.in_ra();
    }
}

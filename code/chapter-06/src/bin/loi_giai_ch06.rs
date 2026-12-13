//! Loi giai chuong 6.
use std::num::NonZeroU32;

// Bai 1
#[derive(Debug, Clone, Copy, PartialEq)]
enum Den {
    Xanh,
    Vang,
    Do,
}

impl Den {
    fn tiep_theo(self) -> Self {
        match self {
            Den::Xanh => Den::Vang,
            Den::Vang => Den::Do,
            Den::Do => Den::Xanh,
        }
    }
    fn thoi_gian(&self) -> u32 {
        match self {
            Den::Xanh => 30,
            Den::Vang => 3,
            Den::Do => 33,
        }
    }
}

// Bai 2
#[derive(Debug, PartialEq)]
enum LenhCli {
    Them { ten: String },
    Xoa(u32),
    LietKe,
    Thoat,
}

fn phan_tich(dong: &str) -> Result<LenhCli, String> {
    let tu: Vec<&str> = dong.split_whitespace().collect();
    match tu.as_slice() {
        ["them", ten] => Ok(LenhCli::Them { ten: (*ten).to_string() }),
        ["xoa", so] => {
            let Ok(id) = so.parse() else {
                return Err(format!("'{so}' khong phai la so"));
            };
            Ok(LenhCli::Xoa(id))
        }
        ["liet-ke"] => Ok(LenhCli::LietKe),
        ["thoat"] => Ok(LenhCli::Thoat),
        _ => Err(format!("khong hieu lenh: '{dong}'")),
    }
}

// Bai 3
fn doc_cau_hinh(s: &str) -> Option<(String, u16)> {
    if let Some((host, port)) = s.split_once(';')
        && let Some(host) = host.strip_prefix("host=")
        && let Some(port) = port.strip_prefix("port=")
        && let Ok(port) = port.parse()
    {
        Some((host.to_string(), port))
    } else {
        None
    }
}

// Bai 4
#[derive(Debug)]
enum GiaoDich {
    KhoiTao { so_tien: u64 },
    DaQuyetToan { so_tien: u64 },
    HoanTien { so_tien_goc: u64, so_tien_hoan: u64 },
}

impl GiaoDich {
    fn so_tien_goc(&self) -> u64 {
        match self {
            GiaoDich::KhoiTao { so_tien } | GiaoDich::DaQuyetToan { so_tien } => *so_tien,
            GiaoDich::HoanTien { so_tien_goc, .. } => *so_tien_goc,
        }
    }
    fn hoan_tien(self, so_tien_hoan: u64) -> Result<GiaoDich, String> {
        match self {
            GiaoDich::DaQuyetToan { so_tien } if so_tien_hoan <= so_tien => {
                Ok(GiaoDich::HoanTien { so_tien_goc: so_tien, so_tien_hoan })
            }
            GiaoDich::DaQuyetToan { so_tien } => Err(format!("hoan {so_tien_hoan} vuot qua so goc {so_tien}")),
            khac => Err(format!("khong the hoan tien tu {khac:?}")),
        }
    }
}

fn main() {
    let mut den = Den::Do;
    for _ in 0..3 {
        den = den.tiep_theo();
        print!("{den:?} {}s  ", den.thoi_gian());
    }
    println!();

    for dong in ["them Lan", "xoa 7", "xoa bay", "liet-ke", "thoat", "nhay mua"] {
        println!("{dong:<9} -> {:?}", phan_tich(dong));
    }

    println!("{:?} {:?}", doc_cau_hinh("host=db.noi-bo;port=5432"), doc_cau_hinh("host=db;port=abc"));

    println!("{:?}", GiaoDich::DaQuyetToan { so_tien: 500 }.hoan_tien(200));
    println!("{:?}", GiaoDich::DaQuyetToan { so_tien: 500 }.hoan_tien(900));
    println!("{:?}", GiaoDich::KhoiTao { so_tien: 500 }.hoan_tien(1));
    assert_eq!(GiaoDich::KhoiTao { so_tien: 500 }.so_tien_goc(), 500);
    if let Ok(GiaoDich::HoanTien { so_tien_goc, so_tien_hoan }) = (GiaoDich::DaQuyetToan { so_tien: 500 }).hoan_tien(500) {
        assert_eq!(so_tien_goc, so_tien_hoan);
    }

    println!("{} byte va {} byte", size_of::<Option<u32>>(), size_of::<Option<NonZeroU32>>());
}

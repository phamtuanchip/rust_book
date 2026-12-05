//! struct + impl, enum mang du lieu, Option. Mo hinh hoa trang thai de "trang thai sai khong bieu dien duoc".

#[derive(Debug, Clone, PartialEq)]
struct Diem {
    x: f64,
    y: f64,
}

impl Diem {
    fn goc() -> Self {
        Diem { x: 0.0, y: 0.0 }
    }
    fn khoang_cach(&self, khac: &Diem) -> f64 {
        ((self.x - khac.x).powi(2) + (self.y - khac.y).powi(2)).sqrt()
    }
}

#[derive(Debug)]
enum Hinh {
    Tron { tam: Diem, ban_kinh: f64 },
    ChuNhat { goc: Diem, rong: f64, cao: f64 },
    TamGiac(Diem, Diem, Diem),
}

impl Hinh {
    fn dien_tich(&self) -> f64 {
        match self {
            Hinh::Tron { ban_kinh, .. } => std::f64::consts::PI * ban_kinh * ban_kinh,
            Hinh::ChuNhat { rong, cao, .. } => rong * cao,
            Hinh::TamGiac(a, b, c) => ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)).abs() / 2.0,
        }
    }
    fn ten_va_moc(&self) -> (&'static str, &Diem) {
        match self {
            Hinh::Tron { tam, .. } => ("tron", tam),
            Hinh::ChuNhat { goc, .. } => ("chu nhat", goc),
            Hinh::TamGiac(a, _, _) => ("tam giac", a),
        }
    }
}

// Trang thai ket noi: khong the "dang ket noi ma khong co dia chi"
enum TrangThai {
    Ngat,
    DangKetNoi { dia_chi: String, lan_thu: u8 },
    DaKetNoi { dia_chi: String, phien: u64 },
}

impl TrangThai {
    fn mo_ta(&self) -> String {
        match self {
            TrangThai::Ngat => "ngat".to_string(),
            TrangThai::DangKetNoi { dia_chi, lan_thu } => format!("dang ket noi {dia_chi} (lan {lan_thu})"),
            TrangThai::DaKetNoi { dia_chi, phien } => format!("da ket noi {dia_chi}, phien #{phien}"),
        }
    }
}

fn main() {
    let p = Diem { x: 3.0, y: 4.0 };
    println!("{:?} cach goc {}", p, p.khoang_cach(&Diem::goc()));

    let hinh = [
        Hinh::Tron { tam: Diem::goc(), ban_kinh: 1.0 },
        Hinh::ChuNhat { goc: Diem::goc(), rong: 2.0, cao: 3.0 },
        Hinh::TamGiac(Diem::goc(), Diem { x: 4.0, y: 0.0 }, Diem { x: 0.0, y: 3.0 }),
    ];
    for h in &hinh {
        let (ten, moc) = h.ten_va_moc();
        println!("{ten:<9} moc ({}, {}) dien tich {:.3}", moc.x, moc.y, h.dien_tich());
    }

    let mut kn = TrangThai::Ngat;
    for buoc in 0..3 {
        kn = match kn {
            TrangThai::Ngat => TrangThai::DangKetNoi { dia_chi: "10.0.0.1:443".into(), lan_thu: 1 },
            TrangThai::DangKetNoi { dia_chi, .. } => TrangThai::DaKetNoi { dia_chi, phien: 42 },
            da @ TrangThai::DaKetNoi { .. } => da,
        };
        println!("buoc {buoc}: {}", kn.mo_ta());
    }
}

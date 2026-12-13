//! Loi giai chuong 17: tien te newtype (bai 2), lending iterator (bai 3), quy tac chong gian lan (bai 5).
use std::io::{self, BufRead};
use std::marker::PhantomData;
use std::ops::Add;

// Bai 2: mot struct, don vi nam trong kieu. PhantomData khong chiem byte nao.
#[derive(Debug, Clone, Copy, PartialEq)]
struct Tien<DonVi>(i64, PhantomData<DonVi>);
#[derive(Debug, Clone, Copy, PartialEq)]
struct Vnd;
#[derive(Debug, Clone, Copy, PartialEq)]
struct XuUsd;

impl<D> Tien<D> {
    fn new(so: i64) -> Self {
        Tien(so, PhantomData)
    }
}
impl<D> Add for Tien<D> {
    type Output = Self;
    fn add(self, khac: Self) -> Self {
        Self::new(self.0 + khac.0)
    }
}
fn doi(usd: Tien<XuUsd>, vnd_moi_usd: i64) -> Tien<Vnd> {
    Tien::new(usd.0 * vnd_moi_usd / 100) // xu -> do la
}

// Bai 3: dong tra ra muon tu chinh `self`, nen khong the cai Iterator chuan
struct DocDong<R> {
    nguon: R,
    dem: String,
}

impl<R: BufRead> DocDong<R> {
    fn tiep(&mut self) -> io::Result<Option<&str>> {
        self.dem.clear(); // giu lai vung nho cu
        let n = self.nguon.read_line(&mut self.dem)?;
        Ok((n > 0).then(|| self.dem.trim_end()))
    }
}

// Bai 5
struct GiaoDich {
    so_tien: Tien<Vnd>,
    quoc_gia: &'static str,
    lan_trong_gio: u32,
}

#[derive(Debug, PartialEq)]
enum KetQua {
    ChoQua,
    ChanLai(String),
}

trait QuyTac {
    fn kiem_tra(&self, gd: &GiaoDich) -> KetQua;
}

struct GioiHanTien(i64);
struct GioiHanTanSuat(u32);
struct DanhSachDen(Vec<String>);

fn chan_neu(sai: bool, ly_do: impl FnOnce() -> String) -> KetQua {
    if sai { KetQua::ChanLai(ly_do()) } else { KetQua::ChoQua }
}

impl QuyTac for GioiHanTien {
    fn kiem_tra(&self, gd: &GiaoDich) -> KetQua {
        chan_neu(gd.so_tien.0 > self.0, || format!("vuot {} dong", self.0))
    }
}
impl QuyTac for GioiHanTanSuat {
    fn kiem_tra(&self, gd: &GiaoDich) -> KetQua {
        chan_neu(gd.lan_trong_gio > self.0, || format!("qua {} lan moi gio", self.0))
    }
}
impl QuyTac for DanhSachDen {
    fn kiem_tra(&self, gd: &GiaoDich) -> KetQua {
        chan_neu(self.0.iter().any(|q| q == gd.quoc_gia), || format!("quoc gia {} bi chan", gd.quoc_gia))
    }
}

// Cau hinh lay luc chay: "ten=tham so"
fn nap(dong: &str) -> Option<Box<dyn QuyTac + Send + Sync>> {
    let (ten, gia_tri) = dong.split_once('=')?;
    Some(match ten {
        "tien" => Box::new(GioiHanTien(gia_tri.parse().ok()?)),
        "tan_suat" => Box::new(GioiHanTanSuat(gia_tri.parse().ok()?)),
        "quoc_gia" => Box::new(DanhSachDen(gia_tri.split(',').map(String::from).collect())),
        _ => return None,
    })
}

fn main() -> io::Result<()> {
    let tong = Tien::<Vnd>::new(50_000) + doi(Tien::new(1_250), 25_000);
    println!("bai 2: {} dong, {} byte", tong.0, size_of::<Tien<Vnd>>());

    let mut doc = DocDong { nguon: io::Cursor::new("tien=5000000\ntan_suat=10\nquoc_gia=XX\n"), dem: String::new() };
    let mut quy_tac = vec![];
    while let Some(dong) = doc.tiep()? {
        quy_tac.extend(nap(dong));
    }
    println!("bai 3: doc {} quy tac bang mot bo dem", quy_tac.len());

    for gd in [
        GiaoDich { so_tien: tong, quoc_gia: "VN", lan_trong_gio: 2 },
        GiaoDich { so_tien: Tien::new(9_000_000), quoc_gia: "XX", lan_trong_gio: 3 },
        GiaoDich { so_tien: tong, quoc_gia: "VN", lan_trong_gio: 11 },
    ] {
        let dau_tien = quy_tac.iter().map(|q| q.kiem_tra(&gd)).find(|k| *k != KetQua::ChoQua);
        println!("bai 5: {:?}", dau_tien.unwrap_or(KetQua::ChoQua));
    }
    Ok(())
}

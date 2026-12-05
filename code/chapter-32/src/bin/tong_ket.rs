//! Mot chuong trinh nho dung lai cac y chinh cua sach: enum + match, trait, iterator,
//! xu ly loi bang Result, ownership ro rang, song song bang scoped thread.

use std::collections::BTreeMap;
use std::fmt;
use std::thread;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
enum MucDo {
    Info,
    Canh,
    Loi,
}

struct DongLog<'a> {
    muc: MucDo,
    dich_vu: &'a str,
    noi_dung: &'a str,
}

#[derive(Debug)]
struct LoiPhanTich(usize);
impl fmt::Display for LoiPhanTich {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "dong {} sai dinh dang", self.0)
    }
}

fn phan_tich(i: usize, dong: &str) -> Result<DongLog<'_>, LoiPhanTich> {
    let mut it = dong.splitn(3, ' ');
    let (Some(m), Some(dv), Some(nd)) = (it.next(), it.next(), it.next()) else {
        return Err(LoiPhanTich(i));
    };
    let muc = match m {
        "INFO" => MucDo::Info,
        "WARN" => MucDo::Canh,
        "ERROR" => MucDo::Loi,
        _ => return Err(LoiPhanTich(i)),
    };
    Ok(DongLog { muc, dich_vu: dv, noi_dung: nd })
}

fn main() {
    let log = "INFO api khoi dong\nWARN db truy van cham\nERROR api timeout upstream\nrac\nERROR db mat ket noi\nINFO api ok";
    let dong: Vec<&str> = log.lines().collect();

    // Chia viec cho 2 luong, moi luong muon (borrow) mot nua - khong sao chep, khong Arc
    let ket_qua: Vec<Result<DongLog, LoiPhanTich>> = thread::scope(|s| {
        let (a, b) = dong.split_at(dong.len() / 2);
        let off = a.len();
        let h1 = s.spawn(move || a.iter().enumerate().map(|(i, d)| phan_tich(i + 1, d)).collect::<Vec<_>>());
        let h2 = s.spawn(move || b.iter().enumerate().map(|(i, d)| phan_tich(off + i + 1, d)).collect::<Vec<_>>());
        let mut v = h1.join().unwrap();
        v.extend(h2.join().unwrap());
        v
    });

    let mut theo_muc: BTreeMap<MucDo, Vec<String>> = BTreeMap::new();
    for r in &ket_qua {
        match r {
            Ok(d) => theo_muc.entry(d.muc).or_default().push(format!("{}: {}", d.dich_vu, d.noi_dung)),
            Err(e) => println!("bo qua - {e}"),
        }
    }
    for (muc, ds) in theo_muc.iter().rev() {
        println!("{muc:?} ({}): {ds:?}", ds.len());
    }
}

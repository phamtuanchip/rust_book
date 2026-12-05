//! Linter toi gian theo tinh than Ruff/Biome/oxc: doc nhieu file nguon, ap dung luat, song song hoa
//! tren moi nhan CPU bang Rayon. Kho ma nguon duoc sinh trong bo nho de ket qua lap lai duoc.

use rayon::prelude::*;
use std::time::Instant;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
enum Luat {
    E501DongQuaDai,
    W291KhoangTrangCuoi,
    W191DungTab,
    T201ConPrint,
}

struct Loi {
    file: usize,
    dong: usize,
    luat: Luat,
}

fn kiem_tra(file: usize, nguon: &str) -> Vec<Loi> {
    let mut loi = Vec::new();
    for (i, dong) in nguon.lines().enumerate() {
        let mut bao = |luat| loi.push(Loi { file, dong: i + 1, luat });
        if dong.chars().count() > 88 { bao(Luat::E501DongQuaDai) }
        if dong.ends_with([' ', '\t']) { bao(Luat::W291KhoangTrangCuoi) }
        if dong.starts_with('\t') { bao(Luat::W191DungTab) }
        if dong.trim_start().starts_with("print(") { bao(Luat::T201ConPrint) }
    }
    loi
}

fn sinh_kho(so_file: usize) -> Vec<String> {
    (0..so_file)
        .map(|f| {
            (0..400)
                .map(|d| match (f * 31 + d * 7) % 97 {
                    0 => format!("    print(\"debug {d}\")"),
                    1 => format!("\tx_{d} = {d}"),
                    2 => format!("y = {}  ", d),
                    3 => format!("ket_qua = ham_rat_dai(tham_so_mot={d}, tham_so_hai={d}, tham_so_ba={d}, tham_so_bon={d}, tham_so_nam={d})"),
                    _ => format!("    gia_tri_{d} = tinh({d}, {f})"),
                })
                .collect::<Vec<_>>()
                .join("\n")
        })
        .collect()
}

fn main() {
    let kho = sinh_kho(4000); // 4000 file x 400 dong = 1.6 trieu dong
    let t = Instant::now();
    let tuan_tu: Vec<Loi> = kho.iter().enumerate().flat_map(|(i, s)| kiem_tra(i, s)).collect();
    let ms1 = t.elapsed().as_secs_f64() * 1e3;
    let t = Instant::now();
    let song_song: Vec<Loi> = kho.par_iter().enumerate().flat_map_iter(|(i, s)| kiem_tra(i, s)).collect();
    let ms2 = t.elapsed().as_secs_f64() * 1e3;

    assert_eq!(tuan_tu.len(), song_song.len());
    let mut thong_ke = std::collections::BTreeMap::new();
    for l in &song_song {
        *thong_ke.entry(l.luat).or_insert(0) += 1;
    }
    println!("{} file, {} loi", kho.len(), song_song.len());
    for (luat, n) in &thong_ke {
        println!("  {luat:?}: {n}");
    }
    let dau = &song_song[0];
    println!("vi du: file_{}.py:{} {:?}", dau.file, dau.dong, dau.luat);
    println!("tuan tu {ms1:.1} ms | song song {ms2:.1} ms tren {} luong (~{:.1}x)", rayon::current_num_threads(), ms1 / ms2);
}

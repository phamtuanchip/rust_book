//! Loi giai chuong 8: truy van khoang (bai 2), Dijkstra (bai 3), doi soat (bai 5).
use std::cmp::Reverse;
use std::collections::{BTreeMap, BinaryHeap, HashSet};
use std::time::Instant;

// Bai 3: dinh nao co khoang cach nho nhat thi duoc lay ra truoc
fn dijkstra(ke: &[Vec<(usize, u32)>], nguon: usize) -> Vec<Option<u32>> {
    let mut tot_nhat = vec![None; ke.len()];
    let mut hang = BinaryHeap::from([Reverse((0u32, nguon))]);
    while let Some(Reverse((kc, dinh))) = hang.pop() {
        if tot_nhat[dinh].is_some() {
            continue; // da chot tu truoc voi khoang cach nho hon
        }
        tot_nhat[dinh] = Some(kc);
        for &(sang, dai) in &ke[dinh] {
            hang.push(Reverse((kc + dai, sang)));
        }
    }
    tot_nhat
}

// Bai 5
fn thieu_long_nhau(a: &[u64], b: &[u64]) -> usize {
    a.iter().filter(|x| !b.contains(x)).count()
}

fn thieu_bang_bam(a: &[u64], b: &[u64]) -> usize {
    let b: HashSet<_> = b.iter().collect();
    a.iter().filter(|x| !b.contains(x)).count()
}

fn main() {
    // Bai 2: khoa (nam, thang, ngay) tu co thu tu dung
    let mut don: BTreeMap<(u16, u8, u8), Vec<&str>> = BTreeMap::new();
    for (ngay, ma) in [((2026, 11, 28), "D1"), ((2026, 12, 1), "D2"), ((2026, 12, 1), "D3"), ((2026, 12, 15), "D4")] {
        don.entry(ngay).or_default().push(ma);
    }
    let so_don: usize = don.range((2026, 12, 1)..=(2026, 12, 10)).map(|(_, ds)| ds.len()).sum();
    println!("bai 2: {so_don} don tu 1/12 den 10/12");

    let ke = vec![vec![(1, 7), (2, 9), (5, 14)], vec![(2, 10), (3, 15)], vec![(3, 11), (5, 2)], vec![(4, 6)], vec![], vec![(4, 9)]];
    println!("bai 3: {:?}", dijkstra(&ke, 0));

    // 20 nghin phan tu de ban long nhau khong bat ban cho qua lau
    let he_thong: Vec<u64> = (0..20_000).map(|i| i * 7).collect();
    let ngan_hang: Vec<u64> = he_thong.iter().copied().filter(|x| x % 1000 != 0).collect();
    let t = Instant::now();
    let cham = thieu_long_nhau(&he_thong, &ngan_hang);
    let t_cham = t.elapsed();
    let t = Instant::now();
    let nhanh = thieu_bang_bam(&he_thong, &ngan_hang);
    let t_nhanh = t.elapsed();
    assert_eq!(cham, nhanh);
    println!("bai 5: thieu {nhanh} giao dich; long nhau {:.1} ms, bang bam {:.1} ms", t_cham.as_secs_f64() * 1e3, t_nhanh.as_secs_f64() * 1e3);
}

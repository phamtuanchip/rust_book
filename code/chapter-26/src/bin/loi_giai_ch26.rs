//! Loi giai chuong 26: luat E711 va F401 (bai 1), doc thu muc that (bai 2), cache theo noi dung (bai 3).
use rayon::prelude::*;
use std::collections::HashMap;
use std::fs;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::io;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};

type Loi = (usize, &'static str);

fn la_ten(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

fn kiem_tra(nguon: &str) -> Vec<Loi> {
    let mut loi = vec![];
    for (i, dong) in nguon.lines().enumerate() {
        if dong.contains("== None") || dong.contains("!= None") {
            loi.push((i + 1, "E711 dung `is None`"));
        }
        // Ban don gian: chi hieu `import a` va `import a as b`
        if let Some(phan) = dong.strip_prefix("import ") {
            let ten = phan.split_whitespace().last().unwrap_or("");
            let so_lan = nguon.split(|c| !la_ten(c)).filter(|t| *t == ten).count();
            if so_lan == 1 {
                loi.push((i + 1, "F401 import khong dung"));
            }
        }
    }
    loi
}

fn tim_py(goc: &Path) -> io::Result<Vec<PathBuf>> {
    let (mut ra, mut cho) = (vec![], vec![goc.to_path_buf()]);
    while let Some(d) = cho.pop() {
        for muc in fs::read_dir(d)? {
            let p = muc?.path();
            if p.is_dir() {
                cho.push(p);
            } else if p.extension().is_some_and(|e| e == "py") {
                ra.push(p);
            }
        }
    }
    ra.sort(); // thu tu on dinh tren moi he dieu hanh
    Ok(ra)
}

// Khoa la hash noi dung: doi ten file hay `touch` khong lam mat cache
type Cache = HashMap<u64, Vec<Loi>>;

fn chay(files: &[PathBuf], cache: &mut Cache) -> io::Result<(Vec<(String, Loi)>, usize)> {
    let phai_lam = AtomicUsize::new(0);
    let kq: Vec<(String, u64, Vec<Loi>)> = files
        .par_iter()
        .map(|p| {
            let nguon = fs::read_to_string(p)?;
            let mut h = DefaultHasher::new();
            nguon.hash(&mut h);
            let khoa = h.finish();
            let loi = cache.get(&khoa).cloned().unwrap_or_else(|| {
                phai_lam.fetch_add(1, Ordering::Relaxed);
                kiem_tra(&nguon)
            });
            Ok((p.file_name().unwrap_or_default().to_string_lossy().into_owned(), khoa, loi))
        })
        .collect::<io::Result<_>>()?; // loi doc file dau tien lam dung ca lo
    cache.extend(kq.iter().map(|(_, k, l)| (*k, l.clone())));
    Ok((kq.into_iter().flat_map(|(ten, _, l)| l.into_iter().map(move |x| (ten.clone(), x))).collect(), phai_lam.into_inner()))
}

fn main() -> io::Result<()> {
    let goc = std::env::temp_dir().join(format!("loi_giai_ch26_{}", std::process::id()));
    fs::create_dir_all(goc.join("con"))?;
    fs::write(goc.join("a.py"), "import os\nimport sys\nprint(sys.argv)\n")?;
    fs::write(goc.join("con/b.py"), "import numpy as np\nif x == None:\n    y = np.zeros(3)\n")?;
    fs::write(goc.join("con/ghi_chu.txt"), "== None")?;

    let files = tim_py(&goc)?;
    let mut cache = Cache::new();
    let (loi, lam) = chay(&files, &mut cache)?;
    for (ten, (dong, thong_bao)) in &loi {
        println!("{ten}:{dong}: {thong_bao}");
    }
    println!("lan 1: kiem tra {lam}/{} file", files.len());
    println!("lan 2: kiem tra {}/{} file", chay(&files, &mut cache)?.1, files.len());
    fs::write(goc.join("a.py"), "import sys\nprint(sys.argv)\n")?;
    let (loi, lam) = chay(&files, &mut cache)?;
    println!("sau khi sua a.py: kiem tra {lam}/{} file, con {} loi", files.len(), loi.len());
    fs::remove_dir_all(goc)
}

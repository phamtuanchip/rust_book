//! Kiem tra cac vi du "co y loi" cua chuong 1 va bang tu khoa:
//! goi `rustc` that (dung toolchain trong rust-toolchain.toml), khong chay chuong trinh.

use std::path::{Path, PathBuf};
use std::process::Command;

fn rustc() -> String {
    std::env::var("RUSTC").unwrap_or_else(|_| "rustc".to_string())
}

fn thu_muc_tam(ten: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("ch01-{ten}-{}", std::process::id()));
    std::fs::create_dir_all(&d).unwrap();
    d
}

/// Bien dich (chi den buoc kiem tra kieu) va tra ve (thanh cong?, stderr).
fn bien_dich(file: &Path, edition: &str, out: &Path) -> (bool, String) {
    let r = Command::new(rustc())
        .args([
            "--edition",
            edition,
            "--crate-type",
            "bin",
            "--emit=metadata",
            "-o",
        ])
        .arg(out.join("x.rmeta"))
        .arg(file)
        .output()
        .expect("khong goi duoc rustc");
    (
        r.status.success(),
        String::from_utf8_lossy(&r.stderr).into_owned(),
    )
}

#[test]
fn vi_du_co_y_loi_bao_dung_loi() {
    let thu_muc = Path::new(env!("CARGO_MANIFEST_DIR")).join("loi");
    let out = thu_muc_tam("loi");
    let mong_doi = [
        ("cham_phay_cuoi.rs", "error[E0308]"),
        ("thieu_doi_so.rs", "error[E0061]"),
        ("gan_lai_bien_bat_bien.rs", "error[E0384]"),
        ("het_pham_vi.rs", "error[E0425]: cannot find value `y`"),
        ("ham_long_bat_bien.rs", "error[E0434]"),
        ("let_ngoai_ham.rs", "expected item, found keyword `let`"),
        ("static_mut.rs", "error[E0133]"),
        (
            "tu_khoa_lam_ten.rs",
            "expected identifier, found keyword `match`",
        ),
        (
            "println_thieu_bien.rs",
            "error[E0425]: cannot find value `tne`",
        ),
        ("dung_sau_khi_giai_phong.rs", "error[E0505]"),
    ];
    let mut so_file = std::fs::read_dir(&thu_muc).unwrap().count();
    for (file, loi) in mong_doi {
        let (ok, stderr) = bien_dich(&thu_muc.join(file), "2024", &out);
        assert!(!ok, "{file} le ra phai loi bien dich");
        assert!(
            stderr.contains(loi),
            "{file}: khong thay `{loi}` trong:\n{stderr}"
        );
        so_file -= 1;
    }
    assert_eq!(so_file, 0, "co file trong loi/ chua duoc kiem tra");
}

/// Lay cac chuoi trong mang `const <ten>` cua src/bin/tu_khoa.rs.
fn doc_danh_sach(ten: &str) -> Vec<String> {
    let src = include_str!("../src/bin/tu_khoa.rs");
    let dau = src
        .find(&format!("const {ten}:"))
        .expect("khong thay danh sach");
    let than = &src[dau..];
    let than = &than[than.find("= [").unwrap()..than.find("];").unwrap()];
    than.split('"')
        .skip(1)
        .step_by(2)
        .map(str::to_string)
        .collect()
}

fn lam_ten_bien(tu: &str, edition: &str, out: &Path) -> bool {
    let file = out.join(format!("{tu}_{edition}.rs").replace('\'', ""));
    std::fs::write(
        &file,
        format!("fn main() {{ let {tu} = 1; let _ = {tu}; }}\n"),
    )
    .unwrap();
    bien_dich(&file, edition, out).0
}

#[test]
fn bang_tu_khoa_khop_voi_rustc() {
    let out = thu_muc_tam("tu-khoa");
    let (strict, reserved, weak) = (
        doc_danh_sach("STRICT"),
        doc_danh_sach("RESERVED"),
        doc_danh_sach("WEAK"),
    );
    assert_eq!((strict.len(), reserved.len(), weak.len()), (38, 14, 5));

    // Edition 2024: strict va reserved khong lam ten bien duoc; weak thi duoc.
    for tu in strict.iter().chain(&reserved) {
        assert!(!lam_ten_bien(tu, "2024", &out), "`{tu}` le ra la tu khoa");
    }
    for tu in weak.iter().filter(|t| !t.starts_with('\'')) {
        assert!(
            lam_ten_bien(tu, "2024", &out),
            "`{tu}` la weak keyword, phai lam ten duoc"
        );
    }
    // Edition quyet dinh: async/await/dyn/try tu 2018, gen tu 2024.
    for tu in ["async", "await", "dyn", "try", "gen"] {
        assert!(
            lam_ten_bien(tu, "2015", &out),
            "`{tu}` la ten binh thuong o 2015"
        );
    }
    assert!(lam_ten_bien("gen", "2021", &out));
    // Ten thu vien/macro khong phai tu khoa.
    for ten in ["println", "vec", "main", "String", "i32", "Option"] {
        assert!(
            lam_ten_bien(ten, "2024", &out),
            "`{ten}` khong phai tu khoa"
        );
    }
}

//! Pattern matching hien dai: let-else, let chains (Rust 1.88, edition 2024),
//! if-let guard trong match (Rust 1.95), binding @, slice pattern.

fn phan_tich_cong(s: &str) -> Result<u16, String> {
    // let-else: khong khop thi phai thoat (return/break/continue/panic)
    let Some((_, cong)) = s.split_once(':') else {
        return Err(format!("thieu ':' trong '{s}'"));
    };
    cong.parse().map_err(|e| format!("cong '{cong}' khong hop le: {e}"))
}

fn mo_ta(xs: &[i32]) -> String {
    match xs {
        [] => "rong".into(),
        [x] => format!("mot phan tu {x}"),
        [dau, .., cuoi] if dau == cuoi => format!("dau = cuoi = {dau}"),
        [dau, giua @ .., cuoi] => format!("{dau} ... ({} phan tu giua) ... {cuoi}", giua.len()),
    }
}

fn phan_loai_tuoi(t: u32) -> &'static str {
    match t {
        n @ 0..=12 if n < 6 => "mam non",
        0..=12 => "thieu nhi",
        13..=19 => "thieu nien",
        _ => "truong thanh",
    }
}

fn main() {
    for s in ["localhost:8080", "khong_co_cong", "host:99999"] {
        println!("{s:>16} -> {:?}", phan_tich_cong(s));
    }

    // let chains: noi nhieu `let` va dieu kien bang && (Rust 1.88, can edition 2024)
    let cau_hinh = Some("port=8443");
    if let Some(dong) = cau_hinh
        && let Some((khoa, gia_tri)) = dong.split_once('=')
        && khoa == "port"
        && let Ok(cong) = gia_tri.parse::<u16>()
    {
        println!("cong cau hinh: {cong}");
    }

    // if-let guard trong nhanh match (Rust 1.95)
    for dau_vao in [Some("42"), Some("abc"), None] {
        let kq = match dau_vao {
            Some(s) if let Ok(n) = s.parse::<i32>() => format!("so {n}"),
            Some(s) => format!("chuoi '{s}'"),
            None => "khong co".into(),
        };
        println!("{kq}");
    }

    for xs in [&[][..], &[7], &[1, 2, 1], &[1, 2, 3, 4, 5]] {
        println!("{}", mo_ta(xs));
    }
    for t in [3, 9, 15, 40] {
        println!("{t} tuoi: {}", phan_loai_tuoi(t));
    }
}

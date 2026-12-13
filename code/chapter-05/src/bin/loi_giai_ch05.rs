//! Loi giai chuong 5.

const NGUYEN_AM: &str = "aăâeêioôơuưyàằầèềìòồờùừỳáắấéếíóốớúứýảẳẩẻểỉỏổởủửỷãẵẫẽễĩõỗỡũữỹạặậẹệịọộợụựỵ";

// Bai 1
fn dem_nguyen_am(s: &str) -> usize {
    s.chars().flat_map(char::to_lowercase).filter(|&c| NGUYEN_AM.contains(c)).count()
}

// Bai 2: hai `&mut` khong chong nhau
fn hoan_doi_dau_cuoi(v: &mut [i32]) {
    if let Some((dau, con_lai)) = v.split_first_mut()
        && let Some((cuoi, _)) = con_lai.split_last_mut()
    {
        (*dau, *cuoi) = (*cuoi, *dau);
    }
}

// Bai 3
fn tang_dan(v: &[i32]) -> bool {
    v.array_windows::<2>().all(|[a, b]| a < b)
}

// Bai 4: ket qua la mot cua so nhin vao `s`
fn tu_dai_nhat(s: &str) -> &str {
    let mut dai_nhat = "";
    for tu in s.split_whitespace() {
        if tu.chars().count() > dai_nhat.chars().count() {
            dai_nhat = tu;
        }
    }
    dai_nhat
}

fn main() {
    println!("bai 1: {}", dem_nguyen_am("Ổn định, An toàn"));

    let mut v = [1, 2, 3, 4];
    hoan_doi_dau_cuoi(&mut v);
    hoan_doi_dau_cuoi(&mut []); // danh sach rong: khong lam gi, khong panic
    println!("bai 2: {v:?}");

    println!("bai 3: {} {}", tang_dan(&[1, 2, 5]), tang_dan(&[1, 1]));
    println!("bai 4: {}", tu_dai_nhat("quy tắc mượn của Rust rất nghiêm"));

    let mut so = vec![1, 2, 3];
    for i in 0..so.len() {
        let x = so[i]; // chep i32 ra, khong giu tham chieu
        so.push(x * 10);
    }
    println!("bai 5: {so:?}");
    assert_eq!(v, [4, 2, 3, 1]);
    assert_eq!(so, [1, 2, 3, 10, 20, 30]);
}

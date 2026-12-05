//! Lifetime: chu thich cho trinh bien dich biet tham chieu tra ve "song" lau bao nhieu
//! so voi du lieu goc. Lifetime khong thay doi thoi gian song - chi mo ta va kiem tra.

// Ket qua song khong lau hon ngan nhat trong hai dau vao
fn dai_hon<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() >= y.len() { x } else { y }
}

// Struct giu tham chieu -> can tham so lifetime
struct TuKhoa<'a> {
    tu: &'a str,
    vi_tri: usize,
}

struct BoTach<'a> {
    con_lai: &'a str,
    da_qua: usize, // so byte da duyet, de tinh vi tri trong chuoi goc
}

impl<'a> Iterator for BoTach<'a> {
    type Item = TuKhoa<'a>; // moi tu la mot lat cua chuoi GOC, khong sao chep
    fn next(&mut self) -> Option<TuKhoa<'a>> {
        let bat_dau = self.con_lai.find(|c: char| c.is_alphanumeric())?;
        let s = &self.con_lai[bat_dau..];
        let ket_thuc = s.find(|c: char| !c.is_alphanumeric()).unwrap_or(s.len());
        let tu = &s[..ket_thuc];
        let vi_tri = self.da_qua + bat_dau;
        self.con_lai = &s[ket_thuc..];
        self.da_qua = vi_tri + ket_thuc;
        Some(TuKhoa { tu, vi_tri })
    }
}

// Quy tac luoc bo (elision): 1 tham so tham chieu -> ket qua cung lifetime, khong can viet
fn chu_dau(s: &str) -> &str {
    &s[..s.chars().next().map_or(0, char::len_utf8)]
}

// 'static: song suot chuong trinh (chuoi hang, du lieu bi leak co chu y)
const LOI_CHAO: &str = "xin chao";

fn main() {
    let a = String::from("lifetime");
    let kq;
    {
        let b = String::from("borrow");
        kq = dai_hon(&a, &b);
        println!("dai hon: {kq}"); // dung trong scope cua b -> hop le
    }
    // println!("{kq}"); // LOI E0597: `b` khong song du lau

    let van_ban = String::from("Rust: an-toan, nhanh & dong thoi!");
    for t in (BoTach { con_lai: &van_ban, da_qua: 0 }) {
        print!("{}@{} ", t.tu, t.vi_tri);
    }
    println!();
    println!("chu dau: {} | {}", chu_dau("Ân"), LOI_CHAO);
}

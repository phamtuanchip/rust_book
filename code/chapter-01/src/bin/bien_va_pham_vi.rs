//! `let`/`mut`, bien cuc bo, khoi long, shadowing, `const`/`static` cap module,
//! va su khac nhau giua ham long (khong bat bien ngoai) voi closure (co bat).

// Muc cap module: phai ghi kieu, gia tri biet luc bien dich.
const PHI_TOI_THIEU: u64 = 1_000;
static TEN_DICH_VU: &str = "cong-thanh-toan";

fn in_cau_hinh() {
    // Ham nao trong module cung doc duoc const/static.
    println!("[{TEN_DICH_VU}] phi toi thieu = {PHI_TOI_THIEU}");
}

fn main() {
    in_cau_hinh();

    // 1. let va mut
    let so_giao_dich = 3; // bat bien
    let mut tong = 0; // kha bien
    tong += 100;
    tong += 250;
    println!("so_giao_dich = {so_giao_dich}, tong = {tong}");

    // 2. Khoi long: bien sinh ra trong khoi chet o cuoi khoi.
    let x = 10;
    {
        let y = 5; // chi song trong khoi nay
        let x = x + y; // shadow `x` cua khoi ngoai, chi trong khoi
        println!("trong khoi: x = {x}, y = {y}");
    }
    println!("ngoai khoi: x = {x}"); // x ngoai van la 10; y da het pham vi

    // 3. Shadowing cung pham vi: tao bien MOI, co the doi kieu.
    let dau_vao = " 42 ";
    let dau_vao = dau_vao.trim();
    let dau_vao: u32 = dau_vao.parse().expect("phai la so");
    println!("dau_vao (u32) = {}", dau_vao + 1);

    // 4. Ham long: chi thay muc cap module va tham so cua no,
    //    KHONG thay bien cuc bo `he_so` cua main.
    let he_so = 3;
    fn tinh_phi(so_tien: u64) -> u64 {
        (so_tien / 100).max(PHI_TOI_THIEU) // dung const cap module: duoc
    }
    println!("tinh_phi(50_000) = {}", tinh_phi(50_000));

    // 5. Closure: bat (capture) `he_so` tu moi truong xung quanh.
    let nhan_he_so = |n: u64| n * he_so;
    println!("nhan_he_so(21) = {}", nhan_he_so(21));
}

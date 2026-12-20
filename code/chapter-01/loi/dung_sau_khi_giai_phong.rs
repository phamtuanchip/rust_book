// Co y loi: ban da bo comment cua `an_toan_bo_nho.rs`.
fn main() {
    let ban_ghi = vec![String::from("an"), String::from("binh")];
    let dau_tien = &ban_ghi[0];
    drop(ban_ghi);
    println!("{dau_tien}");
}

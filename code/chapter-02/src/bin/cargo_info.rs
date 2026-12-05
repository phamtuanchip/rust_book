//! Cargo truyen thong tin goi (package) vao chuong trinh qua bien moi truong luc bien dich.

fn main() {
    println!("Goi: {} v{}", env!("CARGO_PKG_NAME"), env!("CARGO_PKG_VERSION"));
    println!("Rust toi thieu (rust-version): {}", env!("CARGO_PKG_RUST_VERSION"));
    println!("Che do build: {}", if cfg!(debug_assertions) { "debug" } else { "release" });
    println!("He dieu hanh dich: {}, kien truc: {}", std::env::consts::OS, std::env::consts::ARCH);
    println!("Kich thuoc con tro: {} byte", size_of::<usize>());
}

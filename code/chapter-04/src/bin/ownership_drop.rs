//! Thu tu huy (drop) va RAII: tai nguyen duoc giai phong dung luc, khong can GC hay free() thu cong.

struct TaiNguyen(&'static str);

impl Drop for TaiNguyen {
    fn drop(&mut self) {
        println!("  drop {}", self.0);
    }
}

fn main() {
    println!("bat dau main");
    let _a = TaiNguyen("A");
    {
        let _b = TaiNguyen("B");
        let _c = TaiNguyen("C");
        println!("het scope trong");
    } // C roi B bi drop (nguoc thu tu khai bao)
    let d = TaiNguyen("D");
    drop(d); // huy som bang std::mem::drop
    let v = vec![TaiNguyen("v0"), TaiNguyen("v1")];
    let dau = v.into_iter().next(); // v0 duoc lay ra, v1 bi drop ngay khi iterator bi huy
    println!("con giu: {}", dau.as_ref().map_or("-", |t| t.0));
    println!("ket thuc main");
} // dau (v0) roi A bi drop

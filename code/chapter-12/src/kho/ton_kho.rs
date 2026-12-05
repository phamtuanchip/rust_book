use super::san_pham::SanPham; // `super` = module cha (kho)
use std::collections::BTreeMap;

#[derive(Default)]
pub struct TonKho {
    hang: BTreeMap<String, (SanPham, u32)>,
}

impl TonKho {
    pub fn nhap(&mut self, sp: SanPham, so_luong: u32) {
        self.hang.entry(sp.sku.clone()).or_insert((sp, 0)).1 += so_luong;
    }
    pub fn gia_tri(&self) -> u64 {
        self.hang.values().map(|(sp, n)| sp.gia() as u64 * *n as u64).sum()
    }
    pub fn liet_ke(&self) -> impl Iterator<Item = (&str, u32)> {
        self.hang.iter().map(|(sku, (_, n))| (sku.as_str(), *n))
    }
}

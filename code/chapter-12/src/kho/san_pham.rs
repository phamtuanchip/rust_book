#[derive(Debug, Clone)]
pub struct SanPham {
    pub sku: String,
    pub ten: String,
    gia: u32, // truong rieng: chi doi duoc qua phuong thuc -> giu bat bien "gia > 0"
}

impl SanPham {
    pub fn moi(ten: &str, gia: u32) -> Option<SanPham> {
        (gia > 0).then(|| SanPham { sku: crate::ma_hoa_sku(ten), ten: ten.to_string(), gia })
    }
    pub fn gia(&self) -> u32 {
        self.gia
    }
}

//! Thu vien `chapter_12`: minh hoa module, quyen truy cap (pub, pub(crate)) va re-export.

pub mod kho; // noi dung o src/kho/mod.rs va src/kho/*.rs
mod noi_bo; // module rieng: ben ngoai crate khong thay

// Re-export: nguoi dung viet `chapter_12::SanPham` thay vi `chapter_12::kho::san_pham::SanPham`
pub use kho::san_pham::SanPham;

/// Phien ban API cong khai.
pub const PHIEN_BAN: &str = "1.0";

/// Ham cong khai dung ham noi bo.
pub fn ma_hoa_sku(ten: &str) -> String {
    noi_bo::chuan_hoa(ten)
}

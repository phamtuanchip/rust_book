//! Thu vien `#![no_std]`: chi dung `core`, khong heap, khong he dieu hanh.
//! Chay duoc tren vi dieu khien, trong kernel, hoac bien dich sang WebAssembly.
#![no_std]

/// Hang doi vong co dinh N phan tu - cau truc kinh dien cua firmware (bo dem UART, su kien).
pub struct VongDem<T: Copy, const N: usize> {
    du_lieu: [T; N],
    dau: usize,
    so: usize,
}

impl<T: Copy + Default, const N: usize> Default for VongDem<T, N> {
    fn default() -> Self {
        VongDem { du_lieu: [T::default(); N], dau: 0, so: 0 }
    }
}

impl<T: Copy, const N: usize> VongDem<T, N> {
    /// Day vao; day thi tra lai phan tu (khong ghi de, khong cap phat).
    pub fn day(&mut self, x: T) -> Result<(), T> {
        if self.so == N {
            return Err(x);
        }
        self.du_lieu[(self.dau + self.so) % N] = x;
        self.so += 1;
        Ok(())
    }
    pub fn lay(&mut self) -> Option<T> {
        if self.so == 0 {
            return None;
        }
        let x = self.du_lieu[self.dau];
        self.dau = (self.dau + 1) % N;
        self.so -= 1;
        Some(x)
    }
    pub fn len(&self) -> usize {
        self.so
    }
    pub fn is_empty(&self) -> bool {
        self.so == 0
    }
}

/// Tinh CRC-8 (da thuc 0x07) - kiem tra goi tin cam bien; bang tra tinh luc bien dich.
pub const fn crc8(du_lieu: &[u8]) -> u8 {
    let mut crc = 0u8;
    let mut i = 0;
    while i < du_lieu.len() {
        crc ^= du_lieu[i];
        let mut b = 0;
        while b < 8 {
            crc = if crc & 0x80 != 0 { (crc << 1) ^ 0x07 } else { crc << 1 };
            b += 1;
        }
        i += 1;
    }
    crc
}

/// Doi so thanh chuoi KHONG can heap (Rust 1.98: format_into + NumBuffer).
pub fn so_thanh_chuoi(n: u32, buf: &mut core::fmt::NumBuffer<u32>) -> &str {
    n.format_into(buf)
}

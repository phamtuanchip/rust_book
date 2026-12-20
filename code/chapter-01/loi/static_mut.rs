// Co y loi: doc/ghi `static mut` can `unsafe` vi nhieu luong co the cung sua.
static mut DEM: u32 = 0;

fn main() {
    DEM += 1;
}

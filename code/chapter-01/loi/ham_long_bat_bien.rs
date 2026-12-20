// Co y loi: ham long (`fn` ben trong ham) khong bat bien cuc bo cua ham ngoai.
fn main() {
    let he_so = 3;
    fn nhan(n: u64) -> u64 {
        n * he_so
    }
    println!("{}", nhan(21));
}

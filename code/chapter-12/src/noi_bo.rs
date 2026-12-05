// pub(crate): dung duoc o moi noi trong crate nhung khong lo ra ngoai
pub(crate) fn chuan_hoa(ten: &str) -> String {
    ten.split_whitespace().map(|t| t.to_uppercase()).collect::<Vec<_>>().join("-")
}

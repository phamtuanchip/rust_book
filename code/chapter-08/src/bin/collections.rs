//! Vec, String, HashMap, HashSet, BTreeMap, VecDeque, BinaryHeap: chon dung cau truc cho bai toan.

use std::collections::{BTreeMap, BinaryHeap, HashMap, HashSet, VecDeque};
use std::cmp::Reverse;

fn main() {
    // Vec: mang dong tren heap (ptr, len, capacity)
    let mut v: Vec<i32> = Vec::with_capacity(4);
    v.extend([5, 3, 8, 1]);
    v.sort_unstable();
    println!("Vec {v:?} len={} cap>={}", v.len(), v.capacity());

    // String la Vec<u8> dam bao UTF-8
    let mut s = String::from("Hà Nội");
    s.push_str(" - Sài Gòn");
    println!("{s}: {} byte, {} ky tu", s.len(), s.chars().count());

    // HashMap: dem tan suat tu bang entry API
    let van_ban = "rust nhanh rust an toan rust dong thoi an toan";
    let mut dem: HashMap<&str, usize> = HashMap::new();
    for tu in van_ban.split_whitespace() {
        *dem.entry(tu).or_insert(0) += 1;
    }
    // BTreeMap: co thu tu khoa -> in ra on dinh
    let co_thu_tu: BTreeMap<_, _> = dem.iter().collect();
    println!("tan suat {co_thu_tu:?}");

    let tap: HashSet<char> = "mississippi".chars().collect();
    let mut ky_tu: Vec<_> = tap.into_iter().collect();
    ky_tu.sort();
    println!("ky tu khac nhau {ky_tu:?}");

    // VecDeque: hang doi hai dau, push/pop O(1) ca hai phia
    let mut hang_doi: VecDeque<&str> = VecDeque::from(["a", "b", "c", "d"]);
    hang_doi.rotate_left(1);
    // pop_front_if (Rust 1.93): chi lay ra neu thoa dieu kien
    let lay = hang_doi.pop_front_if(|x| *x == "b");
    println!("deque {hang_doi:?}, lay {lay:?}");

    // BinaryHeap: hang doi uu tien (max-heap); Reverse -> min-heap
    let mut heap = BinaryHeap::new();
    for (uu_tien, viec) in [(3, "deploy"), (1, "docs"), (5, "hotfix")] {
        heap.push(Reverse((uu_tien, viec)));
    }
    while let Some(Reverse((p, viec))) = heap.pop() {
        print!("{viec}({p}) ");
    }
    println!();
}

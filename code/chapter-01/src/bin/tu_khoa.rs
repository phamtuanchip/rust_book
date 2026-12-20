//! Tu khoa Rust (edition 2024) theo ba nhom cua Rust Reference:
//! strict, reserved, weak. Dem so luong va phan biet voi ten thu vien/macro.
//! Nguon: https://doc.rust-lang.org/reference/keywords.html

// Strict: co nghia ngay bay gio, khong dung lam ten.
// Reference liet ke ca `_`; o day tach rieng de de dem.
const STRICT: [&str; 38] = [
    "as", "async", "await", "break", "const", "continue", "crate", "dyn", "else", "enum", "extern",
    "false", "fn", "for", "if", "impl", "in", "let", "loop", "match", "mod", "move", "mut", "pub",
    "ref", "return", "self", "Self", "static", "struct", "super", "trait", "true", "type",
    "unsafe", "use", "where", "while",
];

// Reserved: chua dung, giu cho tuong lai; cam lam ten nhu strict.
const RESERVED: [&str; 14] = [
    "abstract", "become", "box", "do", "final", "gen", "macro", "override", "priv", "try",
    "typeof", "unsized", "virtual", "yield",
];

// Weak: chi dac biet trong mot so ngu canh; o cho khac la ten binh thuong.
const WEAK: [&str; 5] = ["'static", "macro_rules", "raw", "safe", "union"];

fn in_nhom(ten: &str, ds: &[&str]) {
    println!("{ten} ({}):", ds.len());
    for dong in ds.chunks(10) {
        println!("  {}", dong.join(" "));
    }
}

fn main() {
    in_nhom("strict, khong ke `_`", &STRICT);
    in_nhom("reserved", &RESERVED);
    in_nhom("weak", &WEAK);
    println!(
        "cam lam ten (strict + `_` + reserved): {} + 1 + {} = {}",
        STRICT.len(),
        RESERVED.len(),
        STRICT.len() + 1 + RESERVED.len()
    );

    // Weak keyword dung lam ten bien duoc.
    let union = 1;
    let safe = 2;
    let raw = 3;
    println!("union + safe + raw = {}", union + safe + raw);

    // Raw identifier `r#`: dung tu khoa lam ten (tru crate, self, Self, super, _).
    let r#match = 10;
    let r#gen = 20;
    println!("r#match + r#gen = {}", r#match + r#gen);

    // Ten trong thu vien chuan va ten macro KHONG phai tu khoa.
    let println = "chi la mot bien";
    let vec = vec![1, 2, 3]; // bien `vec` va macro `vec!` khong dung nhau
    let main = "ten ham cung khong phai tu khoa";
    println!("{println}; {vec:?}; {main}");
}

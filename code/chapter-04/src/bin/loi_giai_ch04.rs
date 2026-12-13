//! Loi giai chuong 4: thu tu drop (bai 1) va noi chuoi tai cho (bai 3).

struct TepTam(String);

impl Drop for TepTam {
    fn drop(&mut self) {
        println!("xoa tep {}", self.0);
    }
}

// Nhan han `a` nen duoc phep sua tai cho; chi muon `b` vi chi can doc.
fn noi(mut a: String, b: &str) -> String {
    a.push_str(b);
    a
}

fn main() {
    let _ngoai = TepTam("ngoai.tmp".into());
    {
        let _giua = TepTam("giua.tmp".into());
        {
            let _trong = TepTam("trong.tmp".into());
            println!("dang o pham vi trong cung");
        }
        println!("ra pham vi giua");
    }

    let mut a = String::with_capacity(64);
    a.push_str("xin ");
    let dia_chi_truoc = a.as_ptr();
    let kq = noi(a, "chao");
    println!("{kq}, cap phat lai: {}", kq.as_ptr() != dia_chi_truoc);
    assert_eq!(kq.as_ptr(), dia_chi_truoc);
}

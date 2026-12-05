//! Proxy TCP toi gian kieu Pingora/NGINX viet bang Tokio: nhan ket noi tu client, mo ket noi toi upstream,
//! chuyen du lieu hai chieu. Ca upstream, proxy va client chay trong cung tien trinh tren 127.0.0.1.

use tokio::io::{AsyncReadExt, AsyncWriteExt, copy_bidirectional};
use tokio::net::{TcpListener, TcpStream};

#[tokio::main]
async fn main() -> std::io::Result<()> {
    // 1. Upstream: dich vu "backend" tra loi bang chu hoa
    let upstream = TcpListener::bind("127.0.0.1:0").await?; // cong 0: he dieu hanh tu chon
    let dia_chi_up = upstream.local_addr()?;
    tokio::spawn(async move {
        loop {
            let (mut s, _) = upstream.accept().await.unwrap();
            tokio::spawn(async move {
                let mut buf = vec![0; 1024];
                let n = s.read(&mut buf).await.unwrap();
                let tra_loi = format!("backend: {}", String::from_utf8_lossy(&buf[..n]).to_uppercase());
                s.write_all(tra_loi.as_bytes()).await.unwrap();
            });
        }
    });

    // 2. Proxy: moi ket noi client -> mot task nhe, chuyen byte hai chieu, khong sao chep thua
    let proxy = TcpListener::bind("127.0.0.1:0").await?;
    let dia_chi_proxy = proxy.local_addr()?;
    tokio::spawn(async move {
        loop {
            let (mut client, _) = proxy.accept().await.unwrap();
            tokio::spawn(async move {
                let mut up = TcpStream::connect(dia_chi_up).await.unwrap();
                let _ = copy_bidirectional(&mut client, &mut up).await; // client dong -> ket thuc
            });
        }
    });

    // 3. 100 client dong thoi goi qua proxy
    let mut tasks = tokio::task::JoinSet::new();
    for i in 0..100 {
        tasks.spawn(async move {
            let mut s = TcpStream::connect(dia_chi_proxy).await.unwrap();
            s.write_all(format!("yeu cau {i}").as_bytes()).await.unwrap();
            s.shutdown().await.unwrap(); // bao het du lieu gui
            let mut tra = String::new();
            s.read_to_string(&mut tra).await.unwrap();
            (i, tra)
        });
    }
    let mut ket_qua = tasks.join_all().await;
    ket_qua.sort();
    println!("{} phan hoi qua proxy", ket_qua.len());
    for (i, tra) in ket_qua.iter().take(3) {
        println!("  client {i}: {tra}");
    }
    Ok(())
}

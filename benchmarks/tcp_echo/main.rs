use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};

#[tokio::main]
async fn main() {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let server = tokio::spawn(async move {
        let (mut sock, _) = listener.accept().await.unwrap();
        let _ = sock.set_nodelay(true);
        let mut buf = [0u8; 64];
        while sock.read_exact(&mut buf).await.is_ok() {
            if sock.write_all(&buf).await.is_err() {
                break;
            }
        }
    });
    let mut client = TcpStream::connect(addr).await.unwrap();
    let _ = client.set_nodelay(true);
    let msg = [b'x'; 64];
    let mut resp = [0u8; 64];
    let mut total: usize = 0;
    for _ in 0..20_000 {
        client.write_all(&msg).await.unwrap();
        client.read_exact(&mut resp).await.unwrap();
        total += resp.len();
    }
    drop(client);
    let _ = server.await;
    println!("{}", total);
}

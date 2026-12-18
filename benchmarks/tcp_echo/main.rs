use std::{io::{Read, Write}, net::{TcpListener, TcpStream}, thread};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let server = thread::spawn(move || {
        let (mut sock, _) = listener.accept().unwrap();
        let _ = sock.set_nodelay(true);
        let mut buf = [0u8; 64];
        while sock.read_exact(&mut buf).is_ok() {
            if sock.write_all(&buf).is_err() { break; }
        }
    });
    let mut client = TcpStream::connect(addr).unwrap();
    let _ = client.set_nodelay(true);
    let msg = [b'x'; 64];
    let mut resp = [0u8; 64];
    let mut total: usize = 0;
    for _ in 0..20_000 {
        client.write_all(&msg).unwrap();
        client.read_exact(&mut resp).unwrap();
        total += resp.len();
    }
    drop(client);
    server.join().unwrap();
    println!("{}", total);
}

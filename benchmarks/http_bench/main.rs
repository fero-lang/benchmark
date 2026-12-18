use std::{io::{Read, Write}, net::{TcpListener, TcpStream}, thread};

const REQ: &[u8] = b"GET /ping HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n\r\n";
const RESP: &[u8] = b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nok";

fn handle_conn(mut sock: TcpStream) {
    let _ = sock.set_nodelay(true);
    let mut buf = [0u8; 256];
    let mut filled = 0usize;
    loop {
        let n = match sock.read(&mut buf[filled..]) {
            Ok(0) | Err(_) => break,
            Ok(n) => n,
        };
        filled += n;
        while filled >= REQ.len() {
            if sock.write_all(RESP).is_err() { return; }
            buf.copy_within(REQ.len()..filled, 0);
            filled -= REQ.len();
        }
    }
}

fn main() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let workers = 8usize;
    let per_worker = 500usize;
    let accept_t = thread::spawn(move || {
        let mut hs = Vec::new();
        for _ in 0..workers {
            let (sock, _) = listener.accept().unwrap();
            hs.push(thread::spawn(move || handle_conn(sock)));
        }
        for h in hs { let _ = h.join(); }
    });
    let mut clients = Vec::new();
    for _ in 0..workers {
        clients.push(thread::spawn(move || {
            let mut cli = TcpStream::connect(addr).unwrap();
            let _ = cli.set_nodelay(true);
            let mut rbuf = [0u8; 64];
            let mut ok = 0usize;
            for _ in 0..per_worker {
                cli.write_all(REQ).unwrap();
                cli.read_exact(&mut rbuf[..RESP.len()]).unwrap();
                if &rbuf[RESP.len() - 2..RESP.len()] == b"ok" { ok += 1; }
            }
            ok
        }));
    }
    let mut total = 0usize;
    for c in clients { total += c.join().unwrap(); }
    accept_t.join().unwrap();
    println!("{}", total);
}

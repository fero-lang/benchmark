use std::{fs::File, io::{Read, Write}};

fn main() {
    let chunk_size: usize = 65536;
    let chunks: usize = 2048;
    let mut buf = vec![0u8; chunk_size];
    for i in 0..chunk_size {
        buf[i] = ((i * 37 + 17) & 0xff) as u8;
    }
    let path = std::env::temp_dir().join(format!("rust-bench-io-{}.bin", std::process::id()));
    {
        let mut f = File::create(&path).unwrap();
        for _ in 0..chunks {
            f.write_all(&buf).unwrap();
        }
        f.flush().unwrap();
    }
    let mut hash: u32 = 2166136261;
    {
        let mut f = File::open(&path).unwrap();
        let mut rbuf = vec![0u8; chunk_size];
        loop {
            let n = f.read(&mut rbuf).unwrap();
            if n == 0 { break; }
            for i in 0..n {
                hash = (hash ^ (rbuf[i] as u32)).wrapping_mul(16777619);
            }
        }
    }
    let _ = std::fs::remove_file(&path);
    println!("{}", hash);
}

use sha2::{Digest, Sha256};

fn main() {
    let chunk: usize = 1024 * 1024;
    let blocks: usize = 128;
    let mut buf = vec![0u8; chunk];
    for j in 0..chunk {
        buf[j] = ((j * 31 + 17) & 255) as u8;
    }

    let mut hasher = Sha256::new();
    for i in 0..blocks {
        buf[0] = (i & 255) as u8;
        buf[chunk - 1] = ((i * 7) & 255) as u8;
        hasher.update(&buf);
    }
    let out = hasher.finalize();
    for b in out {
        print!("{:02x}", b);
    }
    println!();
}

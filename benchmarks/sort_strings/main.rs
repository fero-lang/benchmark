fn main() {
    let n: usize = 300_000;
    let hex = b"0123456789abcdef";
    let mut v: Vec<String> = Vec::with_capacity(n);
    let mut state: u64 = 0xfeed_face_cafe_babe;

    for i in 0..n {
        state = state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        let mut s = String::with_capacity(20);
        s.push_str("k_");
        let mut x = state;
        for _ in 0..12 {
            s.push(hex[(x & 15) as usize] as char);
            x >>= 4;
        }
        s.push('_');
        s.push(hex[((i >> 8) & 15) as usize] as char);
        s.push(hex[((i >> 4) & 15) as usize] as char);
        s.push(hex[(i & 15) as usize] as char);
        v.push(s);
    }

    v.sort();

    let mut h: u64 = 14695981039346656037;
    for s in &v {
        let b = s.as_bytes();
        h = (h ^ b[2] as u64).wrapping_mul(1099511628211);
        h = (h ^ b[13] as u64).wrapping_mul(1099511628211);
    }
    println!("{}:{}:{}:{:016x}", v[0], v[n / 2], v[n - 1], h);
}

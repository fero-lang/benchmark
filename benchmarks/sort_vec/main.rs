fn main() {
    let n: usize = 2_000_000;
    let mut a: Vec<i32> = Vec::with_capacity(n);
    let mut s: u32 = 123456789;
    for _ in 0..n {
        s = s.wrapping_mul(1664525).wrapping_add(1013904223);
        a.push((s & 0x7fff_ffff) as i32);
    }
    a.sort();
    println!("{}", a[0] ^ a[n / 2] ^ a[n - 1]);
}

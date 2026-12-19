fn main() {
    let window: usize = 4_096;
    let iters: usize = 200_000;
    let mut slots: Vec<Vec<u8>> = (0..window).map(|_| Vec::new()).collect();

    let mut acc: u64 = 0;
    for i in 0..iters {
        let len = 1024 + ((i * 37) % 6144);
        let mut buf: Vec<u8> = vec![0u8; len];
        let mut k = 0usize;
        while k < len {
            buf[k] = ((i + k) & 255) as u8;
            k += 64;
        }
        buf[len - 1] = (i & 255) as u8;

        let slot_idx = i & (window - 1);
        if !slots[slot_idx].is_empty() {
            let old = &slots[slot_idx];
            acc = acc.wrapping_add(old[0] as u64 + old[old.len() - 1] as u64 + old.len() as u64);
        }
        slots[slot_idx] = buf;
    }

    for s in &slots {
        if !s.is_empty() {
            acc = acc.wrapping_add(s[0] as u64 + s[s.len() - 1] as u64 + s.len() as u64);
        }
    }
    println!("{}", acc);
}

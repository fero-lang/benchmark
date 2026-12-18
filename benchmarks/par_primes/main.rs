use std::thread;

fn is_prime(n: u64) -> bool {
    if n < 2 { return false; }
    if n < 4 { return true; }
    if n % 2 == 0 || n % 3 == 0 { return false; }
    let mut i: u64 = 5;
    while i * i <= n {
        if n % i == 0 || n % (i + 2) == 0 { return false; }
        i += 6;
    }
    true
}

fn count_range(lo: u64, hi: u64) -> u64 {
    let mut c: u64 = 0;
    let mut n = lo;
    while n < hi {
        if is_prime(n) { c += 1; }
        n += 1;
    }
    c
}

fn main() {
    let limit: u64 = 20_000_000;
    let threads: u64 = 8;
    let chunk = (limit + threads - 1) / threads;
    let mut handles = Vec::new();
    for t in 0..threads {
        let lo = t * chunk;
        let hi = ((t + 1) * chunk).min(limit);
        handles.push(thread::spawn(move || count_range(lo, hi)));
    }
    let mut total: u64 = 0;
    for h in handles {
        total += h.join().unwrap();
    }
    println!("{}", total);
}

fn main() {
    let n: usize = 50_000_000;
    let mut is_prime = vec![1u8; n + 1];
    is_prime[0] = 0;
    is_prime[1] = 0;
    let mut p: usize = 2;
    while p * p <= n {
        if is_prime[p] == 1 {
            let mut m = p * p;
            while m <= n {
                is_prime[m] = 0;
                m += p;
            }
        }
        p += 1;
    }
    let mut count: usize = 0;
    for i in 2..=n {
        count += is_prime[i] as usize;
    }
    println!("{}", count);
}

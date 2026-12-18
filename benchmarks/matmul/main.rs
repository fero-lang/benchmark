fn main() {
    let n: usize = 512;
    let mut a = vec![0.0_f64; n * n];
    let mut b = vec![0.0_f64; n * n];
    let mut c = vec![0.0_f64; n * n];
    for i in 0..n {
        for j in 0..n {
            a[i * n + j] = (((i * 31 + j * 17) % 100) as f64) * 0.01;
            b[i * n + j] = (((i * 13 + j * 29) % 100) as f64) * 0.01;
        }
    }
    for i in 0..n {
        let row_i = i * n;
        for k in 0..n {
            let aik = a[row_i + k];
            let row_k = k * n;
            for j in 0..n {
                c[row_i + j] += aik * b[row_k + j];
            }
        }
    }
    println!("{:.4}", c[256 * n + 256]);
}

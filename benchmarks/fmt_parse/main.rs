use std::fmt::Write;

fn main() {
    let n: i64 = 300_000;
    let mut sum_i: i64 = 0;
    let mut sum_f: i64 = 0;
    let mut buf = String::with_capacity(64);
    let mut state: u64 = 0x1234_5678_9abc_def0;

    for _ in 0..n {
        state = state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        let iv: i64 = ((state >> 33) as i64) - 1_073_741_824;
        let cents: i64 = (((state >> 16) as i64) % 200_001) - 100_000;
        let fv: f64 = (cents as f64) / 100.0;

        buf.clear();
        let _ = write!(&mut buf, "{},{:.2}", iv, fv);
        if let Some((a, b)) = buf.split_once(',') {
            let pi: i64 = a.parse().unwrap();
            let pf: f64 = b.parse().unwrap();
            sum_i = sum_i.wrapping_add(pi);
            let scaled = if pf >= 0.0 {
                (pf * 100.0 + 0.5) as i64
            } else {
                (pf * 100.0 - 0.5) as i64
            };
            sum_f = sum_f.wrapping_add(scaled);
        }
    }
    println!("{}:{}", sum_i, sum_f);
}

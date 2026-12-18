fn main() {
    let size: usize = 2000;
    let max_iter: i64 = 100;
    let inv = 1.0 / (size as f64);
    let mut total: i64 = 0;
    for y in 0..size {
        let ci = (y as f64) * 3.0 * inv - 1.5;
        for x in 0..size {
            let cr = (x as f64) * 3.0 * inv - 2.0;
            let mut zr = 0.0_f64;
            let mut zi = 0.0_f64;
            let mut iter: i64 = 0;
            while iter < max_iter {
                let zr2 = zr * zr;
                let zi2 = zi * zi;
                if zr2 + zi2 > 4.0 { break; }
                zi = 2.0 * zr * zi + ci;
                zr = zr2 - zi2 + cr;
                iter += 1;
            }
            total += iter;
        }
    }
    println!("{}", total);
}

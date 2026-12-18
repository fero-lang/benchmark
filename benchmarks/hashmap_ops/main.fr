use std::collections::HashMap;
fn main() {
    let n: i64 = 500_000;
    let mut m: HashMap<i64, i64> = HashMap::new();
    for i in 0..n {
        let k = (i * 2654435761) & 0x7fff_ffff;
        m.insert(k, i);
    }
    let mut sum: i64 = 0;
    for i in 0..n {
        let k = (i * 2654435761) & 0x7fff_ffff;
        if let Some(v) = m.get(&k) { sum += *v; }
    }
    let mut i: i64 = 0;
    while i < n {
        let k = (i * 2654435761) & 0x7fff_ffff;
        m.remove(&k);
        i += 2;
    }
    for j in 0..n {
        let k = (j * 2654435761) & 0x7fff_ffff;
        if let Some(v) = m.get(&k) { sum += *v; }
    }
    println!("{}", sum);
}

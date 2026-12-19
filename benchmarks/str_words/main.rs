use std::collections::HashMap;
use std::fmt::Write;

fn main() {
    let words_base = [
        "The", "Quick", "Brown", "Fox", "Jumps", "Over", "Lazy", "Dogs",
        "Fero", "Fast", "Native", "Systems", "Compiler", "Memory", "Async", "Stream",
    ];
    let n_lines: usize = 80_000;
    let mut text = String::with_capacity(n_lines * 88);
    for i in 0..n_lines {
        let _ = writeln!(
            text,
            "{} {} {} Sector_{} Alpha_{} Beta_{} Gamma_{}",
            words_base[i & 15],
            words_base[(i * 3 + 1) & 15],
            words_base[(i * 7 + 2) & 15],
            i % 251,
            i % 97,
            i % 53,
            i % 193,
        );
    }

    let mut counts: HashMap<String, usize> = HashMap::new();
    let mut total: usize = 0;
    for tok in text.split_whitespace() {
        let lower = tok.to_lowercase();
        *counts.entry(lower).or_insert(0) += 1;
        total += 1;
    }

    let c1 = *counts.get("the").unwrap_or(&0);
    let c2 = *counts.get("sector_42").unwrap_or(&0);
    let c3 = *counts.get("gamma_100").unwrap_or(&0);
    println!("{}:{}:{}:{}:{}", counts.len(), total, c1, c2, c3);
}

use regex::Regex;

fn main() {
    let levels = ["INFO", "WARN", "ERROR", "DEBUG", "TRACE"];
    let users = ["alice", "bob_42", "charlie9", "dave_ops", "eve_admin", "frank01"];
    let n_lines: usize = 30_000;
    let mut lines: Vec<String> = Vec::with_capacity(n_lines);
    for i in 0..n_lines {
        if i % 5 == 0 {
            lines.push(format!("--- heartbeat tick {} ok ---", i));
        } else {
            let day = (i % 28) + 1;
            let mon = (i % 12) + 1;
            let lvl = levels[i % 5];
            let usr = users[i % 6];
            let ms = (i * 13 + 7) % 9999;
            lines.push(format!(
                "2026-{:02}-{:02} {} user={} ms={} path=/api/v1/item/{}",
                mon, day, lvl, usr, ms, i
            ));
        }
    }

    let re = Regex::new(r"([0-9]{4}-[0-9]{2}-[0-9]{2}) (INFO|WARN|ERROR) user=([a-z0-9_]+) ms=([0-9]+)").unwrap();
    let mut matched: usize = 0;
    let mut sum_ms: i64 = 0;
    let mut sum_ulen: usize = 0;
    for line in &lines {
        if let Some(caps) = re.captures(line) {
            matched += 1;
            sum_ulen += caps.get(3).unwrap().as_str().len();
            sum_ms += caps.get(4).unwrap().as_str().parse::<i64>().unwrap();
        }
    }
    println!("{}:{}:{}", matched, sum_ulen, sum_ms);
}

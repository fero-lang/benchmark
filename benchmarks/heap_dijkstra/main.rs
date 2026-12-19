use std::cmp::Ordering;
use std::collections::BinaryHeap;

#[derive(Eq, PartialEq)]
struct State {
    dist: i64,
    node: usize,
}

impl Ord for State {
    fn cmp(&self, other: &Self) -> Ordering {
        other.dist.cmp(&self.dist).then_with(|| other.node.cmp(&self.node))
    }
}

impl PartialOrd for State {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

fn main() {
    let n: usize = 50_000;
    let mut adj: Vec<Vec<(usize, i64)>> = (0..n).map(|_| Vec::with_capacity(5)).collect();

    let mut state: u64 = 0x9e37_79b9_7f4a_7c15;
    for u in 0..n {
        let w0 = ((u * 7 + 3) % 97 + 1) as i64;
        adj[u].push(((u + 1) % n, w0));
        for _ in 0..4 {
            state = state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
            let v = ((state >> 16) as usize) % n;
            let w = (((state >> 8) % 997) + 1) as i64;
            adj[u].push((v, w));
        }
    }

    let inf: i64 = 1_000_000_000_000_000;
    let mut dist: Vec<i64> = vec![inf; n];
    dist[0] = 0;
    let mut heap: BinaryHeap<State> = BinaryHeap::new();
    heap.push(State { dist: 0, node: 0 });

    while let Some(State { dist: d, node: u }) = heap.pop() {
        if d > dist[u] {
            continue;
        }
        for &(v, w) in &adj[u] {
            let nd = d + w;
            if nd < dist[v] {
                dist[v] = nd;
                heap.push(State { dist: nd, node: v });
            }
        }
    }

    let mut sum: i64 = 0;
    let mut max_d: i64 = 0;
    for &d in &dist {
        sum += d;
        if d > max_d {
            max_d = d;
        }
    }
    println!("{}:{}:{}", sum, max_d, dist[n - 1]);
}

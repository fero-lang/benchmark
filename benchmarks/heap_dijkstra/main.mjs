class MinHeap {
  constructor() {
    this.dist = [];
    this.node = [];
  }
  push(d, u) {
    let i = this.dist.length;
    this.dist.push(d);
    this.node.push(u);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.dist[p] < d || (this.dist[p] === d && this.node[p] <= u)) break;
      this.dist[i] = this.dist[p];
      this.node[i] = this.node[p];
      i = p;
    }
    this.dist[i] = d;
    this.node[i] = u;
  }
  pop() {
    const d0 = this.dist[0];
    const u0 = this.node[0];
    const d = this.dist.pop();
    const u = this.node.pop();
    const n = this.dist.length;
    if (n > 0) {
      let i = 0;
      while (true) {
        let l = (i << 1) + 1;
        if (l >= n) break;
        let r = l + 1;
        let s = l;
        if (r < n && (this.dist[r] < this.dist[l] || (this.dist[r] === this.dist[l] && this.node[r] < this.node[l]))) {
          s = r;
        }
        if (d < this.dist[s] || (d === this.dist[s] && u <= this.node[s])) break;
        this.dist[i] = this.dist[s];
        this.node[i] = this.node[s];
        i = s;
      }
      this.dist[i] = d;
      this.node[i] = u;
    }
    return [d0, u0];
  }
  get size() {
    return this.dist.length;
  }
}

const N = 50000;
const adjTo = new Int32Array(N * 5);
const adjW = new Int32Array(N * 5);
const MASK64 = (1n << 64n) - 1n;
let state = 0x9e3779b97f4a7c15n;

for (let u = 0; u < N; u++) {
  const base = u * 5;
  adjTo[base] = (u + 1) % N;
  adjW[base] = ((u * 7 + 3) % 97) + 1;
  for (let k = 1; k < 5; k++) {
    state = (state * 6364136223846793005n + 1442695040888963407n) & MASK64;
    adjTo[base + k] = Number((state >> 16n) % BigInt(N));
    adjW[base + k] = Number((state >> 8n) % 997n) + 1;
  }
}

const INF = 1e15;
const dist = new Float64Array(N);
dist.fill(INF);
dist[0] = 0;
const pq = new MinHeap();
pq.push(0, 0);

while (pq.size > 0) {
  const [d, u] = pq.pop();
  if (d > dist[u]) continue;
  const base = u * 5;
  for (let k = 0; k < 5; k++) {
    const v = adjTo[base + k];
    const nd = d + adjW[base + k];
    if (nd < dist[v]) {
      dist[v] = nd;
      pq.push(nd, v);
    }
  }
}

let sum = 0;
let maxD = 0;
for (let i = 0; i < N; i++) {
  sum += dist[i];
  if (dist[i] > maxD) maxD = dist[i];
}
console.log(`${sum}:${maxD}:${dist[N - 1]}`);

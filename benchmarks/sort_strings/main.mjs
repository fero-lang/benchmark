const N = 300000;
const HEX = "0123456789abcdef";
const MASK64 = (1n << 64n) - 1n;
const v = new Array(N);
let state = 0xfeedfacecafebaben;

for (let i = 0; i < N; i++) {
  state = (state * 6364136223846793005n + 1442695040888963407n) & MASK64;
  let x = state;
  let mid = "";
  for (let j = 0; j < 12; j++) {
    mid += HEX[Number(x & 15n)];
    x >>= 4n;
  }
  v[i] = `k_${mid}_${HEX[(i >> 8) & 15]}${HEX[(i >> 4) & 15]}${HEX[i & 15]}`;
}

v.sort();

let h = 14695981039346656037n;
const PRIME = 1099511628211n;
for (let i = 0; i < N; i++) {
  const s = v[i];
  h = ((h ^ BigInt(s.charCodeAt(2))) * PRIME) & MASK64;
  h = ((h ^ BigInt(s.charCodeAt(13))) * PRIME) & MASK64;
}
console.log(`${v[0]}:${v[N >> 1]}:${v[N - 1]}:${h.toString(16).padStart(16, "0")}`);

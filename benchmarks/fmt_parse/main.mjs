const N = 300000;
const MASK64 = (1n << 64n) - 1n;
let state = 0x123456789abcdef0n;
let sumI = 0n;
let sumF = 0n;

for (let i = 0; i < N; i++) {
  state = (state * 6364136223846793005n + 1442695040888963407n) & MASK64;
  const iv = Number(state >> 33n) - 1073741824;
  const cents = Number((state >> 16n) % 200001n) - 100000;
  const fv = cents / 100.0;

  const s = `${iv},${fv.toFixed(2)}`;
  const idx = s.indexOf(",");
  const pi = parseInt(s.slice(0, idx), 10);
  const pf = parseFloat(s.slice(idx + 1));
  sumI += BigInt(pi);
  const scaled = pf >= 0 ? Math.trunc(pf * 100.0 + 0.5) : Math.trunc(pf * 100.0 - 0.5);
  sumF += BigInt(scaled);
}
console.log(`${sumI}:${sumF}`);

const WINDOW = 4096;
const ITERS = 200000;
const slots = new Array(WINDOW).fill(null);

let acc = 0n;
for (let i = 0; i < ITERS; i++) {
  const len = 1024 + ((i * 37) % 6144);
  const buf = new Uint8Array(len);
  for (let k = 0; k < len; k += 64) {
    buf[k] = (i + k) & 255;
  }
  buf[len - 1] = i & 255;

  const idx = i & (WINDOW - 1);
  const old = slots[idx];
  if (old !== null) {
    acc += BigInt(old[0] + old[old.length - 1] + old.length);
  }
  slots[idx] = buf;
}

for (let i = 0; i < WINDOW; i++) {
  const s = slots[i];
  if (s !== null) {
    acc += BigInt(s[0] + s[s.length - 1] + s.length);
  }
}
console.log(acc.toString());

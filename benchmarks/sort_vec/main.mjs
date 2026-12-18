const n = 2000000;
const a = new Int32Array(n);
let s = 123456789 >>> 0;
for (let i = 0; i < n; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    a[i] = s & 0x7fffffff;
}
a.sort();
console.log(a[0] ^ a[n >> 1] ^ a[n - 1]);

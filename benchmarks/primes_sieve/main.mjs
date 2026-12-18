const n = 50000000;
const isPrime = new Uint8Array(n + 1);
isPrime.fill(1);
isPrime[0] = 0;
isPrime[1] = 0;
for (let p = 2; p * p <= n; p++) {
    if (isPrime[p] === 1) {
        for (let m = p * p; m <= n; m += p) {
            isPrime[m] = 0;
        }
    }
}
let count = 0;
for (let i = 2; i <= n; i++) count += isPrime[i];
console.log(count);

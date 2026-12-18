const n = 512;
const a = new Float64Array(n * n);
const b = new Float64Array(n * n);
const c = new Float64Array(n * n);
for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
        a[i * n + j] = ((i * 31 + j * 17) % 100) * 0.01;
        b[i * n + j] = ((i * 13 + j * 29) % 100) * 0.01;
    }
}
for (let i = 0; i < n; i++) {
    const ri = i * n;
    for (let k = 0; k < n; k++) {
        const aik = a[ri + k];
        const rk = k * n;
        for (let j = 0; j < n; j++) c[ri + j] += aik * b[rk + j];
    }
}
console.log(c[256 * n + 256].toFixed(4));

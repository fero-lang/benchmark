const size = 2000;
const maxIter = 100;
const inv = 1.0 / size;
let total = 0;
for (let y = 0; y < size; y++) {
    const ci = y * 3.0 * inv - 1.5;
    for (let x = 0; x < size; x++) {
        const cr = x * 3.0 * inv - 2.0;
        let zr = 0.0, zi = 0.0, iter = 0;
        while (iter < maxIter) {
            const zr2 = zr * zr;
            const zi2 = zi * zi;
            if (zr2 + zi2 > 4.0) break;
            zi = 2.0 * zr * zi + ci;
            zr = zr2 - zi2 + cr;
            iter++;
        }
        total += iter;
    }
}
console.log(total);

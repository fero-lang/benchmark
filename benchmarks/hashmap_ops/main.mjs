const n = 500000;
const m = new Map();
for (let i = 0; i < n; i++) {
    const k = (i * 2654435761) & 0x7fffffff;
    m.set(k, i);
}
let sum = 0;
for (let i = 0; i < n; i++) {
    const k = (i * 2654435761) & 0x7fffffff;
    const v = m.get(k);
    if (v !== undefined) sum += v;
}
for (let i = 0; i < n; i += 2) {
    const k = (i * 2654435761) & 0x7fffffff;
    m.delete(k);
}
for (let i = 0; i < n; i++) {
    const k = (i * 2654435761) & 0x7fffffff;
    const v = m.get(k);
    if (v !== undefined) sum += v;
}
console.log(sum);

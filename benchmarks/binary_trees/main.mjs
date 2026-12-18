class Node {
    constructor(l, r) { this.l = l; this.r = r; }
}
function makeTree(d) {
    if (d === 0) return new Node(null, null);
    return new Node(makeTree(d - 1), makeTree(d - 1));
}
function checkTree(n) {
    if (n.l === null) return 1;
    return 1 + checkTree(n.l) + checkTree(n.r);
}
const minD = 4, maxD = 17;
let sum = checkTree(makeTree(maxD + 1));
const longLived = makeTree(maxD);
for (let d = minD; d <= maxD; d += 2) {
    const iters = 1 << (maxD - d + minD);
    let chk = 0;
    for (let i = 0; i < iters; i++) chk += checkTree(makeTree(d));
    sum += chk;
}
sum += checkTree(longLived);
console.log(sum);

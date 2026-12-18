const PI = 3.141592653589793, SM = 4 * PI * PI, D = 365.24;
const b = [
    { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mass: SM },
    { x: 4.84143144246472090e+00, y: -1.16032004402742839e+00, z: -1.03622044471123109e-01, vx: 1.66007664274403694e-03 * D, vy: 7.69901118419740425e-03 * D, vz: -6.90460016972063023e-05 * D, mass: 9.54791938424326609e-04 * SM },
    { x: 8.34336671824457987e+00, y: 4.12479856412430479e+00, z: -4.03523417114321381e-01, vx: -2.76742510726862411e-03 * D, vy: 4.99852801234917238e-03 * D, vz: 2.30417297573763929e-05 * D, mass: 2.85885980666130812e-04 * SM },
    { x: 1.28943695621391310e+01, y: -1.51111514016986312e+01, z: -2.23307578892655734e-01, vx: 2.96460137564761618e-03 * D, vy: 2.37847173959480950e-03 * D, vz: -2.96589568540237556e-05 * D, mass: 4.36624404335156298e-05 * SM },
    { x: 1.53796971148509165e+01, y: -2.59193146099879641e+01, z: 1.79258772950371181e-01, vx: 2.68067772490389322e-03 * D, vy: 1.62824170038242295e-03 * D, vz: -9.51592254519715870e-05 * D, mass: 5.15138902046611451e-05 * SM },
];
let px = 0, py = 0, pz = 0;
for (let i = 0; i < 5; i++) { px += b[i].vx * b[i].mass; py += b[i].vy * b[i].mass; pz += b[i].vz * b[i].mass; }
b[0].vx = -px / SM; b[0].vy = -py / SM; b[0].vz = -pz / SM;
const dt = 0.01;
for (let step = 0; step < 5000000; step++) {
    for (let i = 0; i < 5; i++) {
        const bi = b[i];
        for (let j = i + 1; j < 5; j++) {
            const bj = b[j];
            const dx = bi.x - bj.x, dy = bi.y - bj.y, dz = bi.z - bj.z;
            const d2 = dx * dx + dy * dy + dz * dz;
            const mag = dt / (d2 * Math.sqrt(d2));
            const mi = bi.mass * mag, mj = bj.mass * mag;
            bi.vx -= dx * mj; bi.vy -= dy * mj; bi.vz -= dz * mj;
            bj.vx += dx * mi; bj.vy += dy * mi; bj.vz += dz * mi;
        }
    }
    for (let i = 0; i < 5; i++) { b[i].x += dt * b[i].vx; b[i].y += dt * b[i].vy; b[i].z += dt * b[i].vz; }
}
let e = 0;
for (let i = 0; i < 5; i++) {
    e += 0.5 * b[i].mass * (b[i].vx * b[i].vx + b[i].vy * b[i].vy + b[i].vz * b[i].vz);
    for (let j = i + 1; j < 5; j++) {
        const dx = b[i].x - b[j].x, dy = b[i].y - b[j].y, dz = b[i].z - b[j].z;
        e -= (b[i].mass * b[j].mass) / Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
}
console.log(e.toFixed(6));

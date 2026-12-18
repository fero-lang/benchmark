import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const chunkSize = 65536;
const chunks = 2048;
const buf = Buffer.allocUnsafe(chunkSize);
for (let i = 0; i < chunkSize; i++) buf[i] = (i * 37 + 17) & 0xff;
const p = path.join(os.tmpdir(), `node-bench-io-${process.pid}.bin`);
const fdW = fs.openSync(p, 'w');
for (let i = 0; i < chunks; i++) fs.writeSync(fdW, buf);
fs.closeSync(fdW);

let hash = 2166136261 >>> 0;
const fdR = fs.openSync(p, 'r');
const rbuf = Buffer.allocUnsafe(chunkSize);
for (;;) {
    const n = fs.readSync(fdR, rbuf, 0, chunkSize, null);
    if (n === 0) break;
    for (let i = 0; i < n; i++) {
        hash = Math.imul(hash ^ rbuf[i], 16777619) >>> 0;
    }
}
fs.closeSync(fdR);
fs.unlinkSync(p);
console.log(hash);

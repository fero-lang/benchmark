import { createHash } from "node:crypto";

const CHUNK = 1024 * 1024;
const BLOCKS = 128;
const buf = Buffer.allocUnsafe(CHUNK);
for (let j = 0; j < CHUNK; j++) {
  buf[j] = (j * 31 + 17) & 255;
}

const h = createHash("sha256");
for (let i = 0; i < BLOCKS; i++) {
  buf[0] = i & 255;
  buf[CHUNK - 1] = (i * 7) & 255;
  h.update(buf);
}
console.log(h.digest("hex"));

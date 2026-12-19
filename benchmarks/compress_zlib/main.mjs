import zlib from "node:zlib";

function buildPayload(nRecords) {
  const prefixes = [
    '{"svc":"auth","ev":"login","id":',
    '{"svc":"auth","ev":"token","id":',
    '{"svc":"bill","ev":"order","id":',
    '{"svc":"bill","ev":"invoi","id":',
    '{"svc":"edge","ev":"route","id":',
    '{"svc":"edge","ev":"cache","id":',
    '{"svc":"data","ev":"query","id":',
    '{"svc":"data","ev":"write","id":',
    '{"svc":"mail","ev":"queue","id":',
    '{"svc":"mail","ev":"bounc","id":',
    '{"svc":"push","ev":"alert","id":',
    '{"svc":"push","ev":"retry","id":',
    '{"svc":"srch","ev":"index","id":',
    '{"svc":"srch","ev":"match","id":',
    '{"svc":"sync","ev":"delta","id":',
    '{"svc":"sync","ev":"merge","id":',
  ].map((s) => Buffer.from(s, "ascii"));
  const suffixes = [
    "ok_200", "ok_201", "ok_204", "er_400",
    "er_404", "er_429", "er_500", "er_503",
  ].map((s) => Buffer.from(s, "ascii"));
  const hex = Buffer.from("0123456789abcdef", "ascii");
  const midTag = Buffer.from(',"v":', "ascii");
  const tTag = Buffer.from(',"t":"', "ascii");
  const endTag = Buffer.from('"}\n', "ascii");

  const raw = Buffer.allocUnsafe(nRecords * 64);
  let state = 0x13579bdf2468ace0n;
  const mask64 = 0xffffffffffffffffn;
  let off = 0;
  for (let i = 0; i < nRecords; i++) {
    state = (state * 6364136223846793005n + 1442695040888963407n) & mask64;
    prefixes[i & 15].copy(raw, off); off += 32;
    const hi = Number((state >> 32n) & 0xffffffffn);
    for (let s = 0; s < 8; s++) {
      raw[off++] = hex[(hi >>> (28 - s * 4)) & 15];
    }
    midTag.copy(raw, off); off += 5;
    const mid = Number((state >> 16n) & 0xffffn);
    for (let s = 0; s < 4; s++) {
      raw[off++] = hex[(mid >>> (12 - s * 4)) & 15];
    }
    tTag.copy(raw, off); off += 6;
    suffixes[Number((state >> 8n) & 7n)].copy(raw, off); off += 6;
    endTag.copy(raw, off); off += 3;
  }
  return raw;
}

function fnv1a(buf) {
  let h = 14695981039346656037n;
  const prime = 1099511628211n;
  const mask64 = 0xffffffffffffffffn;
  for (let i = 0; i < buf.length; i++) {
    h = ((h ^ BigInt(buf[i])) * prime) & mask64;
  }
  return h;
}

const raw = buildPayload(131072);
const comp = zlib.deflateSync(raw);
if (comp.length === 0 || comp.length >= raw.length / 2) {
  throw new Error("unexpected compressed size");
}
const out = zlib.inflateSync(comp);
if (out.length !== raw.length) {
  throw new Error("length mismatch");
}
const h = fnv1a(out);
console.log(`${out.length}:${h.toString(16).padStart(16, "0")}`);

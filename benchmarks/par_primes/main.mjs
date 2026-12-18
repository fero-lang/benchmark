import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

function isPrime(n) {
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 === 0 || n % 3 === 0) return false;
    for (let i = 5; i * i <= n; i += 6) {
        if (n % i === 0 || n % (i + 2) === 0) return false;
    }
    return true;
}

if (isMainThread) {
    const limit = 20000000;
    const threads = 8;
    const chunk = Math.ceil(limit / threads);
    const self = fileURLToPath(import.meta.url);
    const promises = [];
    for (let t = 0; t < threads; t++) {
        const lo = t * chunk;
        const hi = Math.min((t + 1) * chunk, limit);
        promises.push(new Promise((resolve, reject) => {
            const w = new Worker(self, { workerData: { lo, hi } });
            w.on('message', resolve);
            w.on('error', reject);
        }));
    }
    const counts = await Promise.all(promises);
    let total = 0;
    for (const c of counts) total += c;
    console.log(total);
} else {
    const { lo, hi } = workerData;
    let c = 0;
    for (let n = lo; n < hi; n++) if (isPrime(n)) c++;
    parentPort.postMessage(c);
}

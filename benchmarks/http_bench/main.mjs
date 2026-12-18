import net from 'node:net';

const REQ = Buffer.from('GET /ping HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n\r\n');
const RESP = Buffer.from('HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nok');
const workers = 8, perWorker = 500;

const server = net.createServer((sock) => {
    sock.setNoDelay(true);
    let pending = 0;
    sock.on('data', (chunk) => {
        pending += chunk.length;
        while (pending >= REQ.length) {
            pending -= REQ.length;
            sock.write(RESP);
        }
    });
});

server.listen(0, '127.0.0.1', async () => {
    const port = server.address().port;
    const runWorker = () => new Promise((resolve, reject) => {
        const cli = net.createConnection({ host: '127.0.0.1', port }, () => {
            cli.setNoDelay(true);
            let rem = perWorker, ok = 0, got = 0;
            cli.on('data', (chunk) => {
                got += chunk.length;
                while (got >= RESP.length) {
                    got -= RESP.length;
                    ok++;
                    rem--;
                    if (rem > 0) cli.write(REQ);
                    else { cli.end(); resolve(ok); }
                }
            });
            cli.write(REQ);
        });
        cli.on('error', reject);
    });
    const results = await Promise.all(Array.from({ length: workers }, runWorker));
    server.close();
    console.log(results.reduce((a, b) => a + b, 0));
});

import net from 'node:net';

const server = net.createServer((sock) => {
    sock.setNoDelay(true);
    sock.on('data', (chunk) => sock.write(chunk));
});

server.listen(0, '127.0.0.1', () => {
    const port = server.address().port;
    const cli = net.createConnection({ host: '127.0.0.1', port }, () => {
        cli.setNoDelay(true);
        const msg = Buffer.alloc(64, 120);
        let remaining = 20000;
        let total = 0;
        let got = 0;
        cli.on('data', (chunk) => {
            got += chunk.length;
            while (got >= 64) {
                got -= 64;
                total += 64;
                remaining--;
                if (remaining > 0) {
                    cli.write(msg);
                } else {
                    cli.end();
                    server.close();
                    console.log(total);
                }
            }
        });
        cli.write(msg);
    });
});

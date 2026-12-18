import java.io.*;
import java.net.*;
public class Main {
    static final byte[] REQ = "GET /ping HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n\r\n".getBytes();
    static final byte[] RESP = "HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nok".getBytes();
    public static void main(String[] args) throws Exception {
        ServerSocket ln = new ServerSocket(0, 32, InetAddress.getLoopbackAddress());
        int port = ln.getLocalPort();
        final int workers = 8, perWorker = 500;
        Thread acceptT = new Thread(() -> {
            Thread[] hs = new Thread[workers];
            for (int i = 0; i < workers; i++) {
                try {
                    Socket c = ln.accept();
                    hs[i] = new Thread(() -> {
                        try (Socket s = c) {
                            s.setTcpNoDelay(true);
                            InputStream in = s.getInputStream();
                            OutputStream out = s.getOutputStream();
                            byte[] buf = new byte[256];
                            int filled = 0;
                            while (true) {
                                int n = in.read(buf, filled, buf.length - filled);
                                if (n <= 0) break;
                                filled += n;
                                while (filled >= REQ.length) {
                                    out.write(RESP);
                                    System.arraycopy(buf, REQ.length, buf, 0, filled - REQ.length);
                                    filled -= REQ.length;
                                }
                            }
                        } catch (Exception ignored) {}
                    });
                    hs[i].start();
                } catch (Exception ignored) {}
            }
            for (Thread h : hs) if (h != null) try { h.join(); } catch (Exception ignored) {}
        });
        acceptT.start();
        final int[] counts = new int[workers];
        Thread[] clients = new Thread[workers];
        for (int w = 0; w < workers; w++) {
            final int idx = w;
            clients[w] = new Thread(() -> {
                try (Socket cli = new Socket("127.0.0.1", port)) {
                    cli.setTcpNoDelay(true);
                    OutputStream out = cli.getOutputStream();
                    DataInputStream in = new DataInputStream(cli.getInputStream());
                    byte[] rbuf = new byte[RESP.length];
                    int ok = 0;
                    for (int i = 0; i < perWorker; i++) {
                        out.write(REQ);
                        in.readFully(rbuf);
                        if (rbuf[RESP.length - 2] == 'o' && rbuf[RESP.length - 1] == 'k') ok++;
                    }
                    counts[idx] = ok;
                } catch (Exception e) { throw new RuntimeException(e); }
            });
            clients[w].start();
        }
        int total = 0;
        for (int w = 0; w < workers; w++) { clients[w].join(); total += counts[w]; }
        acceptT.join();
        ln.close();
        System.out.println(total);
    }
}

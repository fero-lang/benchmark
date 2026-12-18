import java.io.*;
import java.net.*;
public class Main {
    public static void main(String[] args) throws Exception {
        ServerSocket ln = new ServerSocket(0, 8, InetAddress.getLoopbackAddress());
        int port = ln.getLocalPort();
        Thread server = new Thread(() -> {
            try (Socket s = ln.accept()) {
                s.setTcpNoDelay(true);
                DataInputStream in = new DataInputStream(s.getInputStream());
                OutputStream out = s.getOutputStream();
                byte[] buf = new byte[64];
                while (true) {
                    try { in.readFully(buf); } catch (EOFException e) { break; }
                    out.write(buf);
                }
            } catch (Exception ignored) {}
        });
        server.start();
        long total = 0;
        try (Socket cli = new Socket("127.0.0.1", port)) {
            cli.setTcpNoDelay(true);
            OutputStream out = cli.getOutputStream();
            DataInputStream in = new DataInputStream(cli.getInputStream());
            byte[] msg = new byte[64];
            java.util.Arrays.fill(msg, (byte) 'x');
            byte[] resp = new byte[64];
            for (int i = 0; i < 20_000; i++) {
                out.write(msg);
                in.readFully(resp);
                total += resp.length;
            }
        }
        server.join();
        ln.close();
        System.out.println(total);
    }
}

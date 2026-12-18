import java.io.*;
import java.nio.file.*;
public class Main {
    public static void main(String[] args) throws Exception {
        final int chunkSize = 65536;
        final int chunks = 2048;
        byte[] buf = new byte[chunkSize];
        for (int i = 0; i < chunkSize; i++) buf[i] = (byte) ((i * 37 + 17) & 0xff);
        Path path = Files.createTempFile("java-bench-io-", ".bin");
        try (OutputStream out = new FileOutputStream(path.toFile())) {
            for (int i = 0; i < chunks; i++) out.write(buf);
        }
        int hash = (int) 2166136261L;
        try (InputStream in = new FileInputStream(path.toFile())) {
            byte[] rbuf = new byte[chunkSize];
            int n;
            while ((n = in.read(rbuf)) > 0) {
                for (int i = 0; i < n; i++) {
                    hash = (hash ^ (rbuf[i] & 0xff)) * 16777619;
                }
            }
        }
        Files.deleteIfExists(path);
        System.out.println(Integer.toUnsignedLong(hash));
    }
}

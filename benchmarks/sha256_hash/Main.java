import java.security.MessageDigest;

public class Main {
    public static void main(String[] args) throws Exception {
        final int chunk = 1024 * 1024;
        final int blocks = 128;
        byte[] buf = new byte[chunk];
        for (int j = 0; j < chunk; j++) {
            buf[j] = (byte) ((j * 31 + 17) & 255);
        }

        MessageDigest md = MessageDigest.getInstance("SHA-256");
        for (int i = 0; i < blocks; i++) {
            buf[0] = (byte) (i & 255);
            buf[chunk - 1] = (byte) ((i * 7) & 255);
            md.update(buf);
        }
        byte[] digest = md.digest();
        StringBuilder sb = new StringBuilder(64);
        for (byte b : digest) {
            sb.append(String.format("%02x", b & 0xff));
        }
        System.out.println(sb.toString());
    }
}

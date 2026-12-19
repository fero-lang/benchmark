import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        final int n = 300_000;
        final char[] hex = "0123456789abcdef".toCharArray();
        String[] v = new String[n];
        long state = 0xfeedfacecafebabeL;
        char[] buf = new char[18];
        buf[0] = 'k';
        buf[1] = '_';
        buf[14] = '_';

        for (int i = 0; i < n; i++) {
            state = state * 6364136223846793005L + 1442695040888963407L;
            long x = state;
            for (int j = 0; j < 12; j++) {
                buf[2 + j] = hex[(int) (x & 15L)];
                x >>>= 4;
            }
            buf[15] = hex[(i >>> 8) & 15];
            buf[16] = hex[(i >>> 4) & 15];
            buf[17] = hex[i & 15];
            v[i] = new String(buf);
        }

        Arrays.sort(v);

        long h = 0xcbf29ce484222325L;
        for (int i = 0; i < n; i++) {
            String s = v[i];
            h = (h ^ (s.charAt(2) & 0xffL)) * 1099511628211L;
            h = (h ^ (s.charAt(13) & 0xffL)) * 1099511628211L;
        }
        System.out.printf("%s:%s:%s:%016x%n", v[0], v[n / 2], v[n - 1], h);
    }
}

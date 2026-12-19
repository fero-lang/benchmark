import java.util.Locale;

public class Main {
    public static void main(String[] args) {
        final int n = 300_000;
        long sumI = 0;
        long sumF = 0;
        long state = 0x123456789abcdef0L;

        for (int i = 0; i < n; i++) {
            state = state * 6364136223846793005L + 1442695040888963407L;
            long iv = (state >>> 33) - 1_073_741_824L;
            long cents = (Long.remainderUnsigned(state >>> 16, 200_001L)) - 100_000L;
            double fv = (double) cents / 100.0;

            String s = String.format(Locale.ROOT, "%d,%.2f", iv, fv);
            int comma = s.indexOf(',');
            long pi = Long.parseLong(s, 0, comma, 10);
            double pf = Double.parseDouble(s.substring(comma + 1));
            sumI += pi;
            long scaled = pf >= 0.0 ? (long) (pf * 100.0 + 0.5) : (long) (pf * 100.0 - 0.5);
            sumF += scaled;
        }
        System.out.println(sumI + ":" + sumF);
    }
}

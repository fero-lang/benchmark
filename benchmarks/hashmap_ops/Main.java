import java.util.HashMap;
public class Main {
    public static void main(String[] args) {
        final long n = 500_000;
        HashMap<Long, Long> m = new HashMap<>();
        for (long i = 0; i < n; i++) {
            long k = (i * 2654435761L) & 0x7fffffffL;
            m.put(k, i);
        }
        long sum = 0;
        for (long i = 0; i < n; i++) {
            long k = (i * 2654435761L) & 0x7fffffffL;
            Long v = m.get(k);
            if (v != null) sum += v;
        }
        for (long i = 0; i < n; i += 2) {
            long k = (i * 2654435761L) & 0x7fffffffL;
            m.remove(k);
        }
        for (long i = 0; i < n; i++) {
            long k = (i * 2654435761L) & 0x7fffffffL;
            Long v = m.get(k);
            if (v != null) sum += v;
        }
        System.out.println(sum);
    }
}

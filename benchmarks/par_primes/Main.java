public class Main {
    static boolean isPrime(long n) {
        if (n < 2) return false;
        if (n < 4) return true;
        if (n % 2 == 0 || n % 3 == 0) return false;
        for (long i = 5; i * i <= n; i += 6) {
            if (n % i == 0 || n % (i + 2) == 0) return false;
        }
        return true;
    }
    public static void main(String[] args) throws Exception {
        final long limit = 20_000_000L;
        final int threads = 8;
        final long chunk = (limit + threads - 1) / threads;
        final long[] counts = new long[threads];
        Thread[] workers = new Thread[threads];
        for (int t = 0; t < threads; t++) {
            final int idx = t;
            workers[t] = new Thread(() -> {
                long lo = idx * chunk;
                long hi = Math.min((idx + 1) * chunk, limit);
                long c = 0;
                for (long n = lo; n < hi; n++) if (isPrime(n)) c++;
                counts[idx] = c;
            });
            workers[t].start();
        }
        long total = 0;
        for (int t = 0; t < threads; t++) {
            workers[t].join();
            total += counts[t];
        }
        System.out.println(total);
    }
}

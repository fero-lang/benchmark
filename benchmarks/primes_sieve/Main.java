import java.util.Arrays;
public class Main {
    public static void main(String[] args) {
        final int n = 50_000_000;
        byte[] isPrime = new byte[n + 1];
        Arrays.fill(isPrime, (byte) 1);
        isPrime[0] = 0;
        isPrime[1] = 0;
        for (int p = 2; p * p <= n; p++) {
            if (isPrime[p] == 1) {
                for (int m = p * p; m <= n; m += p) {
                    isPrime[m] = 0;
                }
            }
        }
        int count = 0;
        for (int i = 2; i <= n; i++) count += isPrime[i];
        System.out.println(count);
    }
}

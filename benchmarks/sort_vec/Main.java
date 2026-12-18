import java.util.Arrays;
public class Main {
    public static void main(String[] args) {
        final int n = 2_000_000;
        int[] a = new int[n];
        int s = 123456789;
        for (int i = 0; i < n; i++) {
            s = s * 1664525 + 1013904223;
            a[i] = s & 0x7fffffff;
        }
        Arrays.sort(a);
        System.out.println(a[0] ^ a[n / 2] ^ a[n - 1]);
    }
}

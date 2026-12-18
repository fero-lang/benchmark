import java.util.Locale;
public class Main {
    public static void main(String[] args) {
        final int n = 512;
        double[] a = new double[n * n];
        double[] b = new double[n * n];
        double[] c = new double[n * n];
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++) {
                a[i * n + j] = ((i * 31 + j * 17) % 100) * 0.01;
                b[i * n + j] = ((i * 13 + j * 29) % 100) * 0.01;
            }
        for (int i = 0; i < n; i++) {
            int ri = i * n;
            for (int k = 0; k < n; k++) {
                double aik = a[ri + k];
                int rk = k * n;
                for (int j = 0; j < n; j++) c[ri + j] += aik * b[rk + j];
            }
        }
        System.out.printf(Locale.US, "%.4f%n", c[256 * n + 256]);
    }
}

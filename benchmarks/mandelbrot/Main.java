public class Main {
    public static void main(String[] args) {
        final int size = 2000;
        final int maxIter = 100;
        final double inv = 1.0 / size;
        long total = 0;
        for (int y = 0; y < size; y++) {
            double ci = y * 3.0 * inv - 1.5;
            for (int x = 0; x < size; x++) {
                double cr = x * 3.0 * inv - 2.0;
                double zr = 0.0, zi = 0.0;
                int iter = 0;
                while (iter < maxIter) {
                    double zr2 = zr * zr;
                    double zi2 = zi * zi;
                    if (zr2 + zi2 > 4.0) break;
                    zi = 2.0 * zr * zi + ci;
                    zr = zr2 - zi2 + cr;
                    iter++;
                }
                total += iter;
            }
        }
        System.out.println(total);
    }
}

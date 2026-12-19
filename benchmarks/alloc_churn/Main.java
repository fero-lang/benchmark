public class Main {
    public static void main(String[] args) {
        final int window = 4096;
        final int iters = 200_000;
        byte[][] slots = new byte[window][];

        long acc = 0;
        for (int i = 0; i < iters; i++) {
            int len = 1024 + ((i * 37) % 6144);
            byte[] buf = new byte[len];
            for (int k = 0; k < len; k += 64) {
                buf[k] = (byte) ((i + k) & 255);
            }
            buf[len - 1] = (byte) (i & 255);

            int idx = i & (window - 1);
            byte[] old = slots[idx];
            if (old != null) {
                acc += (old[0] & 0xffL) + (old[old.length - 1] & 0xffL) + old.length;
            }
            slots[idx] = buf;
        }

        for (byte[] s : slots) {
            if (s != null) {
                acc += (s[0] & 0xffL) + (s[s.length - 1] & 0xffL) + s.length;
            }
        }
        System.out.println(acc);
    }
}

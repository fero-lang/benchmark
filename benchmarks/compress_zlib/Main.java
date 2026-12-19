import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.zip.Deflater;
import java.util.zip.Inflater;

public class Main {
    private static byte[] buildPayload(int nRecords) {
        String[] pStr = {
            "{\"svc\":\"auth\",\"ev\":\"login\",\"id\":",
            "{\"svc\":\"auth\",\"ev\":\"token\",\"id\":",
            "{\"svc\":\"bill\",\"ev\":\"order\",\"id\":",
            "{\"svc\":\"bill\",\"ev\":\"invoi\",\"id\":",
            "{\"svc\":\"edge\",\"ev\":\"route\",\"id\":",
            "{\"svc\":\"edge\",\"ev\":\"cache\",\"id\":",
            "{\"svc\":\"data\",\"ev\":\"query\",\"id\":",
            "{\"svc\":\"data\",\"ev\":\"write\",\"id\":",
            "{\"svc\":\"mail\",\"ev\":\"queue\",\"id\":",
            "{\"svc\":\"mail\",\"ev\":\"bounc\",\"id\":",
            "{\"svc\":\"push\",\"ev\":\"alert\",\"id\":",
            "{\"svc\":\"push\",\"ev\":\"retry\",\"id\":",
            "{\"svc\":\"srch\",\"ev\":\"index\",\"id\":",
            "{\"svc\":\"srch\",\"ev\":\"match\",\"id\":",
            "{\"svc\":\"sync\",\"ev\":\"delta\",\"id\":",
            "{\"svc\":\"sync\",\"ev\":\"merge\",\"id\":",
        };
        byte[][] prefixes = new byte[16][];
        for (int i = 0; i < 16; i++) prefixes[i] = pStr[i].getBytes(StandardCharsets.US_ASCII);

        String[] sStr = {
            "ok_200", "ok_201", "ok_204", "er_400",
            "er_404", "er_429", "er_500", "er_503",
        };
        byte[][] suffixes = new byte[8][];
        for (int i = 0; i < 8; i++) suffixes[i] = sStr[i].getBytes(StandardCharsets.US_ASCII);

        byte[] hex = "0123456789abcdef".getBytes(StandardCharsets.US_ASCII);
        byte[] midTag = ",\"v\":".getBytes(StandardCharsets.US_ASCII);
        byte[] tTag = ",\"t\":\"".getBytes(StandardCharsets.US_ASCII);
        byte[] endTag = "\"}\n".getBytes(StandardCharsets.US_ASCII);

        byte[] raw = new byte[nRecords * 64];
        long state = 0x13579bdf2468ace0L;
        int off = 0;
        for (int i = 0; i < nRecords; i++) {
            state = state * 6364136223846793005L + 1442695040888963407L;
            System.arraycopy(prefixes[i & 15], 0, raw, off, 32); off += 32;
            int hi = (int) (state >>> 32);
            for (int s = 0; s < 8; s++) {
                raw[off++] = hex[(hi >>> (28 - s * 4)) & 15];
            }
            System.arraycopy(midTag, 0, raw, off, 5); off += 5;
            int mid = (int) ((state >>> 16) & 0xffffL);
            for (int s = 0; s < 4; s++) {
                raw[off++] = hex[(mid >>> (12 - s * 4)) & 15];
            }
            System.arraycopy(tTag, 0, raw, off, 6); off += 6;
            System.arraycopy(suffixes[(int) ((state >>> 8) & 7L)], 0, raw, off, 6); off += 6;
            System.arraycopy(endTag, 0, raw, off, 3); off += 3;
        }
        return raw;
    }

    private static long fnv1a(byte[] data, int len) {
        long h = 0xcbf29ce484222325L;
        for (int i = 0; i < len; i++) {
            h = (h ^ (data[i] & 0xffL)) * 1099511628211L;
        }
        return h;
    }

    public static void main(String[] args) throws Exception {
        byte[] raw = buildPayload(131072);

        Deflater def = new Deflater(Deflater.DEFAULT_COMPRESSION);
        def.setInput(raw);
        def.finish();
        ByteArrayOutputStream compBuf = new ByteArrayOutputStream(raw.length / 2);
        byte[] chunk = new byte[65536];
        while (!def.finished()) {
            int n = def.deflate(chunk);
            compBuf.write(chunk, 0, n);
        }
        def.end();
        byte[] comp = compBuf.toByteArray();
        if (comp.length == 0 || comp.length >= raw.length / 2) {
            throw new RuntimeException("unexpected compressed size");
        }

        Inflater inf = new Inflater();
        inf.setInput(comp);
        byte[] out = new byte[raw.length];
        int total = 0;
        while (!inf.finished()) {
            int n = inf.inflate(out, total, out.length - total);
            if (n == 0 && inf.needsInput()) break;
            total += n;
        }
        inf.end();
        if (total != raw.length) {
            throw new RuntimeException("length mismatch: " + total);
        }

        long h = fnv1a(out, total);
        System.out.printf("%d:%016x%n", total, h);
    }
}

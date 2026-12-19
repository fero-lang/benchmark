import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Main {
    public static void main(String[] args) {
        String[] levels = {"INFO", "WARN", "ERROR", "DEBUG", "TRACE"};
        String[] users = {"alice", "bob_42", "charlie9", "dave_ops", "eve_admin", "frank01"};
        final int nLines = 30_000;
        String[] lines = new String[nLines];
        for (int i = 0; i < nLines; i++) {
            if (i % 5 == 0) {
                lines[i] = "--- heartbeat tick " + i + " ok ---";
            } else {
                int day = (i % 28) + 1;
                int mon = (i % 12) + 1;
                int ms = (i * 13 + 7) % 9999;
                lines[i] = String.format("2026-%02d-%02d %s user=%s ms=%d path=/api/v1/item/%d",
                    mon, day, levels[i % 5], users[i % 6], ms, i);
            }
        }

        Pattern re = Pattern.compile("([0-9]{4}-[0-9]{2}-[0-9]{2}) (INFO|WARN|ERROR) user=([a-z0-9_]+) ms=([0-9]+)");
        int matched = 0;
        long sumMs = 0;
        int sumUlen = 0;
        for (String line : lines) {
            Matcher m = re.matcher(line);
            if (m.find()) {
                matched++;
                sumUlen += m.group(3).length();
                sumMs += Long.parseLong(m.group(4));
            }
        }
        System.out.println(matched + ":" + sumUlen + ":" + sumMs);
    }
}

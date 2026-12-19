import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        String[] wordsBase = {
            "The", "Quick", "Brown", "Fox", "Jumps", "Over", "Lazy", "Dogs",
            "Fero", "Fast", "Native", "Systems", "Compiler", "Memory", "Async", "Stream"
        };
        int nLines = 80_000;
        StringBuilder sb = new StringBuilder(nLines * 88);
        for (int i = 0; i < nLines; i++) {
            sb.append(wordsBase[i & 15]).append(' ')
              .append(wordsBase[(i * 3 + 1) & 15]).append(' ')
              .append(wordsBase[(i * 7 + 2) & 15]).append(" Sector_").append(i % 251)
              .append(" Alpha_").append(i % 97)
              .append(" Beta_").append(i % 53)
              .append(" Gamma_").append(i % 193).append('\n');
        }
        String text = sb.toString();

        HashMap<String, Integer> counts = new HashMap<>();
        int total = 0;
        int n = text.length();
        int i = 0;
        while (i < n) {
            while (i < n && Character.isWhitespace(text.charAt(i))) i++;
            if (i >= n) break;
            int start = i;
            while (i < n && !Character.isWhitespace(text.charAt(i))) i++;
            String lower = text.substring(start, i).toLowerCase();
            counts.merge(lower, 1, Integer::sum);
            total++;
        }

        System.out.printf("%d:%d:%d:%d:%d%n",
            counts.size(), total,
            counts.getOrDefault("the", 0),
            counts.getOrDefault("sector_42", 0),
            counts.getOrDefault("gamma_100", 0));
    }
}

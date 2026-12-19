import java.util.Arrays;
import java.util.PriorityQueue;

public class Main {
    static final class State implements Comparable<State> {
        final long dist;
        final int node;
        State(long dist, int node) {
            this.dist = dist;
            this.node = node;
        }
        @Override
        public int compareTo(State o) {
            int c = Long.compare(this.dist, o.dist);
            return c != 0 ? c : Integer.compare(this.node, o.node);
        }
    }

    public static void main(String[] args) {
        final int n = 50_000;
        int[] adjTo = new int[n * 5];
        int[] adjW = new int[n * 5];
        long state = 0x9e3779b97f4a7c15L;

        for (int u = 0; u < n; u++) {
            int base = u * 5;
            adjTo[base] = (u + 1) % n;
            adjW[base] = ((u * 7 + 3) % 97) + 1;
            for (int k = 1; k < 5; k++) {
                state = state * 6364136223846793005L + 1442695040888963407L;
                adjTo[base + k] = (int) Long.remainderUnsigned(state >>> 16, n);
                adjW[base + k] = (int) Long.remainderUnsigned(state >>> 8, 997L) + 1;
            }
        }

        final long INF = 1_000_000_000_000_000L;
        long[] dist = new long[n];
        Arrays.fill(dist, INF);
        dist[0] = 0;
        PriorityQueue<State> pq = new PriorityQueue<>();
        pq.add(new State(0, 0));

        while (!pq.isEmpty()) {
            State cur = pq.poll();
            if (cur.dist > dist[cur.node]) continue;
            int base = cur.node * 5;
            for (int k = 0; k < 5; k++) {
                int v = adjTo[base + k];
                long nd = cur.dist + adjW[base + k];
                if (nd < dist[v]) {
                    dist[v] = nd;
                    pq.add(new State(nd, v));
                }
            }
        }

        long sum = 0;
        long maxD = 0;
        for (long d : dist) {
            sum += d;
            if (d > maxD) maxD = d;
        }
        System.out.println(sum + ":" + maxD + ":" + dist[n - 1]);
    }
}

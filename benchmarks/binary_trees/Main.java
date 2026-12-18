public class Main {
    static class Node {
        Node l, r;
        Node(Node l, Node r) { this.l = l; this.r = r; }
    }
    static Node makeTree(int d) {
        if (d == 0) return new Node(null, null);
        return new Node(makeTree(d - 1), makeTree(d - 1));
    }
    static long checkTree(Node n) {
        if (n.l == null) return 1;
        return 1 + checkTree(n.l) + checkTree(n.r);
    }
    public static void main(String[] args) {
        final int minD = 4, maxD = 17;
        long sum = checkTree(makeTree(maxD + 1));
        Node longLived = makeTree(maxD);
        for (int d = minD; d <= maxD; d += 2) {
            int iters = 1 << (maxD - d + minD);
            long chk = 0;
            for (int i = 0; i < iters; i++) chk += checkTree(makeTree(d));
            sum += chk;
        }
        sum += checkTree(longLived);
        System.out.println(sum);
    }
}

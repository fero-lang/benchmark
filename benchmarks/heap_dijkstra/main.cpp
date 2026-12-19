#include <cstdint>
#include <iostream>
#include <queue>
#include <vector>

struct State {
    int64_t dist;
    int node;
    bool operator>(const State& o) const {
        return dist != o.dist ? dist > o.dist : node > o.node;
    }
};

int main() {
    const int n = 50000;
    std::vector<std::vector<std::pair<int, int64_t>>> adj(n);
    for (int i = 0; i < n; ++i) adj[i].reserve(5);

    uint64_t state = 0x9e3779b97f4a7c15ULL;
    for (int u = 0; u < n; ++u) {
        int64_t w0 = ((u * 7 + 3) % 97) + 1;
        adj[u].push_back({(u + 1) % n, w0});
        for (int k = 0; k < 4; ++k) {
            state = state * 6364136223846793005ULL + 1442695040888963407ULL;
            int v = static_cast<int>((state >> 16) % static_cast<uint64_t>(n));
            int64_t w = static_cast<int64_t>((state >> 8) % 997ULL + 1ULL);
            adj[u].push_back({v, w});
        }
    }

    const int64_t INF = 1000000000000000LL;
    std::vector<int64_t> dist(n, INF);
    dist[0] = 0;
    std::priority_queue<State, std::vector<State>, std::greater<State>> pq;
    pq.push({0, 0});

    while (!pq.empty()) {
        State cur = pq.top();
        pq.pop();
        if (cur.dist > dist[cur.node]) continue;
        for (const auto& [v, w] : adj[cur.node]) {
            int64_t nd = cur.dist + w;
            if (nd < dist[v]) {
                dist[v] = nd;
                pq.push({nd, v});
            }
        }
    }

    int64_t sum = 0, max_d = 0;
    for (int64_t d : dist) {
        sum += d;
        if (d > max_d) max_d = d;
    }
    std::cout << sum << ":" << max_d << ":" << dist[n - 1] << "\n";
    return 0;
}

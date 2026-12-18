#include <cstdint>
#include <iostream>
#include <memory>
struct Node { std::unique_ptr<Node> l, r; };
std::unique_ptr<Node> make_tree(int d) {
    auto n = std::make_unique<Node>();
    if (d > 0) { n->l = make_tree(d - 1); n->r = make_tree(d - 1); }
    return n;
}
int64_t check_tree(const Node* n) {
    if (!n->l) return 1;
    return 1 + check_tree(n->l.get()) + check_tree(n->r.get());
}
int main() {
    const int minD = 4, maxD = 17;
    int64_t sum = check_tree(make_tree(maxD + 1).get());
    auto long_lived = make_tree(maxD);
    for (int d = minD; d <= maxD; d += 2) {
        int iters = 1 << (maxD - d + minD);
        int64_t chk = 0;
        for (int i = 0; i < iters; ++i) chk += check_tree(make_tree(d).get());
        sum += chk;
    }
    sum += check_tree(long_lived.get());
    std::cout << sum << "\n";
}

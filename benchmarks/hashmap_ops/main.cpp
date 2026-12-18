#include <cstdint>
#include <iostream>
#include <unordered_map>
int main() {
    const int64_t n = 500000;
    std::unordered_map<int64_t, int64_t> m;
    for (int64_t i = 0; i < n; ++i) {
        int64_t k = (i * 2654435761LL) & 0x7fffffffLL;
        m[k] = i;
    }
    int64_t sum = 0;
    for (int64_t i = 0; i < n; ++i) {
        int64_t k = (i * 2654435761LL) & 0x7fffffffLL;
        auto it = m.find(k);
        if (it != m.end()) sum += it->second;
    }
    for (int64_t i = 0; i < n; i += 2) {
        int64_t k = (i * 2654435761LL) & 0x7fffffffLL;
        m.erase(k);
    }
    for (int64_t i = 0; i < n; ++i) {
        int64_t k = (i * 2654435761LL) & 0x7fffffffLL;
        auto it = m.find(k);
        if (it != m.end()) sum += it->second;
    }
    std::cout << sum << "\n";
}

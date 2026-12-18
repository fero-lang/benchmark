#include <algorithm>
#include <cstdint>
#include <iostream>
#include <vector>
int main() {
    const size_t n = 2000000;
    std::vector<int32_t> a(n);
    uint32_t s = 123456789;
    for (size_t i = 0; i < n; ++i) {
        s = s * 1664525u + 1013904223u;
        a[i] = int32_t(s & 0x7fffffffu);
    }
    std::sort(a.begin(), a.end());
    std::cout << (a[0] ^ a[n / 2] ^ a[n - 1]) << "\n";
}

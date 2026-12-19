#include <algorithm>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <string>
#include <vector>

int main() {
    const size_t n = 300000;
    const char* hex = "0123456789abcdef";
    std::vector<std::string> v;
    v.reserve(n);
    uint64_t state = 0xfeedfacecafebabeULL;

    for (size_t i = 0; i < n; ++i) {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        std::string s;
        s.reserve(20);
        s.append("k_");
        uint64_t x = state;
        for (int j = 0; j < 12; ++j) {
            s.push_back(hex[x & 15]);
            x >>= 4;
        }
        s.push_back('_');
        s.push_back(hex[(i >> 8) & 15]);
        s.push_back(hex[(i >> 4) & 15]);
        s.push_back(hex[i & 15]);
        v.push_back(std::move(s));
    }

    std::sort(v.begin(), v.end());

    uint64_t h = 14695981039346656037ULL;
    for (const auto& s : v) {
        h = (h ^ static_cast<uint8_t>(s[2])) * 1099511628211ULL;
        h = (h ^ static_cast<uint8_t>(s[13])) * 1099511628211ULL;
    }
    std::cout << v[0] << ":" << v[n / 2] << ":" << v[n - 1] << ":"
              << std::hex << std::setw(16) << std::setfill('0') << h << "\n";
    return 0;
}

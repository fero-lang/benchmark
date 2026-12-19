#include <charconv>
#include <cstdint>
#include <iostream>
#include <string>

int main() {
    const int64_t n = 300000;
    int64_t sum_i = 0;
    int64_t sum_f = 0;
    uint64_t state = 0x123456789abcdef0ULL;
    char buf[64];

    for (int64_t i = 0; i < n; ++i) {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        int64_t iv = static_cast<int64_t>(state >> 33) - 1073741824LL;
        int64_t cents = (static_cast<int64_t>(state >> 16) % 200001LL) - 100000LL;
        double fv = static_cast<double>(cents) / 100.0;

        auto r1 = std::to_chars(buf, buf + sizeof(buf), iv);
        *r1.ptr++ = ',';
        auto r2 = std::to_chars(r1.ptr, buf + sizeof(buf), fv, std::chars_format::fixed, 2);

        int64_t pi = 0;
        double pf = 0.0;
        std::from_chars(buf, r1.ptr - 1, pi);
        std::from_chars(r1.ptr, r2.ptr, pf);
        sum_i += pi;
        int64_t scaled = pf >= 0.0 ? static_cast<int64_t>(pf * 100.0 + 0.5)
                                   : static_cast<int64_t>(pf * 100.0 - 0.5);
        sum_f += scaled;
    }
    std::cout << sum_i << ":" << sum_f << "\n";
    return 0;
}

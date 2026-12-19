#include <cstdint>
#include <iostream>
#include <vector>

int main() {
    const size_t window = 4096;
    const size_t iters = 200000;
    std::vector<std::vector<uint8_t>> slots(window);

    uint64_t acc = 0;
    for (size_t i = 0; i < iters; ++i) {
        size_t len = 1024 + ((i * 37) % 6144);
        std::vector<uint8_t> buf(len, 0);
        for (size_t k = 0; k < len; k += 64) {
            buf[k] = static_cast<uint8_t>((i + k) & 255);
        }
        buf[len - 1] = static_cast<uint8_t>(i & 255);

        size_t idx = i & (window - 1);
        if (!slots[idx].empty()) {
            const auto& old = slots[idx];
            acc += static_cast<uint64_t>(old[0]) + static_cast<uint64_t>(old.back()) + static_cast<uint64_t>(old.size());
        }
        slots[idx] = std::move(buf);
    }

    for (const auto& s : slots) {
        if (!s.empty()) {
            acc += static_cast<uint64_t>(s[0]) + static_cast<uint64_t>(s.back()) + static_cast<uint64_t>(s.size());
        }
    }
    std::cout << acc << "\n";
    return 0;
}

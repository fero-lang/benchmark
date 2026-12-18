#include <algorithm>
#include <cstdint>
#include <iostream>
#include <thread>
#include <vector>
static bool is_prime(uint64_t n) {
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 == 0 || n % 3 == 0) return false;
    for (uint64_t i = 5; i * i <= n; i += 6) {
        if (n % i == 0 || n % (i + 2) == 0) return false;
    }
    return true;
}
int main() {
    const uint64_t limit = 20000000;
    const uint64_t threads = 8;
    const uint64_t chunk = (limit + threads - 1) / threads;
    std::vector<uint64_t> counts(threads, 0);
    std::vector<std::thread> workers;
    for (uint64_t t = 0; t < threads; ++t) {
        workers.emplace_back([&, t]() {
            uint64_t lo = t * chunk;
            uint64_t hi = std::min((t + 1) * chunk, limit);
            uint64_t c = 0;
            for (uint64_t n = lo; n < hi; ++n) if (is_prime(n)) ++c;
            counts[t] = c;
        });
    }
    for (auto& w : workers) w.join();
    uint64_t total = 0;
    for (auto c : counts) total += c;
    std::cout << total << "\n";
}

#include <cstdint>
#include <iostream>
#include <vector>
int main() {
    const size_t n = 50000000;
    std::vector<uint8_t> is_prime(n + 1, 1);
    is_prime[0] = 0;
    is_prime[1] = 0;
    for (size_t p = 2; p * p <= n; ++p) {
        if (is_prime[p]) {
            for (size_t m = p * p; m <= n; m += p) {
                is_prime[m] = 0;
            }
        }
    }
    size_t count = 0;
    for (size_t i = 2; i <= n; ++i) count += is_prime[i];
    std::cout << count << "\n";
}

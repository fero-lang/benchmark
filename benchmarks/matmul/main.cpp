#include <cstdio>
#include <vector>
int main() {
    const size_t n = 512;
    std::vector<double> a(n * n), b(n * n), c(n * n, 0.0);
    for (size_t i = 0; i < n; ++i)
        for (size_t j = 0; j < n; ++j) {
            a[i * n + j] = double((i * 31 + j * 17) % 100) * 0.01;
            b[i * n + j] = double((i * 13 + j * 29) % 100) * 0.01;
        }
    for (size_t i = 0; i < n; ++i) {
        size_t ri = i * n;
        for (size_t k = 0; k < n; ++k) {
            double aik = a[ri + k];
            size_t rk = k * n;
            for (size_t j = 0; j < n; ++j) c[ri + j] += aik * b[rk + j];
        }
    }
    std::printf("%.4f\n", c[256 * n + 256]);
}

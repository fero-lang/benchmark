#include <cstdint>
#include <iostream>
int main() {
    const int size = 2000;
    const int64_t max_iter = 100;
    const double inv = 1.0 / double(size);
    int64_t total = 0;
    for (int y = 0; y < size; ++y) {
        double ci = double(y) * 3.0 * inv - 1.5;
        for (int x = 0; x < size; ++x) {
            double cr = double(x) * 3.0 * inv - 2.0;
            double zr = 0.0, zi = 0.0;
            int64_t iter = 0;
            while (iter < max_iter) {
                double zr2 = zr * zr;
                double zi2 = zi * zi;
                if (zr2 + zi2 > 4.0) break;
                zi = 2.0 * zr * zi + ci;
                zr = zr2 - zi2 + cr;
                ++iter;
            }
            total += iter;
        }
    }
    std::cout << total << "\n";
}

#include <cstdint>
#include <cstdio>
#include <filesystem>
#include <iostream>
#include <string>
#include <vector>

int main() {
    const size_t chunk_size = 65536;
    const size_t chunks = 2048;
    std::vector<uint8_t> buf(chunk_size);
    for (size_t i = 0; i < chunk_size; ++i) buf[i] = uint8_t((i * 37 + 17) & 0xff);
    auto path = std::filesystem::temp_directory_path() / "cpp-bench-io.bin";
    std::string path_str = path.string();
    {
        FILE* out = std::fopen(path_str.c_str(), "wb");
        if (!out) return 1;
        std::setvbuf(out, nullptr, _IONBF, 0);
        for (size_t i = 0; i < chunks; ++i) {
            if (std::fwrite(buf.data(), 1, chunk_size, out) != chunk_size) {
                std::fclose(out);
                return 1;
            }
        }
        std::fclose(out);
    }
    uint32_t hash = 2166136261u;
    {
        FILE* in = std::fopen(path_str.c_str(), "rb");
        if (!in) return 1;
        std::setvbuf(in, nullptr, _IONBF, 0);
        std::vector<uint8_t> rbuf(chunk_size);
        for (;;) {
            size_t n = std::fread(rbuf.data(), 1, chunk_size, in);
            if (n == 0) break;
            for (size_t i = 0; i < n; ++i) hash = (hash ^ uint32_t(rbuf[i])) * 16777619u;
        }
        std::fclose(in);
    }
    std::filesystem::remove(path);
    std::cout << hash << "\n";
}

#include <cstdint>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <vector>
int main() {
    const size_t chunk_size = 65536;
    const size_t chunks = 2048;
    std::vector<uint8_t> buf(chunk_size);
    for (size_t i = 0; i < chunk_size; ++i) buf[i] = uint8_t((i * 37 + 17) & 0xff);
    auto path = std::filesystem::temp_directory_path() / "cpp-bench-io.bin";
    {
        std::ofstream out(path, std::ios::binary | std::ios::trunc);
        for (size_t i = 0; i < chunks; ++i) out.write(reinterpret_cast<const char*>(buf.data()), chunk_size);
    }
    uint32_t hash = 2166136261u;
    {
        std::ifstream in(path, std::ios::binary);
        std::vector<uint8_t> rbuf(chunk_size);
        while (in) {
            in.read(reinterpret_cast<char*>(rbuf.data()), chunk_size);
            auto n = size_t(in.gcount());
            for (size_t i = 0; i < n; ++i) hash = (hash ^ uint32_t(rbuf[i])) * 16777619u;
        }
    }
    std::filesystem::remove(path);
    std::cout << hash << "\n";
}

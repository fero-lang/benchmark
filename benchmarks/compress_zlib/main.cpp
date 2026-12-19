#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>

#include "third_party/miniz.h"

static std::vector<uint8_t> build_payload(size_t n_records) {
    static const char* prefixes[16] = {
        "{\"svc\":\"auth\",\"ev\":\"login\",\"id\":",
        "{\"svc\":\"auth\",\"ev\":\"token\",\"id\":",
        "{\"svc\":\"bill\",\"ev\":\"order\",\"id\":",
        "{\"svc\":\"bill\",\"ev\":\"invoi\",\"id\":",
        "{\"svc\":\"edge\",\"ev\":\"route\",\"id\":",
        "{\"svc\":\"edge\",\"ev\":\"cache\",\"id\":",
        "{\"svc\":\"data\",\"ev\":\"query\",\"id\":",
        "{\"svc\":\"data\",\"ev\":\"write\",\"id\":",
        "{\"svc\":\"mail\",\"ev\":\"queue\",\"id\":",
        "{\"svc\":\"mail\",\"ev\":\"bounc\",\"id\":",
        "{\"svc\":\"push\",\"ev\":\"alert\",\"id\":",
        "{\"svc\":\"push\",\"ev\":\"retry\",\"id\":",
        "{\"svc\":\"srch\",\"ev\":\"index\",\"id\":",
        "{\"svc\":\"srch\",\"ev\":\"match\",\"id\":",
        "{\"svc\":\"sync\",\"ev\":\"delta\",\"id\":",
        "{\"svc\":\"sync\",\"ev\":\"merge\",\"id\":",
    };
    static const char* suffixes[8] = {
        "ok_200", "ok_201", "ok_204", "er_400",
        "er_404", "er_429", "er_500", "er_503",
    };
    static const char hex[17] = "0123456789abcdef";

    std::vector<uint8_t> raw;
    raw.reserve(n_records * 64);
    uint64_t state = 0x13579bdf2468ace0ULL;
    for (size_t i = 0; i < n_records; ++i) {
        state = state * 6364136223846793005ULL + 1442695040888963407ULL;
        const char* p = prefixes[i & 15];
        raw.insert(raw.end(), p, p + 32);
        uint32_t hi = static_cast<uint32_t>(state >> 32);
        for (int s = 0; s < 8; ++s) {
            raw.push_back(static_cast<uint8_t>(hex[(hi >> (28 - s * 4)) & 15]));
        }
        const char* mid_tag = ",\"v\":";
        raw.insert(raw.end(), mid_tag, mid_tag + 5);
        uint32_t mid = static_cast<uint32_t>((state >> 16) & 0xffff);
        for (int s = 0; s < 4; ++s) {
            raw.push_back(static_cast<uint8_t>(hex[(mid >> (12 - s * 4)) & 15]));
        }
        const char* t_tag = ",\"t\":\"";
        raw.insert(raw.end(), t_tag, t_tag + 6);
        const char* sf = suffixes[(state >> 8) & 7];
        raw.insert(raw.end(), sf, sf + 6);
        const char* end_tag = "\"}\n";
        raw.insert(raw.end(), end_tag, end_tag + 3);
    }
    return raw;
}

static uint64_t fnv1a(const uint8_t* data, size_t n) {
    uint64_t h = 14695981039346656037ULL;
    for (size_t i = 0; i < n; ++i) {
        h = (h ^ static_cast<uint64_t>(data[i])) * 1099511628211ULL;
    }
    return h;
}

int main() {
    const size_t n_records = 131072;
    auto raw = build_payload(n_records);

    mz_ulong comp_len = mz_compressBound(static_cast<mz_ulong>(raw.size()));
    std::vector<uint8_t> comp(comp_len);
    if (mz_compress2(comp.data(), &comp_len, raw.data(), static_cast<mz_ulong>(raw.size()), MZ_DEFAULT_LEVEL) != MZ_OK) {
        std::fprintf(stderr, "mz_compress2 failed\n");
        return 1;
    }
    if (comp_len == 0 || comp_len >= raw.size() / 2) {
        std::fprintf(stderr, "unexpected compressed size\n");
        return 1;
    }

    mz_ulong out_len = static_cast<mz_ulong>(raw.size());
    std::vector<uint8_t> out(out_len);
    if (mz_uncompress(out.data(), &out_len, comp.data(), comp_len) != MZ_OK || out_len != raw.size()) {
        std::fprintf(stderr, "mz_uncompress failed\n");
        return 1;
    }

    uint64_t h = fnv1a(out.data(), out_len);
    std::printf("%zu:%016llx\n", static_cast<size_t>(out_len), static_cast<unsigned long long>(h));
    return 0;
}

#include <cstdint>
#include <cstdio>
#include <iostream>
#include <regex>
#include <string>
#include <vector>

int main() {
    const char* levels[5] = {"INFO", "WARN", "ERROR", "DEBUG", "TRACE"};
    const char* users[6] = {"alice", "bob_42", "charlie9", "dave_ops", "eve_admin", "frank01"};
    const size_t n_lines = 30000;
    std::vector<std::string> lines;
    lines.reserve(n_lines);
    char buf[128];
    for (size_t i = 0; i < n_lines; ++i) {
        if (i % 5 == 0) {
            std::snprintf(buf, sizeof(buf), "--- heartbeat tick %zu ok ---", i);
        } else {
            size_t day = (i % 28) + 1;
            size_t mon = (i % 12) + 1;
            size_t ms = (i * 13 + 7) % 9999;
            std::snprintf(buf, sizeof(buf),
                "2026-%02zu-%02zu %s user=%s ms=%zu path=/api/v1/item/%zu",
                mon, day, levels[i % 5], users[i % 6], ms, i);
        }
        lines.emplace_back(buf);
    }

    std::regex re(R"(([0-9]{4}-[0-9]{2}-[0-9]{2}) (INFO|WARN|ERROR) user=([a-z0-9_]+) ms=([0-9]+))");
    std::smatch m;
    size_t matched = 0;
    int64_t sum_ms = 0;
    size_t sum_ulen = 0;
    for (const auto& line : lines) {
        if (std::regex_search(line, m, re)) {
            matched++;
            sum_ulen += static_cast<size_t>(m[3].length());
            sum_ms += std::stoll(m[4].str());
        }
    }
    std::cout << matched << ":" << sum_ulen << ":" << sum_ms << "\n";
    return 0;
}

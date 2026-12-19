#include <iostream>
#include <string>
#include <unordered_map>

int main() {
    const char* words_base[16] = {
        "The", "Quick", "Brown", "Fox", "Jumps", "Over", "Lazy", "Dogs",
        "Fero", "Fast", "Native", "Systems", "Compiler", "Memory", "Async", "Stream"
    };
    const size_t n_lines = 80000;
    std::string text;
    text.reserve(n_lines * 88);
    for (size_t i = 0; i < n_lines; ++i) {
        text.append(words_base[i & 15]);
        text.push_back(' ');
        text.append(words_base[(i * 3 + 1) & 15]);
        text.push_back(' ');
        text.append(words_base[(i * 7 + 2) & 15]);
        text.append(" Sector_");
        text.append(std::to_string(i % 251));
        text.append(" Alpha_");
        text.append(std::to_string(i % 97));
        text.append(" Beta_");
        text.append(std::to_string(i % 53));
        text.append(" Gamma_");
        text.append(std::to_string(i % 193));
        text.push_back('\n');
    }

    std::unordered_map<std::string, size_t> counts;
    size_t total = 0;
    size_t n = text.size();
    size_t i = 0;
    std::string lower;
    while (i < n) {
        while (i < n && (text[i] == ' ' || text[i] == '\n' || text[i] == '\r' || text[i] == '\t')) ++i;
        if (i >= n) break;
        size_t start = i;
        while (i < n && text[i] != ' ' && text[i] != '\n' && text[i] != '\r' && text[i] != '\t') ++i;
        lower.assign(text, start, i - start);
        for (char& ch : lower) {
            if (ch >= 'A' && ch <= 'Z') ch = static_cast<char>(ch + 32);
        }
        counts[lower]++;
        total++;
    }

    auto get = [&](const std::string& k) -> size_t {
        auto it = counts.find(k);
        return it == counts.end() ? 0 : it->second;
    };
    std::cout << counts.size() << ":" << total << ":"
              << get("the") << ":" << get("sector_42") << ":" << get("gamma_100") << "\n";
    return 0;
}

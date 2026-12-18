#include <cstring>
#include <iostream>
#include <thread>
#include <vector>
#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment(lib, "ws2_32.lib")
using sock_t = SOCKET;
static void close_sock(sock_t s) { closesocket(s); }
#else
#include <arpa/inet.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <sys/socket.h>
#include <unistd.h>
using sock_t = int;
static void close_sock(sock_t s) { close(s); }
#endif

static const char REQ[] = "GET /ping HTTP/1.1\r\nHost: localhost\r\nConnection: keep-alive\r\n\r\n";
static const char RESP[] = "HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: keep-alive\r\n\r\nok";
static const int REQ_LEN = sizeof(REQ) - 1;
static const int RESP_LEN = sizeof(RESP) - 1;

static bool send_all(sock_t s, const char* p, int len) {
    int off = 0;
    while (off < len) { int n = send(s, p + off, len - off, 0); if (n <= 0) return false; off += n; }
    return true;
}
static bool recv_all(sock_t s, char* p, int len) {
    int off = 0;
    while (off < len) { int n = recv(s, p + off, len - off, 0); if (n <= 0) return false; off += n; }
    return true;
}

int main() {
#ifdef _WIN32
    WSADATA wsa; WSAStartup(MAKEWORD(2, 2), &wsa);
#endif
    sock_t ln = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in addr{}; addr.sin_family = AF_INET; addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK); addr.sin_port = 0;
    bind(ln, (sockaddr*)&addr, sizeof(addr));
    listen(ln, 32);
    socklen_t alen = sizeof(addr);
    getsockname(ln, (sockaddr*)&addr, &alen);
    int port = ntohs(addr.sin_port);

    const int workers = 8, per_worker = 500;
    std::thread accept_t([&]() {
        std::vector<std::thread> hs;
        for (int i = 0; i < workers; ++i) {
            sock_t c = accept(ln, nullptr, nullptr);
            hs.emplace_back([c]() {
                int one = 1; setsockopt(c, IPPROTO_TCP, TCP_NODELAY, (const char*)&one, sizeof(one));
                char buf[256]; int filled = 0;
                for (;;) {
                    int n = recv(c, buf + filled, 256 - filled, 0);
                    if (n <= 0) break;
                    filled += n;
                    while (filled >= REQ_LEN) {
                        if (!send_all(c, RESP, RESP_LEN)) { close_sock(c); return; }
                        std::memmove(buf, buf + REQ_LEN, filled - REQ_LEN);
                        filled -= REQ_LEN;
                    }
                }
                close_sock(c);
            });
        }
        for (auto& h : hs) h.join();
    });

    std::vector<int> counts(workers, 0);
    std::vector<std::thread> clients;
    for (int w = 0; w < workers; ++w) {
        clients.emplace_back([&, w]() {
            sock_t cli = socket(AF_INET, SOCK_STREAM, 0);
            sockaddr_in dst{}; dst.sin_family = AF_INET; dst.sin_addr.s_addr = htonl(INADDR_LOOPBACK); dst.sin_port = htons(port);
            connect(cli, (sockaddr*)&dst, sizeof(dst));
            int one = 1; setsockopt(cli, IPPROTO_TCP, TCP_NODELAY, (const char*)&one, sizeof(one));
            char rbuf[64]; int ok = 0;
            for (int i = 0; i < per_worker; ++i) {
                send_all(cli, REQ, REQ_LEN);
                recv_all(cli, rbuf, RESP_LEN);
                if (rbuf[RESP_LEN - 2] == 'o' && rbuf[RESP_LEN - 1] == 'k') ++ok;
            }
            close_sock(cli);
            counts[w] = ok;
        });
    }
    for (auto& c : clients) c.join();
    accept_t.join();
    close_sock(ln);
#ifdef _WIN32
    WSACleanup();
#endif
    int total = 0;
    for (int v : counts) total += v;
    std::cout << total << "\n";
}

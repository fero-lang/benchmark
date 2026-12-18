#include <cstdint>
#include <cstring>
#include <iostream>
#include <thread>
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

static bool send_all(sock_t s, const char* p, int len) {
    int off = 0;
    while (off < len) {
        int n = send(s, p + off, len - off, 0);
        if (n <= 0) return false;
        off += n;
    }
    return true;
}
static bool recv_all(sock_t s, char* p, int len) {
    int off = 0;
    while (off < len) {
        int n = recv(s, p + off, len - off, 0);
        if (n <= 0) return false;
        off += n;
    }
    return true;
}

int main() {
#ifdef _WIN32
    WSADATA wsa; WSAStartup(MAKEWORD(2, 2), &wsa);
#endif
    sock_t ln = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in addr{}; addr.sin_family = AF_INET; addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK); addr.sin_port = 0;
    bind(ln, (sockaddr*)&addr, sizeof(addr));
    listen(ln, 8);
    socklen_t alen = sizeof(addr);
    getsockname(ln, (sockaddr*)&addr, &alen);
    int port = ntohs(addr.sin_port);

    std::thread server([&]() {
        sock_t c = accept(ln, nullptr, nullptr);
        int one = 1; setsockopt(c, IPPROTO_TCP, TCP_NODELAY, (const char*)&one, sizeof(one));
        char buf[64];
        while (recv_all(c, buf, 64)) { if (!send_all(c, buf, 64)) break; }
        close_sock(c);
    });

    sock_t cli = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in dst{}; dst.sin_family = AF_INET; dst.sin_addr.s_addr = htonl(INADDR_LOOPBACK); dst.sin_port = htons(port);
    connect(cli, (sockaddr*)&dst, sizeof(dst));
    int one = 1; setsockopt(cli, IPPROTO_TCP, TCP_NODELAY, (const char*)&one, sizeof(one));

    char msg[64]; std::memset(msg, 'x', 64);
    char resp[64];
    size_t total = 0;
    for (int i = 0; i < 20000; ++i) {
        send_all(cli, msg, 64);
        recv_all(cli, resp, 64);
        total += 64;
    }
    close_sock(cli);
    server.join();
    close_sock(ln);
#ifdef _WIN32
    WSACleanup();
#endif
    std::cout << total << "\n";
}

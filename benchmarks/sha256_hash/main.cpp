#include <cstdint>
#include <cstdio>
#include <vector>

#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <bcrypt.h>
#pragma comment(lib, "bcrypt.lib")
#else
#include <openssl/evp.h>
#endif

int main() {
    const size_t chunk = 1024 * 1024;
    const size_t blocks = 128;
    std::vector<uint8_t> buf(chunk);
    for (size_t j = 0; j < chunk; ++j) {
        buf[j] = static_cast<uint8_t>((j * 31 + 17) & 255);
    }

    uint8_t digest[32] = {0};
#ifdef _WIN32
    BCRYPT_ALG_HANDLE alg = nullptr;
    BCRYPT_HASH_HANDLE h = nullptr;
    BCryptOpenAlgorithmProvider(&alg, BCRYPT_SHA256_ALGORITHM, nullptr, 0);
    BCryptCreateHash(alg, &h, nullptr, 0, nullptr, 0, 0);
    for (size_t i = 0; i < blocks; ++i) {
        buf[0] = static_cast<uint8_t>(i & 255);
        buf[chunk - 1] = static_cast<uint8_t>((i * 7) & 255);
        BCryptHashData(h, buf.data(), static_cast<ULONG>(chunk), 0);
    }
    BCryptFinishHash(h, digest, sizeof(digest), 0);
    BCryptDestroyHash(h);
    BCryptCloseAlgorithmProvider(alg, 0);
#else
    EVP_MD_CTX* ctx = EVP_MD_CTX_new();
    EVP_DigestInit_ex(ctx, EVP_sha256(), nullptr);
    for (size_t i = 0; i < blocks; ++i) {
        buf[0] = static_cast<uint8_t>(i & 255);
        buf[chunk - 1] = static_cast<uint8_t>((i * 7) & 255);
        EVP_DigestUpdate(ctx, buf.data(), chunk);
    }
    unsigned int dlen = 0;
    EVP_DigestFinal_ex(ctx, digest, &dlen);
    EVP_MD_CTX_free(ctx);
#endif
    for (int i = 0; i < 32; ++i) {
        std::printf("%02x", digest[i]);
    }
    std::printf("\n");
    return 0;
}

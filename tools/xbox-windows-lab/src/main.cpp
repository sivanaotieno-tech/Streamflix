#include "compat/interfaces.hpp"
#include "compat/tiny_x64_decoder.hpp"

#include <array>
#include <iostream>
#include <string_view>

namespace {
int self_test() {
    using namespace streamivio::compat;
    constexpr std::array sample{std::byte{0x90}, std::byte{0x48}, std::byte{0xB8},
        std::byte{0x01}, std::byte{0x00}, std::byte{0x00}, std::byte{0x00},
        std::byte{0x00}, std::byte{0x00}, std::byte{0x00}, std::byte{0x00},
        std::byte{0xC3}};
    TinyX64Decoder decoder;
    auto decoded = decoder.decode(sample, 0x1000);
    if (!decoded || decoded->blocks.size() != 1 ||
        decoded->blocks.front().instructions.size() != 3) {
        std::cerr << "Decoder self-test failed\n";
        return 1;
    }
    constexpr std::array bad{std::byte{0x0F}};
    if (decoder.decode(bad, 0x2000)) {
        std::cerr << "Fail-closed decoder test failed\n";
        return 1;
    }
    std::cout << "IR smoke test: OK\n"
              << "Tiny x86-64 decoder test: OK (NOP, MOV r64,imm64, RET)\n"
              << "Unsupported opcode rejection: OK\n"
              << "Native code generation, Xbox services, and graphics translation: not implemented\n";
    return 0;
}
}
int main(int argc, char** argv) {
    if (argc == 2 && std::string_view{argv[1]} == "--self-test") return self_test();
    std::cout << "Streamivio Xbox-to-Windows Compatibility Lab v0.2.0\n"
              << "Educational x86-64 snippet decoder; no Xbox package loader or game runtime.\n"
              << "Use --self-test to verify supported instructions.\n";
    return 0;
}

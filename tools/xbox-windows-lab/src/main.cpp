#include "compat/interfaces.hpp"
#include "compat/tiny_x64_decoder.hpp"
#include "compat/tiny_x64_codegen.hpp"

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

    TinyX64Codegen codegen;
    auto emitted = codegen.emit(*decoded);
    if (!emitted || *emitted != std::vector<std::byte>(sample.begin(), sample.end())) {
        std::cerr << "Native codegen round-trip test failed\n";
        return 1;
    }

    auto invalid_ir = *decoded;
    invalid_ir.blocks.front().instructions.front().mnemonic = "unsupported";
    if (codegen.emit(invalid_ir)) {
        std::cerr << "Codegen fail-closed validation test failed\n";
        return 1;
    }

    constexpr std::array bad{std::byte{0x0F}};
    if (decoder.decode(bad, 0x2000)) {
        std::cerr << "Fail-closed decoder test failed\n";
        return 1;
    }
    std::cout << "IR smoke test: OK\n"
              << "Tiny x86-64 decoder test: OK (NOP, MOV r64,imm64, RET)\n"
              << "Native x64 codegen round-trip: OK (restricted test subset)\n"
              << "Invalid IR rejection: OK\n"
              << "Unsupported opcode rejection: OK\n"
              << "Xbox services, graphics translation, and game runtime: not implemented\n";
    return 0;
}
}
int main(int argc, char** argv) {
    if (argc == 2 && std::string_view{argv[1]} == "--self-test") return self_test();
    std::cout << "Streamivio Xbox-to-Windows Compatibility Lab v0.3.0\n"
              << "Educational x86-64 snippet decoder and restricted native emitter.\n"
              << "No Xbox package loader or game runtime. Use --self-test to verify.\n";
    return 0;
}

#include "compat/interfaces.hpp"

#include <iostream>
#include <string_view>

namespace {

int self_test() {
    using namespace streamivio::compat;

    // Verify the core IR can represent a tiny, documented test block.
    Program program;
    BasicBlock block;
    block.guest_address = 0x1000;

    Instruction nop;
    nop.guest_address = 0x1000;
    nop.length = 1;
    nop.mnemonic = "nop";
    nop.encoding.push_back(std::byte{0x90});

    block.instructions.push_back(std::move(nop));
    program.blocks.push_back(std::move(block));

    if (program.blocks.size() != 1 ||
        program.blocks.front().instructions.size() != 1 ||
        program.blocks.front().instructions.front().mnemonic != "nop") {
        std::cerr << "IR self-test failed\n";
        return 1;
    }

    std::cout << "Streamivio compatibility lab core: OK\n";
    std::cout << "IR smoke test: OK\n";
    std::cout << "Decoder/codegen/console services: not implemented\n";
    return 0;
}

} // namespace

int main(int argc, char** argv) {
    if (argc == 2 && std::string_view{argv[1]} == "--self-test") {
        return self_test();
    }

    std::cout << "Streamivio Xbox-to-Windows Compatibility Lab v0.1.0\n"
              << "Research scaffold only; no Xbox package loader or game runtime.\n"
              << "Use --self-test to verify the core IR.\n";
    return 0;
}

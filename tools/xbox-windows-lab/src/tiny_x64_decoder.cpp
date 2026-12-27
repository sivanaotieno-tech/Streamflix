#include "compat/tiny_x64_decoder.hpp"

#include <array>
#include <iomanip>
#include <sstream>

namespace streamivio::compat {
namespace {
std::uint8_t u8(std::byte b) { return std::to_integer<std::uint8_t>(b); }
Error fail(ErrorCode code, std::string message) { return Error{code, std::move(message)}; }
}

std::expected<Program, Error>
TinyX64Decoder::decode(std::span<const std::byte> input, std::uint64_t guest_base) const {
    Program result;
    BasicBlock block;
    block.guest_address = guest_base;
    std::size_t i = 0;

    while (i < input.size()) {
        const auto start = i;
        Instruction ins;
        ins.guest_address = guest_base + i;
        const auto op = u8(input[i]);

        if (op == 0x90 || op == 0xC3 || op == 0xCC) {
            ins.length = 1;
            ins.mnemonic = op == 0x90 ? "nop" : (op == 0xC3 ? "ret" : "int3");
            ++i;
        } else if (op == 0xEB) {
            if (i + 2 > input.size())
                return std::unexpected(fail(ErrorCode::DecodeFailure, "truncated short jump"));
            std::ostringstream text;
            text << "jmp rel8 " << static_cast<int>(static_cast<std::int8_t>(u8(input[i + 1])));
            ins.mnemonic = text.str();
            ins.length = 2;
            i += 2;
        } else if (op == 0x48 && input.size() - i >= 10 && u8(input[i + 1]) >= 0xB8 && u8(input[i + 1]) <= 0xBF) {
            const auto reg = u8(input[i + 1]) - 0xB8;
            std::uint64_t imm = 0;
            for (unsigned n = 0; n < 8; ++n)
                imm |= static_cast<std::uint64_t>(u8(input[i + 2 + n])) << (n * 8);
            static constexpr std::array<const char*, 8> regs{
                "rax","rcx","rdx","rbx","rsp","rbp","rsi","rdi"
            };
            std::ostringstream text;
            text << "mov " << regs[reg] << ", 0x" << std::hex << imm;
            ins.mnemonic = text.str();
            ins.length = 10;
            i += 10;
        } else {
            std::ostringstream text;
            text << "unsupported opcode 0x" << std::hex << static_cast<unsigned>(op)
                 << " at offset " << std::dec << i;
            return std::unexpected(fail(ErrorCode::UnsupportedInput, text.str()));
        }

        ins.encoding.assign(input.begin() + static_cast<std::ptrdiff_t>(start),
                            input.begin() + static_cast<std::ptrdiff_t>(i));
        block.instructions.push_back(std::move(ins));
    }

    result.blocks.push_back(std::move(block));
    return result;
}

} // namespace streamivio::compat

#include "compat/tiny_x64_codegen.hpp"

#include <initializer_list>
#include <limits>

namespace streamivio::compat {
namespace {
bool bytes_equal(const Instruction& instruction,
                 std::initializer_list<unsigned int> expected) {
    if (instruction.encoding.size() != expected.size()) return false;
    std::size_t index = 0;
    for (const auto byte : expected) {
        if (std::to_integer<unsigned int>(instruction.encoding[index++]) != byte)
            return false;
    }
    return true;
}

bool supported(const Instruction& instruction) {
    if (instruction.length != instruction.encoding.size()) return false;
    if (instruction.mnemonic == "nop") return bytes_equal(instruction, {0x90});
    if (instruction.mnemonic == "ret") return bytes_equal(instruction, {0xC3});
    if (instruction.mnemonic == "int3") return bytes_equal(instruction, {0xCC});
    if (instruction.mnemonic.starts_with("mov ")) {
        if (instruction.encoding.size() != 10) return false;
        const auto rex = std::to_integer<unsigned int>(instruction.encoding[0]);
        const auto opcode = std::to_integer<unsigned int>(instruction.encoding[1]);
        return rex == 0x48 && opcode >= 0xB8 && opcode <= 0xBF;
    }
    return false;
}
} // namespace

std::expected<std::vector<std::byte>, Error>
TinyX64Codegen::emit(const Program& program) const {
    if (program.blocks.empty()) {
        return std::unexpected(Error{ErrorCode::InvalidIntermediateRepresentation,
                                     "Program contains no basic blocks"});
    }

    std::vector<std::byte> output;
    for (const auto& block : program.blocks) {
        if (block.instructions.empty()) {
            return std::unexpected(Error{ErrorCode::InvalidIntermediateRepresentation,
                                         "Empty basic blocks are not supported"});
        }

        auto expected_address = block.guest_address;
        for (const auto& instruction : block.instructions) {
            if (instruction.guest_address != expected_address ||
                !supported(instruction)) {
                return std::unexpected(Error{ErrorCode::InvalidIntermediateRepresentation,
                    "Instruction address, length, mnemonic, or encoding is invalid or unsupported"});
            }
            if (instruction.length >
                std::numeric_limits<std::uint64_t>::max() - expected_address) {
                return std::unexpected(Error{ErrorCode::InvalidIntermediateRepresentation,
                                             "Instruction address overflow"});
            }
            expected_address += instruction.length;
            output.insert(output.end(), instruction.encoding.begin(),
                          instruction.encoding.end());
        }
    }
    return output;
}

} // namespace streamivio::compat

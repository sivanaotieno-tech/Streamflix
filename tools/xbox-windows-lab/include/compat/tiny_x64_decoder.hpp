#pragma once
#include "compat/interfaces.hpp"

namespace streamivio::compat {

// Deliberately small decoder for educational, hand-authored x86-64 test
// snippets. It is NOT a general-purpose decoder or an Xbox executable parser.
// Supported encodings: NOP (90), RET (C3), INT3 (CC), MOV r64, imm64 (REX.W
// B8+r), and JMP rel8 (EB). Unknown/truncated instructions fail closed.
class TinyX64Decoder final : public Decoder {
public:
    std::expected<Program, Error>
    decode(std::span<const std::byte> input, std::uint64_t guest_base) const override;
};

} // namespace streamivio::compat

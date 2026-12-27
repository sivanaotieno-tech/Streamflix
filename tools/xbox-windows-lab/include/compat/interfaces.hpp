#pragma once

#include <cstddef>
#include <cstdint>
#include <expected>
#include <span>
#include <string>
#include <string_view>
#include <vector>

namespace streamivio::compat {

enum class ErrorCode {
    UnsupportedInput,
    DecodeFailure,
    InvalidIntermediateRepresentation,
    BackendUnavailable,
    IoFailure
};

struct Error {
    ErrorCode code{};
    std::string message;
};

struct Instruction {
    std::uint64_t guest_address{};
    std::uint32_t length{};
    std::string mnemonic;
    std::vector<std::byte> encoding;
};

struct BasicBlock {
    std::uint64_t guest_address{};
    std::vector<Instruction> instructions;
};

struct Program {
    std::vector<BasicBlock> blocks;
};

// Decoder implementations must only accept explicitly supported, documented
// test formats. This interface deliberately contains no console package loader.
class Decoder {
public:
    virtual ~Decoder() = default;
    virtual std::expected<Program, Error>
    decode(std::span<const std::byte> input, std::uint64_t guest_base) const = 0;
};

// A backend translates validated IR for a selected host. It must not silently
// treat guest system services as equivalent to Windows services.
class CodegenBackend {
public:
    virtual ~CodegenBackend() = default;
    virtual std::string_view name() const noexcept = 0;
    virtual std::expected<std::vector<std::byte>, Error>
    emit(const Program& program) const = 0;
};

class HostServices {
public:
    virtual ~HostServices() = default;
    virtual std::string_view platform_name() const noexcept = 0;
};

class GraphicsBackend {
public:
    virtual ~GraphicsBackend() = default;
    virtual std::string_view api_name() const noexcept = 0;
};

} // namespace streamivio::compat

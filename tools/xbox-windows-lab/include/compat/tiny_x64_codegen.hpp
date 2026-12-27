#pragma once

#include "compat/interfaces.hpp"

namespace streamivio::compat {

// Emits only the small, explicitly supported host-native instruction subset.
// This is a constrained test backend, not an Xbox-to-Windows translator.
class TinyX64Codegen final : public CodegenBackend {
public:
    std::string_view name() const noexcept override { return "tiny-x64-native"; }
    std::expected<std::vector<std::byte>, Error>
    emit(const Program& program) const override;
};

} // namespace streamivio::compat

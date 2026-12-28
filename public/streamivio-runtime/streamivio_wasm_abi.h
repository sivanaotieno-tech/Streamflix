#ifndef STREAMIVIO_WASM_ABI_H
#define STREAMIVIO_WASM_ABI_H
#include <stdint.h>
#if defined(__clang__)
#define STREAMIVIO_EXPORT(name) __attribute__((export_name(name)))
#define STREAMIVIO_IMPORT(name) __attribute__((import_module("streamivio"), import_name(name)))
#else
#define STREAMIVIO_EXPORT(name)
#define STREAMIVIO_IMPORT(name)
#endif
#ifdef __cplusplus
extern "C" {
#endif
STREAMIVIO_IMPORT("host_log") void streamivio_host_log(int32_t level, const char *message, int32_t length);
STREAMIVIO_IMPORT("host_time_ms") double streamivio_host_time_ms(void);
STREAMIVIO_IMPORT("host_present_rgba") void streamivio_host_present_rgba(const uint8_t *pixels, int32_t width, int32_t height);
STREAMIVIO_EXPORT("streamivio_abi_version") int32_t streamivio_abi_version(void);
STREAMIVIO_EXPORT("streamivio_init") int32_t streamivio_init(int32_t width, int32_t height);
STREAMIVIO_EXPORT("streamivio_resize") void streamivio_resize(int32_t width, int32_t height);
STREAMIVIO_EXPORT("streamivio_update") void streamivio_update(float delta_seconds);
STREAMIVIO_EXPORT("streamivio_render") void streamivio_render(void);
STREAMIVIO_EXPORT("streamivio_key") void streamivio_key(int32_t key_code, int32_t is_down);
STREAMIVIO_EXPORT("streamivio_gamepad_button") void streamivio_gamepad_button(int32_t button_index, int32_t is_down);
STREAMIVIO_EXPORT("streamivio_gamepad_axis") void streamivio_gamepad_axis(int32_t axis_index, float value);
STREAMIVIO_EXPORT("streamivio_shutdown") void streamivio_shutdown(void);
#ifdef __cplusplus
}
#endif
#endif

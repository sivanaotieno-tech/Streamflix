cmake_minimum_required(VERSION 3.24)
project(StreamivioXboxWindowsLab VERSION 0.1.0 LANGUAGES CXX)

add_executable(streamivio-xbox-lab
    src/main.cpp\n    src/tiny_x64_decoder.cpp
)

target_compile_features(streamivio-xbox-lab PRIVATE cxx_std_23)
target_include_directories(streamivio-xbox-lab PRIVATE include)

if(MSVC)
    target_compile_options(streamivio-xbox-lab PRIVATE /W4 /permissive- /EHsc)
else()
    target_compile_options(streamivio-xbox-lab PRIVATE -Wall -Wextra -Wpedantic)
endif()

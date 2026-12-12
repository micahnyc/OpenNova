/*****************************************************************************************
 *                                                                                       *
 * GameEngine module for OpenSpace                                                       *
 *                                                                                       *
 * Copyright (c) 2026 OpenNova contributors                                              *
 *                                                                                       *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this  *
 * software and associated documentation files (the "Software"), to deal in the Software *
 * without restriction, including without limitation the rights to use, copy, modify,    *
 * merge, publish, distribute, sublicense, and/or sell copies of the Software, and to    *
 * permit persons to whom the Software is furnished to do so, subject to the following   *
 * conditions:                                                                           *
 *                                                                                       *
 * The above copyright notice and this permission notice shall be included in all copies *
 * or substantial portions of the Software.                                              *
 *                                                                                       *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,   *
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A         *
 * PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT    *
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF  *
 * CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE  *
 * OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.                                         *
 ****************************************************************************************/

#include <modules/gameengine/io/modelreaderpacked.h>

#include <openspace/io/model/modelgeometry.h>
#include <openspace/io/model/modelreaderassimp.h>
#include <openspace/logging/logmanager.h>
#include <gameengine_packkey.h>
#include <algorithm>
#include <cstring>
#include <format>
#include <fstream>
#include <iterator>
#include <random>
#include <vector>

namespace {
    constexpr std::string_view _loggerCat = "ModelReaderPacked";
    constexpr std::array<char, 8> Magic = { 'O', 'S', 'P', 'A', 'C', 'K', '0', '1' };

    uint32_t rotl(uint32_t v, int c) {
        return (v << c) | (v >> (32 - c));
    }

    void quarterRound(std::array<uint32_t, 16>& x, int a, int b, int c, int d) {
        x[a] += x[b]; x[d] = rotl(x[d] ^ x[a], 16);
        x[c] += x[d]; x[b] = rotl(x[b] ^ x[c], 12);
        x[a] += x[b]; x[d] = rotl(x[d] ^ x[a], 8);
        x[c] += x[d]; x[b] = rotl(x[b] ^ x[c], 7);
    }

    uint32_t readLE(const uint8_t* p) {
        return uint32_t(p[0]) | (uint32_t(p[1]) << 8) | (uint32_t(p[2]) << 16) |
            (uint32_t(p[3]) << 24);
    }

    /// The key from gameengine_packkey.h, which stores it masked
    std::array<uint8_t, 32> packKey() {
        std::array<uint8_t, 32> key;
        for (size_t i = 0; i < key.size(); i++) {
            key[i] = static_cast<uint8_t>(
                gameengine::PackKeyMasked[i] ^ ((i * 167 + 91) % 256)
            );
        }
        return key;
    }

    /// Deletes a file when it goes out of scope
    struct RemoveOnExit {
        std::filesystem::path file;
        ~RemoveOnExit() {
            std::error_code ec;
            std::filesystem::remove(file, ec);
        }
    };
} // namespace

namespace openspace::io {

void chacha20(std::span<uint8_t> data, const std::array<uint8_t, 32>& key,
              const std::array<uint8_t, 12>& nonce)
{
    std::array<uint32_t, 16> state = {
        0x61707865, 0x3320646e, 0x79622d32, 0x6b206574,
        readLE(&key[0]), readLE(&key[4]), readLE(&key[8]), readLE(&key[12]),
        readLE(&key[16]), readLE(&key[20]), readLE(&key[24]), readLE(&key[28]),
        0, readLE(&nonce[0]), readLE(&nonce[4]), readLE(&nonce[8])
    };
    for (size_t offset = 0; offset < data.size(); offset += 64) {
        std::array<uint32_t, 16> x = state;
        for (int i = 0; i < 10; i++) {
            quarterRound(x, 0, 4, 8, 12);
            quarterRound(x, 1, 5, 9, 13);
            quarterRound(x, 2, 6, 10, 14);
            quarterRound(x, 3, 7, 11, 15);
            quarterRound(x, 0, 5, 10, 15);
            quarterRound(x, 1, 6, 11, 12);
            quarterRound(x, 2, 7, 8, 13);
            quarterRound(x, 3, 4, 9, 14);
        }
        std::array<uint8_t, 64> stream;
        for (size_t i = 0; i < 16; i++) {
            const uint32_t v = x[i] + state[i];
            stream[4 * i] = static_cast<uint8_t>(v);
            stream[4 * i + 1] = static_cast<uint8_t>(v >> 8);
            stream[4 * i + 2] = static_cast<uint8_t>(v >> 16);
            stream[4 * i + 3] = static_cast<uint8_t>(v >> 24);
        }
        const size_t n = std::min<size_t>(64, data.size() - offset);
        for (size_t i = 0; i < n; i++) {
            data[offset + i] ^= stream[i];
        }
        state[12]++;
    }
}

std::unique_ptr<modelgeometry::ModelGeometry> ModelReaderPacked::loadModel(
                                                    const std::filesystem::path& filename,
                                                                bool forceRenderInvisible,
                                                        bool notifyInvisibleDropped) const
{
    if (!gameengine::HasPackKey) {
        throw ModelLoadException(
            filename, "This build has no key for packed models", this
        );
    }

    std::ifstream in(filename, std::ifstream::binary);
    if (!in.good()) {
        throw ModelLoadException(filename, "Could not open packed model", this);
    }
    std::vector<uint8_t> bytes(
        (std::istreambuf_iterator<char>(in)), std::istreambuf_iterator<char>()
    );
    constexpr size_t Header = Magic.size() + 12;
    if (bytes.size() <= Header ||
        std::memcmp(bytes.data(), Magic.data(), Magic.size()) != 0)
    {
        throw ModelLoadException(filename, "Not a packed model", this);
    }
    std::array<uint8_t, 12> nonce;
    std::copy_n(bytes.begin() + Magic.size(), nonce.size(), nonce.begin());
    std::span<uint8_t> model(bytes.data() + Header, bytes.size() - Header);
    chacha20(model, packKey(), nonce);
    if (std::memcmp(model.data(), "glTF", 4) != 0) {
        throw ModelLoadException(
            filename, "Packed with a different key than this build's", this
        );
    }

    // Assimp reads models from files, so the .glb exists on disk only while it loads.
    std::random_device random;
    const std::filesystem::path temp = std::filesystem::temp_directory_path() /
        std::format("os-{:08x}{:08x}.glb", random(), random());
    const RemoveOnExit remove = { temp };
    {
        std::ofstream out(temp, std::ofstream::binary);
        out.write(reinterpret_cast<const char*>(model.data()), model.size());
        if (!out.good()) {
            throw ModelLoadException(filename, "Could not unpack the model", this);
        }
    }
    LDEBUG(std::format("Unpacked '{}'", filename));
    return ModelReaderAssimp().loadModel(temp, forceRenderInvisible, notifyInvisibleDropped);
}

bool ModelReaderPacked::needsCache() const {
    return false;
}

std::vector<std::string> ModelReaderPacked::supportedExtensions() const {
    return { "glbpack" };
}

} // namespace openspace::io

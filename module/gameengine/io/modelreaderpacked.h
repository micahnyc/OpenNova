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

#ifndef __OPENSPACE_MODULE_GAMEENGINE___MODELREADERPACKED___H__
#define __OPENSPACE_MODULE_GAMEENGINE___MODELREADERPACKED___H__

#include <openspace/io/model/modelreaderbase.h>

#include <array>
#include <cstdint>
#include <span>

namespace openspace::io {

/**
 * Loads packed models: glTF binary (.glb) files encrypted with ChaCha20 under a key
 * built into this module, so that a model licensed only for use inside an application
 * ships in a form other software can't open. The file is "OSPACK01", a 12-byte nonce,
 * then the encrypted .glb, with the block counter starting at 0 (as OpenSSL's "chacha20"
 * with a 16-byte IV of four zero bytes and the nonce).
 *
 * The model is never cached by OpenSpace, which would store it unencrypted. Builds
 * without a key (GAMEENGINE_PACK_KEY_FILE unset at configure time) refuse these files.
 */
class ModelReaderPacked : public ModelReaderBase {
public:
    std::unique_ptr<modelgeometry::ModelGeometry> loadModel(
        const std::filesystem::path& filename, bool forceRenderInvisible = false,
        bool notifyInvisibleDropped = true) const override;

    bool needsCache() const override;
    std::vector<std::string> supportedExtensions() const override;
};

/// XORs \p data with the ChaCha20 (RFC 8439) key stream, the block counter starting at 0
void chacha20(std::span<uint8_t> data, const std::array<uint8_t, 32>& key,
    const std::array<uint8_t, 12>& nonce);

} // namespace openspace::io

#endif // __OPENSPACE_MODULE_GAMEENGINE___MODELREADERPACKED___H__

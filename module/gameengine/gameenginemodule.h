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

#ifndef __OPENSPACE_MODULE_GAMEENGINE___GAMEENGINEMODULE___H__
#define __OPENSPACE_MODULE_GAMEENGINE___GAMEENGINEMODULE___H__

#include <openspace/util/openspacemodule.h>

#include <openspace/properties/misc/stringproperty.h>
#include <openspace/properties/scalar/boolproperty.h>
#include <openspace/properties/scalar/doubleproperty.h>

namespace openspace {

/**
 * Generic real-time game features for OpenSpace: bodies that fly under their own thrust
 * (BodyTranslation, BodyRotation), keyboard flight for the player's body, and a chase
 * camera. This module must not contain any game-specific concepts.
 */
class GameEngineModule : public OpenSpaceModule {
public:
    constexpr static const char* Name = "GameEngine";

    GameEngineModule();

    std::vector<openspace::Documentation> documentations() const override;

protected:
    void internalInitialize(const Dictionary& configuration) override;

private:
    /// Before each frame: held keys become the player body's controls
    void applyPlayerControls();
    /// After the scene update: places the camera behind the chased node
    void updateChaseCamera();

    StringProperty _playerBody;
    BoolProperty _controlsEnabled;
    StringProperty _chaseNode;
    DoubleProperty _chaseDistance;
    DoubleProperty _chaseHeight;
    DoubleProperty _chaseLookAhead;
};

} // namespace openspace

#endif // __OPENSPACE_MODULE_GAMEENGINE___GAMEENGINEMODULE___H__

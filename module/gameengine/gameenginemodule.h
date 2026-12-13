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
#include <openspace/properties/misc/triggerproperty.h>
#include <openspace/properties/scalar/boolproperty.h>
#include <openspace/properties/scalar/doubleproperty.h>
#include <openspace/util/mouse.h>
#include <openspace/glm.h>

namespace openspace {

class SceneGraphNode;

/**
 * Generic real-time game features for OpenSpace: bodies that fly under their own thrust
 * (BodyTranslation, BodyRotation), keyboard flight for the player's body, and a chase
 * camera. This module must not contain any game-specific concepts.
 *
 * The chase camera follows a node that moves on its parent's x-y plane. It swings round
 * behind the node as it turns, can be orbited, tilted and zoomed by setting properties,
 * and blends to an overhead view with the parent's +y at the top of the screen.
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
    /// Mouse on the 3D view: dragging orbits and tilts the chase camera, the wheel zooms
    bool chaseMouseButton(MouseButton button, MouseAction action);
    void chaseMousePosition(double x, double y);
    bool chaseMouseWheel(double delta);
    bool chaseMouseActive() const;
    /// The zoom kept within the limits of the current view
    double clampZoom(double zoom) const;

    StringProperty _playerBody;
    BoolProperty _controlsEnabled;
    StringProperty _chaseNode;
    DoubleProperty _chaseDistance;
    DoubleProperty _chaseHeight;
    DoubleProperty _chaseLookAhead;
    DoubleProperty _chaseRaise;
    DoubleProperty _chaseOrbit;
    DoubleProperty _chaseTilt;
    DoubleProperty _chaseZoom;
    BoolProperty _chaseOverhead;
    DoubleProperty _overheadDistance;
    DoubleProperty _overheadElevation;
    DoubleProperty _overheadMinDistance;
    DoubleProperty _overheadMaxDistance;
    DoubleProperty _chaseSmoothing;
    TriggerProperty _chaseSnap;
    BoolProperty _chaseMouse;
    DoubleProperty _chaseReturnDelay;
    DoubleProperty _chaseReturnSpeed;
    DoubleProperty _chaseReturnSmoothing;

    /// Mouse drag on the 3D view
    struct Drag {
        bool active = false;
        MouseButton button = MouseButton::Left;
        double lastX = 0.0;
        double lastY = 0.0;
        /// Seconds since the camera was last dragged
        double idle = 0.0;
    } _drag;

    /// The chase camera's eased values, which follow the properties and the node
    struct ChaseState {
        const SceneGraphNode* node = nullptr;
        const SceneGraphNode* parent = nullptr;
        /// The node's position relative to its parent last frame, for its speed
        glm::dvec3 lastPosition = glm::dvec3(0.0);
        double heading = 0.0; // radians
        double orbit = 0.0;   // radians
        double tilt = 0.0;    // radians
        double zoom = 1.0;
        double overhead = 0.0; // 0 behind the node, 1 overhead
        double lookAhead = 0.0; // meters
        double raise = 0.0; // radians
        bool snap = true;
        /// Swinging back behind the node after a drag, more gently
        bool returning = false;
    } _chase;
    /// The player is turning the player body this frame
    bool _playerSteering = false;
};

} // namespace openspace

#endif // __OPENSPACE_MODULE_GAMEENGINE___GAMEENGINEMODULE___H__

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

#ifndef __OPENSPACE_MODULE_GAMEENGINE___BODYTRANSLATION___H__
#define __OPENSPACE_MODULE_GAMEENGINE___BODYTRANSLATION___H__

#include <openspace/scene/translation.h>

#include <openspace/properties/scalar/boolproperty.h>
#include <openspace/properties/scalar/doubleproperty.h>
#include <openspace/properties/vector/dvec3property.h>

namespace openspace {

class SceneGraphNode;

/**
 * A body that flies on its parent's x-y plane: it turns, thrusts and brakes, drifts
 * when the engine is off, is limited to a top speed, and is kept outside a radius
 * around the parent's origin. It integrates its motion every frame by the simulation
 * time that passed, so it stops when time is paused.
 *
 * The controls (Thrust, TurnLeft, TurnRight, Brake) are properties, set by scripts, by
 * an AI, or by the GameEngine module from held keys for the player's body. Position,
 * Velocity and Heading can be read for game logic and written to teleport the body.
 */
class BodyTranslation : public Translation {
public:
    explicit BodyTranslation(const Dictionary& dictionary);
    ~BodyTranslation() override;

    void setOwnerNode(SceneGraphNode* node) override;
    void update(const UpdateData& data) override;
    glm::dvec3 position(const UpdateData& data) const override;

    /// Heading in radians, counter-clockwise from the parent's +x axis
    double heading() const;

    void setControls(bool thrust, bool turnLeft, bool turnRight, bool brake);

    /// The BodyTranslation of \p node, or `nullptr` if it doesn't have one
    static BodyTranslation* of(const SceneGraphNode* node);

    static openspace::Documentation Documentation();

private:
    void step(double dt);

    DVec3Property _position;
    DVec3Property _velocity;
    DoubleProperty _heading;
    BoolProperty _thrust;
    BoolProperty _turnLeft;
    BoolProperty _turnRight;
    BoolProperty _brake;
    DoubleProperty _acceleration;
    DoubleProperty _turnRate;
    DoubleProperty _maxSpeed;
    DoubleProperty _keepOutRadius;

    SceneGraphNode* _owner = nullptr;
};

} // namespace openspace

#endif // __OPENSPACE_MODULE_GAMEENGINE___BODYTRANSLATION___H__

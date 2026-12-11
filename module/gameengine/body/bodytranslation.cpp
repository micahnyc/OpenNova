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

#include <modules/gameengine/body/bodytranslation.h>

#include <openspace/documentation/documentation.h>
#include <openspace/util/updatestructures.h>
#include <glm/gtc/constants.hpp>
#include <algorithm>
#include <cmath>
#include <optional>
#include <unordered_map>

namespace {
    using namespace openspace;

    // Bodies by the scene graph node that owns them, so a rotation on the same node,
    // or the GameEngine module, can find a node's body.
    std::unordered_map<const SceneGraphNode*, BodyTranslation*>& registry() {
        static std::unordered_map<const SceneGraphNode*, BodyTranslation*> r;
        return r;
    }

    // Frames longer than this are treated as a hitch and clamped, so a stall doesn't
    // fling bodies across the zone.
    constexpr double MaxStep = 0.25;

    constexpr DVec3PropertyInfo PositionInfo = {
        .identifier = "Position",
        .name = "Position",
        .description = "Position on the parent's x-y plane, in meters. Setting it moves "
            "the body there immediately.",
        .visibility = Visibility::User,
        .defaults = { .value = glm::dvec3(0.0), .minMax = { glm::dvec3(-1e35), glm::dvec3(1e35) } }
    };

    constexpr DVec3PropertyInfo VelocityInfo = {
        .identifier = "Velocity",
        .name = "Velocity",
        .description = "Velocity on the parent's x-y plane, in meters per second.",
        .visibility = Visibility::User,
        .defaults = { .value = glm::dvec3(0.0), .minMax = { glm::dvec3(-1e12), glm::dvec3(1e12) } }
    };

    constexpr DoublePropertyInfo HeadingInfo = {
        .identifier = "Heading",
        .name = "Heading",
        .description = "Direction the body faces, in radians counter-clockwise from the "
            "parent's +x axis.",
        .visibility = Visibility::User
    };

    constexpr BoolPropertyInfo ThrustInfo = {
        .identifier = "Thrust",
        .name = "Thrust",
        .description = "While true, the body accelerates along its heading.",
        .visibility = Visibility::User
    };

    constexpr BoolPropertyInfo TurnLeftInfo = {
        .identifier = "TurnLeft",
        .name = "Turn left",
        .description = "While true, the body turns counter-clockwise.",
        .visibility = Visibility::User
    };

    constexpr BoolPropertyInfo TurnRightInfo = {
        .identifier = "TurnRight",
        .name = "Turn right",
        .description = "While true, the body turns clockwise.",
        .visibility = Visibility::User
    };

    constexpr BoolPropertyInfo BrakeInfo = {
        .identifier = "Brake",
        .name = "Brake",
        .description = "While true, the body decelerates against its velocity until it "
            "stops.",
        .visibility = Visibility::User
    };

    constexpr DoublePropertyInfo AccelerationInfo = {
        .identifier = "Acceleration",
        .name = "Acceleration",
        .description = "Acceleration while thrusting or braking, in meters per second "
            "squared.",
        .visibility = Visibility::User,
        .defaults = { .value = 10.0, .minMax = { 0.0, 1e9 } }
    };

    constexpr DoublePropertyInfo TurnRateInfo = {
        .identifier = "TurnRate",
        .name = "Turn rate",
        .description = "How fast the body turns, in degrees per second.",
        .visibility = Visibility::User,
        .defaults = { .value = 90.0, .minMax = { 0.0, 3600.0 } }
    };

    constexpr DoublePropertyInfo MaxSpeedInfo = {
        .identifier = "MaxSpeed",
        .name = "Maximum speed",
        .description = "Top speed, in meters per second.",
        .visibility = Visibility::User,
        .defaults = { .value = 100.0, .minMax = { 0.0, 1e12 } }
    };

    constexpr DoublePropertyInfo KeepOutRadiusInfo = {
        .identifier = "KeepOutRadius",
        .name = "Keep-out radius",
        .description = "The body can't come closer than this to the parent's origin, in "
            "meters; use it to keep bodies out of a planet. 0 disables it.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { 0.0, 1e12 } }
    };

    // A body that flies on its parent's x-y plane under its own thrust and turning, for
    // games. See the GameEngine module.
    struct [[codegen::Dictionary(BodyTranslation)]] Parameters {
        std::optional<glm::dvec3> position [[codegen::Info(PositionInfo)]];
        std::optional<glm::dvec3> velocity [[codegen::Info(VelocityInfo)]];
        std::optional<double> heading [[codegen::Info(HeadingInfo)]];
        std::optional<double> acceleration [[codegen::Info(AccelerationInfo)]];
        std::optional<double> turnRate [[codegen::Info(TurnRateInfo)]];
        std::optional<double> maxSpeed [[codegen::Info(MaxSpeedInfo)]];
        std::optional<double> keepOutRadius [[codegen::Info(KeepOutRadiusInfo)]];
    };
} // namespace
#include "bodytranslation_codegen.cpp"

namespace openspace {

Documentation BodyTranslation::Documentation() {
    return codegen::doc<Parameters>(
        "gameengine_translation_body",
        Translation::Documentation()
    );
}

BodyTranslation::BodyTranslation(const Dictionary& dictionary)
    : Translation(dictionary)
    , _position(PositionInfo)
    , _velocity(VelocityInfo)
    , _heading(HeadingInfo)
    , _thrust(ThrustInfo)
    , _turnLeft(TurnLeftInfo)
    , _turnRight(TurnRightInfo)
    , _brake(BrakeInfo)
    , _acceleration(AccelerationInfo)
    , _turnRate(TurnRateInfo)
    , _maxSpeed(MaxSpeedInfo)
    , _keepOutRadius(KeepOutRadiusInfo)
{
    const Parameters p = codegen::bake<Parameters>(dictionary);

    _position = p.position.value_or(_position);
    _velocity = p.velocity.value_or(_velocity);
    _heading = p.heading.value_or(_heading);
    _acceleration = p.acceleration.value_or(_acceleration);
    _turnRate = p.turnRate.value_or(_turnRate);
    _maxSpeed = p.maxSpeed.value_or(_maxSpeed);
    _keepOutRadius = p.keepOutRadius.value_or(_keepOutRadius);

    _position.onChange([this]() { requireUpdate(); });

    addProperty(_position);
    addProperty(_velocity);
    addProperty(_heading);
    addProperty(_thrust);
    addProperty(_turnLeft);
    addProperty(_turnRight);
    addProperty(_brake);
    addProperty(_acceleration);
    addProperty(_turnRate);
    addProperty(_maxSpeed);
    addProperty(_keepOutRadius);
}

BodyTranslation::~BodyTranslation() {
    if (_owner) {
        registry().erase(_owner);
    }
}

void BodyTranslation::setOwnerNode(SceneGraphNode* node) {
    if (_owner) {
        registry().erase(_owner);
    }
    _owner = node;
    if (_owner) {
        registry()[_owner] = this;
    }
}

BodyTranslation* BodyTranslation::of(const SceneGraphNode* node) {
    const auto it = registry().find(node);
    return it != registry().end() ? it->second : nullptr;
}

double BodyTranslation::heading() const {
    return _heading;
}

void BodyTranslation::setControls(bool thrust, bool turnLeft, bool turnRight, bool brake)
{
    _thrust = thrust;
    _turnLeft = turnLeft;
    _turnRight = turnRight;
    _brake = brake;
}

void BodyTranslation::update(const UpdateData& data) {
    const double dt =
        data.time.j2000Seconds() - data.previousFrameTime.j2000Seconds();
    if (dt > 0.0) {
        step(std::min(dt, MaxStep));
    }
    Translation::update(data);
}

void BodyTranslation::step(double dt) {
    const double turn =
        (static_cast<double>(_turnLeft) - static_cast<double>(_turnRight)) *
        glm::radians(_turnRate.value());
    const double heading = std::fmod(_heading + turn * dt, glm::two_pi<double>());

    glm::dvec3 velocity = _velocity;
    velocity.z = 0.0;
    if (_thrust) {
        velocity += glm::dvec3(std::cos(heading), std::sin(heading), 0.0) *
            _acceleration.value() * dt;
    }
    if (_brake) {
        const double speed = glm::length(velocity);
        const double slowed = std::max(0.0, speed - _acceleration * dt);
        velocity = speed > 0.0 ? velocity * (slowed / speed) : glm::dvec3(0.0);
    }
    const double speed = glm::length(velocity);
    if (speed > _maxSpeed) {
        velocity *= _maxSpeed / speed;
    }

    glm::dvec3 position = _position;
    position += velocity * dt;
    position.z = 0.0;

    // Keep out of the parent's origin: push back to the radius and drop the inward part
    // of the velocity
    const double r = glm::length(position);
    if (_keepOutRadius > 0.0 && r < _keepOutRadius && r > 0.0) {
        const glm::dvec3 n = position / r;
        position = n * _keepOutRadius.value();
        const double inward = glm::dot(velocity, n);
        if (inward < 0.0) {
            velocity -= inward * n;
        }
    }

    _heading = heading;
    _velocity = velocity;
    _position = position;
}

glm::dvec3 BodyTranslation::position(const UpdateData&) const {
    return _position;
}

} // namespace openspace

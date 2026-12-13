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

#include <modules/gameengine/gameenginemodule.h>

#include <modules/gameengine/body/bodyrotation.h>
#include <modules/gameengine/body/bodytranslation.h>
#include <modules/gameengine/io/modelreaderpacked.h>
#include <modules/gameengine/rendering/renderablescreenmarker.h>
#include <modules/gameengine/rendering/renderablespacedust.h>
#include <openspace/camera/camera.h>
#include <openspace/camera/camerapose.h>
#include <openspace/documentation/documentation.h>
#include <openspace/engine/globals.h>
#include <openspace/engine/globalscallbacks.h>
#include <openspace/engine/windowdelegate.h>
#include <openspace/interaction/interactionhandler.h>
#include <openspace/interaction/keyboardinputstate.h>
#include <openspace/io/model/modelreader.h>
#include <openspace/logging/logmanager.h>
#include <openspace/misc/templatefactory.h>
#include <openspace/navigation/navigationhandler.h>
#include <openspace/query/query.h>
#include <openspace/rendering/renderable.h>
#include <openspace/scene/rotation.h>
#include <openspace/scene/scenegraphnode.h>
#include <openspace/scene/translation.h>
#include <openspace/util/factorymanager.h>
#include <openspace/util/keys.h>
#include <glm/gtc/constants.hpp>
#include <algorithm>
#include <cmath>
#include <string_view>

namespace {
    using namespace openspace;

    constexpr std::string_view _loggerCat = "GameEngineModule";

    constexpr StringPropertyInfo PlayerBodyInfo = {
        .identifier = "PlayerBody",
        .name = "Player body",
        .description = "Identifier of the scene graph node, with a BodyTranslation, that "
            "the keyboard flies: W or Up thrusts, A or Left and D or Right turn, S or "
            "Down brakes. Empty for none.",
        .visibility = Visibility::User
    };

    constexpr BoolPropertyInfo ControlsEnabledInfo = {
        .identifier = "ControlsEnabled",
        .name = "Controls enabled",
        .description = "Whether the keyboard flies the player body. Games turn this off "
            "while the player is in a menu or docked.",
        .visibility = Visibility::User,
        .defaults = { .value = true }
    };

    constexpr StringPropertyInfo ChaseNodeInfo = {
        .identifier = "ChaseNode",
        .name = "Chase node",
        .description = "Identifier of a scene graph node for the camera to follow from "
            "behind and above, every frame. Empty to leave the camera to OpenSpace's own "
            "navigation.",
        .visibility = Visibility::User
    };

    constexpr DoublePropertyInfo ChaseDistanceInfo = {
        .identifier = "ChaseDistance",
        .name = "Chase distance",
        .description = "How far behind the chased node the camera sits, in meters.",
        .visibility = Visibility::User,
        .defaults = { .value = 120.0, .minMax = { 0.0, 1e9 } }
    };

    constexpr DoublePropertyInfo ChaseHeightInfo = {
        .identifier = "ChaseHeight",
        .name = "Chase height",
        .description = "How far above the chased node the camera sits, along the node's "
            "z axis, in meters.",
        .visibility = Visibility::User,
        .defaults = { .value = 40.0, .minMax = { -1e9, 1e9 } }
    };

    constexpr DoublePropertyInfo ChaseLookAheadInfo = {
        .identifier = "ChaseLookAhead",
        .name = "Chase look-ahead",
        .description = "How far ahead of the chased node the camera looks, along the "
            "node's x axis, in meters. Changes ease in, like the other settings, so a "
            "camera brought in looking at the node itself can snap with 0 here and then "
            "turn smoothly to look ahead.",
        .visibility = Visibility::User,
        .defaults = { .value = 60.0, .minMax = { -1e9, 1e9 } }
    };

    constexpr DoublePropertyInfo ChaseRaiseInfo = {
        .identifier = "ChaseRaise",
        .name = "Chase raise",
        .description = "Tilts the view down by this many degrees, so the chased node "
            "sits higher on the screen, clear of anything along the bottom. Only behind "
            "the node: it fades out in the overhead view. Changes ease in.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { -45.0, 45.0 } }
    };

    constexpr DoublePropertyInfo ChaseOrbitInfo = {
        .identifier = "ChaseOrbit",
        .name = "Chase orbit",
        .description = "Swings the camera round the chased node, in degrees "
            "counter-clockwise when seen from above. 0 is straight behind it.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { -360.0, 360.0 } }
    };

    constexpr DoublePropertyInfo ChaseTiltInfo = {
        .identifier = "ChaseTilt",
        .name = "Chase tilt",
        .description = "Raises (positive) or lowers the camera's angle above the chased "
            "node's plane, in degrees, on top of the view's own angle.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { -89.0, 89.0 } }
    };

    constexpr DoublePropertyInfo ChaseZoomInfo = {
        .identifier = "ChaseZoom",
        .name = "Chase zoom",
        .description = "Multiplies the camera's distance from the chased node: above 1 "
            "pulls back, below 1 moves in.",
        .visibility = Visibility::User,
        .defaults = { .value = 1.0, .minMax = { 0.01, 100.0 } }
    };

    constexpr BoolPropertyInfo ChaseOverheadInfo = {
        .identifier = "ChaseOverhead",
        .name = "Chase overhead",
        .description = "Moves the camera from behind the chased node to above it, with "
            "the parent's +y at the top of the screen, so the view no longer turns with "
            "the node.",
        .visibility = Visibility::User,
        .defaults = { .value = false }
    };

    constexpr DoublePropertyInfo OverheadDistanceInfo = {
        .identifier = "OverheadDistance",
        .name = "Overhead distance",
        .description = "How far the overhead camera is from the chased node, in meters.",
        .visibility = Visibility::User,
        .defaults = { .value = 900.0, .minMax = { 0.0, 1e9 } }
    };

    constexpr DoublePropertyInfo OverheadElevationInfo = {
        .identifier = "OverheadElevation",
        .name = "Overhead elevation",
        .description = "The overhead camera's angle above the chased node's plane, in "
            "degrees. 90 would be straight down; a little less shows some depth.",
        .visibility = Visibility::User,
        .defaults = { .value = 75.0, .minMax = { 0.0, 88.0 } }
    };

    constexpr DoublePropertyInfo OverheadMinDistanceInfo = {
        .identifier = "OverheadMinDistance",
        .name = "Overhead min distance",
        .description = "The closest the wheel zooms the overhead camera to the chased "
            "node, in meters, in place of the zoom's own limit. 0 keeps that limit.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { 0.0, 1e12 } }
    };

    constexpr DoublePropertyInfo OverheadMaxDistanceInfo = {
        .identifier = "OverheadMaxDistance",
        .name = "Overhead max distance",
        .description = "The furthest the wheel zooms the overhead camera from the "
            "chased node, in meters, in place of the zoom's own limit. 0 keeps that "
            "limit.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { 0.0, 1e12 } }
    };

    constexpr DoublePropertyInfo ChaseSmoothingInfo = {
        .identifier = "ChaseSmoothing",
        .name = "Chase smoothing",
        .description = "How slowly the camera follows the node's turns and eases to new "
            "orbit, tilt, zoom and view settings, in seconds; about a third of this "
            "remains after the time given. 0 follows rigidly.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.25, .minMax = { 0.0, 10.0 } }
    };

    constexpr TriggerPropertyInfo ChaseSnapInfo = {
        .identifier = "ChaseSnap",
        .name = "Chase snap",
        .description = "Puts the camera where it is heading at once, without easing. "
            "Use it after moving the chased node instantly. Changing the chased node or "
            "its parent snaps by itself.",
        .visibility = Visibility::User
    };

    constexpr BoolPropertyInfo ChaseMouseInfo = {
        .identifier = "ChaseMouse",
        .name = "Chase mouse",
        .description = "Whether the mouse moves the chase camera: dragging on the 3D "
            "view with either button orbits and tilts it, and the wheel zooms. Clicks and "
            "scrolls on the web interface's panels are left alone.",
        .visibility = Visibility::User,
        .defaults = { .value = true }
    };

    constexpr DoublePropertyInfo ChaseReturnDelayInfo = {
        .identifier = "ChaseReturnDelay",
        .name = "Chase return delay",
        .description = "After the mouse lets go, the camera stays where it was put until "
            "the player steers the chased node (when it is the player body), or until "
            "this many seconds have passed with the node moving faster than the return "
            "speed. Then it eases back behind the node: orbit and tilt go to 0, zoom "
            "stays. Negative never returns.",
        .visibility = Visibility::User,
        .defaults = { .value = 1.0, .minMax = { -1.0, 60.0 } }
    };

    constexpr DoublePropertyInfo ChaseReturnSpeedInfo = {
        .identifier = "ChaseReturnSpeed",
        .name = "Chase return speed",
        .description = "Above this speed relative to its parent, in meters per second, "
            "the chased node moving is enough to bring the camera back behind it (see "
            "the return delay). Negative: only steering brings it back.",
        .visibility = Visibility::User,
        .defaults = { .value = 1500.0, .minMax = { -1.0, 1e12 } }
    };

    constexpr DoublePropertyInfo ChaseReturnSmoothingInfo = {
        .identifier = "ChaseReturnSmoothing",
        .name = "Chase return smoothing",
        .description = "How slowly the camera swings back behind the node after a "
            "drag, in seconds, like the chase smoothing.",
        .visibility = Visibility::User,
        .defaults = { .value = 1.0, .minMax = { 0.0, 10.0 } }
    };

    // Mouse feel: degrees per pixel dragged, and zoom per wheel step
    constexpr double OrbitPerPixel = 0.3;
    constexpr double TiltPerPixel = 0.25;
    constexpr double ZoomPerStep = 1.15;
    constexpr double MinMouseTilt = -30.0;
    constexpr double MaxMouseTilt = 70.0;
    constexpr double MinMouseZoom = 0.25;
    constexpr double MaxMouseZoom = 10.0;

    // The camera never goes below the plane further than this, or over the top
    constexpr double MinElevation = glm::radians(-10.0);
    constexpr double MaxElevation = glm::radians(88.0);
    // Longer frames than this are a hitch, or a pause: snap rather than ease
    constexpr double MaxEaseStep = 0.5;
    // Swung this far off the node's tail, the camera looks at the node itself rather
    // than ahead of it, so it turns round the node's middle. The change is gradual, and
    // flat near the tail, so small drags there don't shake the view
    constexpr double LookAheadFadeAngle = glm::radians(45.0);

    // An angle's equivalent in [-pi, pi]
    double wrapAngle(double a) {
        return std::remainder(a, glm::two_pi<double>());
    }
} // namespace

namespace openspace {

GameEngineModule::GameEngineModule()
    : OpenSpaceModule(Name)
    , _playerBody(PlayerBodyInfo)
    , _controlsEnabled(ControlsEnabledInfo)
    , _chaseNode(ChaseNodeInfo)
    , _chaseDistance(ChaseDistanceInfo)
    , _chaseHeight(ChaseHeightInfo)
    , _chaseLookAhead(ChaseLookAheadInfo)
    , _chaseRaise(ChaseRaiseInfo)
    , _chaseOrbit(ChaseOrbitInfo)
    , _chaseTilt(ChaseTiltInfo)
    , _chaseZoom(ChaseZoomInfo)
    , _chaseOverhead(ChaseOverheadInfo)
    , _overheadDistance(OverheadDistanceInfo)
    , _overheadElevation(OverheadElevationInfo)
    , _overheadMinDistance(OverheadMinDistanceInfo)
    , _overheadMaxDistance(OverheadMaxDistanceInfo)
    , _chaseSmoothing(ChaseSmoothingInfo)
    , _chaseSnap(ChaseSnapInfo)
    , _chaseMouse(ChaseMouseInfo)
    , _chaseReturnDelay(ChaseReturnDelayInfo)
    , _chaseReturnSpeed(ChaseReturnSpeedInfo)
    , _chaseReturnSmoothing(ChaseReturnSmoothingInfo)
{
    addProperty(_playerBody);
    addProperty(_controlsEnabled);
    addProperty(_chaseNode);
    addProperty(_chaseDistance);
    addProperty(_chaseHeight);
    addProperty(_chaseLookAhead);
    addProperty(_chaseRaise);
    addProperty(_chaseOrbit);
    addProperty(_chaseTilt);
    addProperty(_chaseZoom);
    addProperty(_chaseOverhead);
    addProperty(_overheadDistance);
    addProperty(_overheadElevation);
    addProperty(_overheadMinDistance);
    addProperty(_overheadMaxDistance);
    addProperty(_chaseSmoothing);
    _chaseSnap.onChange([this]() { _chase.snap = true; });
    addProperty(_chaseSnap);
    addProperty(_chaseMouse);
    addProperty(_chaseReturnDelay);
    addProperty(_chaseReturnSpeed);
    addProperty(_chaseReturnSmoothing);
}

std::vector<openspace::Documentation> GameEngineModule::documentations() const {
    return {
        BodyTranslation::Documentation(),
        BodyRotation::Documentation(),
        RenderableScreenMarker::Documentation(),
        RenderableSpaceDust::Documentation()
    };
}

void GameEngineModule::internalInitialize(const Dictionary&) {
    TemplateFactory<Translation>* fTranslation =
        FactoryManager::ref().factory<Translation>();
    fTranslation->registerClass<BodyTranslation>("BodyTranslation");

    TemplateFactory<Rotation>* fRotation = FactoryManager::ref().factory<Rotation>();
    fRotation->registerClass<BodyRotation>("BodyRotation");

    TemplateFactory<Renderable>* fRenderable = FactoryManager::ref().factory<Renderable>();
    fRenderable->registerClass<RenderableScreenMarker>("RenderableScreenMarker");
    fRenderable->registerClass<RenderableSpaceDust>("RenderableSpaceDust");

    // Packed models (.glbpack): RenderableModel's GeometryFile can name one.
    io::ModelReader::ref().addReader(std::make_unique<io::ModelReaderPacked>());

    global::callback::preSync->emplace_back([this]() { applyPlayerControls(); });
    global::callback::postSyncPreDraw->emplace_back([this]() { updateChaseCamera(); });

    // Appended, so the web interface's handlers, which put themselves first, see the
    // mouse before we do: a press or scroll on one of its panels never reaches us. A
    // release reaches every handler, so a drag always ends.
    global::callback::mouseButton->emplace_back(
        [this](MouseButton button, MouseAction action, KeyModifier, IsGuiWindow) {
            return chaseMouseButton(button, action);
        }
    );
    global::callback::mousePosition->emplace_back(
        [this](double x, double y, IsGuiWindow) { chaseMousePosition(x, y); }
    );
    global::callback::mouseScrollWheel->emplace_back(
        [this](double, double y, IsGuiWindow) { return chaseMouseWheel(y); }
    );

    LINFO("GameEngine module initialized");
}

void GameEngineModule::applyPlayerControls() {
    const std::string& id = _playerBody;
    if (id.empty()) {
        return;
    }
    BodyTranslation* body = BodyTranslation::of(sceneGraphNode(id));
    if (!body) {
        return;
    }
    _playerSteering = false;
    if (!_controlsEnabled) {
        body->setControls(false, false, false, false);
        return;
    }
    const KeyboardInputState& keys = global::interactionHandler->keyboardInputState();
    const auto held = [&keys](Key a, Key b) {
        return keys.isKeyPressed(a) || keys.isKeyPressed(b);
    };
    const bool left = held(Key::A, Key::Left);
    const bool right = held(Key::D, Key::Right);
    _playerSteering = left || right;
    body->setControls(held(Key::W, Key::Up), left, right, held(Key::S, Key::Down));
}

bool GameEngineModule::chaseMouseActive() const {
    return _chaseMouse && !_chaseNode.value().empty();
}

bool GameEngineModule::chaseMouseButton(MouseButton button, MouseAction action) {
    if (button != MouseButton::Left && button != MouseButton::Right) {
        return false;
    }
    if (action == MouseAction::Release) {
        if (_drag.active && button == _drag.button) {
            _drag.active = false;
            _drag.idle = 0.0;
        }
        // Let OpenSpace's navigation see releases too, so nothing of its own sticks
        return false;
    }
    if (action != MouseAction::Press || !chaseMouseActive()) {
        return false;
    }
    _drag.active = true;
    _drag.button = button;
    _chase.returning = false;
    // Consumed, so OpenSpace's own navigation doesn't also move
    return true;
}

void GameEngineModule::chaseMousePosition(double x, double y) {
    const double dx = x - _drag.lastX;
    const double dy = y - _drag.lastY;
    _drag.lastX = x;
    _drag.lastY = y;
    if (!_drag.active || !chaseMouseActive()) {
        return;
    }
    // The view follows the hand: drag right and the scene turns right, drag down and
    // the camera rises to look down on the node
    _chaseOrbit = std::remainder(_chaseOrbit.value() - dx * OrbitPerPixel, 360.0);
    _chaseTilt =
        std::clamp(_chaseTilt.value() + dy * TiltPerPixel, MinMouseTilt, MaxMouseTilt);
    _drag.idle = 0.0;
}

bool GameEngineModule::chaseMouseWheel(double delta) {
    if (!chaseMouseActive() || delta == 0.0) {
        return false;
    }
    // Wheel away from you moves in
    _chaseZoom = clampZoom(clampZoom(_chaseZoom.value()) * std::pow(ZoomPerStep, -delta));
    return true;
}

double GameEngineModule::clampZoom(double zoom) const {
    double lo = MinMouseZoom;
    double hi = MaxMouseZoom;
    const double distance = _overheadDistance.value();
    if (_chaseOverhead && distance > 0.0) {
        if (_overheadMinDistance.value() > 0.0) {
            lo = _overheadMinDistance.value() / distance;
        }
        if (_overheadMaxDistance.value() > 0.0) {
            hi = _overheadMaxDistance.value() / distance;
        }
        hi = std::max(lo, hi);
    }
    return std::clamp(zoom, lo, hi);
}

void GameEngineModule::updateChaseCamera() {
    const std::string& id = _chaseNode;
    if (id.empty()) {
        return;
    }
    const SceneGraphNode* node = sceneGraphNode(id);
    Camera* camera = global::navigationHandler->camera();
    if (!node || !camera) {
        return;
    }
    // Runs after this frame's scene update, so the node's position is current and the
    // camera can't fall behind it; only its direction is eased.
    //
    // Everything is worked out on the parent's x-y plane: angles from its +x axis, and
    // elevation above the plane.
    const SceneGraphNode* parent = node->parent();
    const glm::dmat3 frame =
        parent ? parent->worldRotationMatrix() : glm::dmat3(1.0);
    const glm::dvec3 planeX = frame * glm::dvec3(1.0, 0.0, 0.0);
    const glm::dvec3 planeY = frame * glm::dvec3(0.0, 1.0, 0.0);
    const glm::dvec3 planeUp = frame * glm::dvec3(0.0, 0.0, 1.0);

    const glm::dvec3 forward = node->worldRotationMatrix() * glm::dvec3(1.0, 0.0, 0.0);
    const double heading =
        std::atan2(glm::dot(forward, planeY), glm::dot(forward, planeX));

    const double dt = global::windowDelegate->deltaTime();
    const glm::dvec3 local = node->position();
    const double speed =
        dt > 0.0 ? glm::length(local - _chase.lastPosition) / dt : 0.0;
    _chase.lastPosition = local;

    // After a drag, the camera stays put while the node sits still. Steering it, or
    // flying fast for a moment, swings the camera back behind it.
    if (!_drag.active && _chaseReturnDelay.value() >= 0.0 &&
        (_chaseOrbit.value() != 0.0 || _chaseTilt.value() != 0.0))
    {
        _drag.idle += dt;
        const bool steering = _playerSteering && _playerBody.value() == id;
        const bool fast = _chaseReturnSpeed.value() >= 0.0 &&
            speed > _chaseReturnSpeed.value() &&
            _drag.idle >= _chaseReturnDelay.value();
        if (steering || fast) {
            _chaseOrbit = 0.0;
            _chaseTilt = 0.0;
            _chase.returning = true;
        }
    }

    const double orbit = glm::radians(_chaseOrbit.value());
    const double tilt = glm::radians(_chaseTilt.value());
    // Each view keeps to its own limits; the wheel's zoom carries between them
    const double zoom = clampZoom(_chaseZoom.value());
    const double overhead = _chaseOverhead ? 1.0 : 0.0;
    const double lookAheadWanted = _chaseLookAhead.value();
    const double raiseWanted = glm::radians(_chaseRaise.value());

    ChaseState& s = _chase;
    if (s.snap || s.node != node || s.parent != parent || dt > MaxEaseStep) {
        s = {
            .node = node,
            .parent = parent,
            .lastPosition = local,
            .heading = heading,
            .orbit = orbit,
            .tilt = tilt,
            .zoom = zoom,
            .overhead = overhead,
            .lookAhead = lookAheadWanted,
            .raise = raiseWanted,
            .snap = false,
            .returning = false
        };
    }
    else {
        const auto ease = [dt](double smoothing) {
            return smoothing > 0.0 ? 1.0 - std::exp(-dt / smoothing) : 1.0;
        };
        const double k = ease(_chaseSmoothing.value());
        // Swinging back after a drag is gentler than following the node
        const double kBack = s.returning ? ease(_chaseReturnSmoothing.value()) : k;
        s.heading = wrapAngle(s.heading + wrapAngle(heading - s.heading) * k);
        s.orbit = wrapAngle(s.orbit + wrapAngle(orbit - s.orbit) * kBack);
        s.tilt += (tilt - s.tilt) * kBack;
        if (std::abs(orbit - s.orbit) < 1e-4 && std::abs(tilt - s.tilt) < 1e-4) {
            s.returning = false;
        }
        s.zoom += (zoom - s.zoom) * k;
        s.overhead += (overhead - s.overhead) * k;
        s.lookAhead += (lookAheadWanted - s.lookAhead) * k;
        s.raise += (raiseWanted - s.raise) * k;
    }

    // Behind the node, or south of it looking north so +y is at the top of the screen
    const double chaseYaw = s.heading + glm::pi<double>();
    const double overheadYaw = -glm::half_pi<double>();
    const double yaw =
        chaseYaw + wrapAngle(overheadYaw - chaseYaw) * s.overhead + s.orbit;
    const double chaseElevation = std::atan2(_chaseHeight.value(), _chaseDistance.value());
    const double elevation = std::clamp(
        glm::mix(chaseElevation, glm::radians(_overheadElevation.value()), s.overhead) +
            s.tilt,
        MinElevation,
        MaxElevation
    );
    const double chaseRange = std::hypot(_chaseDistance.value(), _chaseHeight.value());
    const double range =
        glm::mix(chaseRange, _overheadDistance.value(), s.overhead) * s.zoom;
    const double offAngle =
        std::min(1.0, std::hypot(s.orbit, s.tilt) / LookAheadFadeAngle);
    const double offTail = offAngle * offAngle * (3.0 - 2.0 * offAngle);
    const double lookAhead = s.lookAhead * (1.0 - s.overhead) * (1.0 - offTail);

    const auto onPlane = [&](double x, double y, double z) {
        return planeX * x + planeY * y + planeUp * z;
    };
    const glm::dvec3 position = node->worldPosition();
    const glm::dvec3 eye = position + onPlane(
        range * std::cos(elevation) * std::cos(yaw),
        range * std::cos(elevation) * std::sin(yaw),
        range * std::sin(elevation)
    );
    const glm::dvec3 target = position + onPlane(
        lookAhead * std::cos(s.heading),
        lookAhead * std::sin(s.heading),
        0.0
    );
    // Tilting the view down raises the node on the screen
    const double raise = s.raise * (1.0 - s.overhead);
    const glm::dvec3 ahead = glm::normalize(target - eye);
    const glm::dvec3 right = glm::normalize(glm::cross(ahead, planeUp));
    const glm::dvec3 up = glm::cross(right, ahead);
    const glm::dvec3 view = ahead * std::cos(raise) - up * std::sin(raise);
    camera->setPose({
        .position = eye,
        .rotation = lookAtQuaternion(eye, eye + view, planeUp)
    });
}

} // namespace openspace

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
#include <modules/gameengine/rendering/renderablespacedust.h>
#include <openspace/camera/camera.h>
#include <openspace/camera/camerapose.h>
#include <openspace/documentation/documentation.h>
#include <openspace/engine/globals.h>
#include <openspace/engine/globalscallbacks.h>
#include <openspace/interaction/interactionhandler.h>
#include <openspace/interaction/keyboardinputstate.h>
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
            "node's x axis, in meters.",
        .visibility = Visibility::User,
        .defaults = { .value = 60.0, .minMax = { -1e9, 1e9 } }
    };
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
{
    addProperty(_playerBody);
    addProperty(_controlsEnabled);
    addProperty(_chaseNode);
    addProperty(_chaseDistance);
    addProperty(_chaseHeight);
    addProperty(_chaseLookAhead);
}

std::vector<openspace::Documentation> GameEngineModule::documentations() const {
    return {
        BodyTranslation::Documentation(),
        BodyRotation::Documentation(),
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
    fRenderable->registerClass<RenderableSpaceDust>("RenderableSpaceDust");

    global::callback::preSync->emplace_back([this]() { applyPlayerControls(); });
    global::callback::postSyncPreDraw->emplace_back([this]() { updateChaseCamera(); });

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
    if (!_controlsEnabled) {
        body->setControls(false, false, false, false);
        return;
    }
    const KeyboardInputState& keys = global::interactionHandler->keyboardInputState();
    const auto held = [&keys](Key a, Key b) {
        return keys.isKeyPressed(a) || keys.isKeyPressed(b);
    };
    body->setControls(
        held(Key::W, Key::Up),
        held(Key::A, Key::Left),
        held(Key::D, Key::Right),
        held(Key::S, Key::Down)
    );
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
    // Runs after this frame's scene update, so the node's pose is current and the
    // camera can't lag behind it
    const glm::dvec3 position = node->worldPosition();
    const glm::dmat3& rotation = node->worldRotationMatrix();
    const glm::dvec3 forward = glm::normalize(rotation * glm::dvec3(1.0, 0.0, 0.0));
    const glm::dvec3 up = glm::normalize(rotation * glm::dvec3(0.0, 0.0, 1.0));

    const glm::dvec3 eye =
        position - forward * _chaseDistance.value() + up * _chaseHeight.value();
    const glm::dvec3 target = position + forward * _chaseLookAhead.value();
    camera->setPose({ .position = eye, .rotation = lookAtQuaternion(eye, target, up) });
}

} // namespace openspace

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

#include <modules/gameengine/rendering/renderablescreenmarker.h>

#include <openspace/camera/camera.h>
#include <openspace/documentation/documentation.h>
#include <openspace/engine/globals.h>
#include <openspace/filesystem/filesystem.h>
#include <openspace/opengl/programobject.h>
#include <openspace/rendering/renderengine.h>
#include <openspace/util/updatestructures.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <optional>

namespace {
    using namespace openspace;

    constexpr Vec3PropertyInfo ColorInfo = {
        .identifier = "Color",
        .name = "Color",
        .description = "Color of the marker.",
        .visibility = Visibility::User,
        .defaults = {
            .value = glm::vec3(1.f, 0.75f, 0.25f),
            .minMax = { glm::vec3(0.f), glm::vec3(1.f) }
        }
    };

    constexpr FloatPropertyInfo SizeInfo = {
        .identifier = "Size",
        .name = "Size",
        .description = "Size of the marker on screen, in pixels.",
        .visibility = Visibility::User,
        .defaults = { .value = 16.f, .minMax = { 2.f, 200.f } }
    };

    constexpr FloatPropertyInfo MarginInfo = {
        .identifier = "Margin",
        .name = "Margin",
        .description = "How far in from the edge of the screen the pointer sits while "
            "the node is off screen, in pixels.",
        .visibility = Visibility::User,
        .defaults = { .value = 48.f, .minMax = { 0.f, 1000.f } }
    };

    constexpr DoublePropertyInfo MinDistanceInfo = {
        .identifier = "MinDistance",
        .name = "Minimum distance",
        .description = "The marker hides while the camera is closer to the node than "
            "this, in meters, when the node itself is easy to see.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.0, .minMax = { 0.0, 1e12 } }
    };

    // Shows where its node is with a marker drawn over everything else: a diamond
    // around the node when it is on screen, and a triangle at the edge of the screen
    // pointing towards it when it is not. For games, to point the player at places to
    // go. See the GameEngine module.
    struct [[codegen::Dictionary(RenderableScreenMarker)]] Parameters {
        std::optional<glm::vec3> color [[codegen::Info(ColorInfo), codegen::color()]];
        std::optional<float> size [[codegen::Info(SizeInfo)]];
        std::optional<float> margin [[codegen::Info(MarginInfo)]];
        std::optional<double> minDistance [[codegen::Info(MinDistanceInfo)]];
    };
} // namespace
#include "renderablescreenmarker_codegen.cpp"

namespace openspace {

Documentation RenderableScreenMarker::Documentation() {
    return codegen::doc<Parameters>(
        "gameengine_renderable_screenmarker",
        Renderable::Documentation()
    );
}

RenderableScreenMarker::RenderableScreenMarker(const Dictionary& dictionary)
    : Renderable(dictionary)
    , _color(ColorInfo)
    , _size(SizeInfo)
    , _margin(MarginInfo)
    , _minDistance(MinDistanceInfo)
{
    const Parameters p = codegen::bake<Parameters>(dictionary);

    addProperty(Fadeable::_opacity);

    _color = p.color.value_or(_color);
    _color.setViewOption(Property::ViewOptions::Color);
    addProperty(_color);
    _size = p.size.value_or(_size);
    addProperty(_size);
    _margin = p.margin.value_or(_margin);
    addProperty(_margin);
    _minDistance = p.minDistance.value_or(_minDistance);
    addProperty(_minDistance);

    setRenderBin(RenderBin::Overlay);
}

void RenderableScreenMarker::initializeGL() {
    _program = global::renderEngine->buildRenderProgram(
        "ScreenMarker",
        absPath("${MODULE_GAMEENGINE}/shaders/screenmarker_vs.glsl"),
        absPath("${MODULE_GAMEENGINE}/shaders/screenmarker_fs.glsl")
    ).release();

    // Up to four corners, rewritten every frame
    glCreateBuffers(1, &_vbo);
    glNamedBufferStorage(_vbo, 4 * 2 * sizeof(float), nullptr, GL_DYNAMIC_STORAGE_BIT);
    glCreateVertexArrays(1, &_vao);
    glVertexArrayVertexBuffer(_vao, 0, _vbo, 0, 2 * sizeof(float));
    glEnableVertexArrayAttrib(_vao, 0);
    glVertexArrayAttribFormat(_vao, 0, 2, GL_FLOAT, GL_FALSE, 0);
    glVertexArrayAttribBinding(_vao, 0, 0);
}

void RenderableScreenMarker::deinitializeGL() {
    glDeleteVertexArrays(1, &_vao);
    glDeleteBuffers(1, &_vbo);
    _vao = 0;
    _vbo = 0;
    if (_program) {
        global::renderEngine->removeRenderProgram(_program);
        _program = nullptr;
    }
}

void RenderableScreenMarker::render(const RenderData& data, RendererTasks&) {
    // The node's origin relative to the camera, which keeps it precise however far
    // both are from the scene's origin
    const glm::dmat4 modelView = calcModelViewTransform(data, calcModelTransform(data));
    const glm::dvec4 view = modelView * glm::dvec4(0.0, 0.0, 0.0, 1.0);
    // In world space: the view transform's units aren't meters
    const double distance =
        glm::length(data.modelTransform.translation - data.camera.eyePosition());
    if (distance < _minDistance) {
        return;
    }
    const glm::dvec4 clip = glm::dmat4(data.camera.projectionMatrix()) * view;
    const glm::dvec2 halfScreen =
        glm::dvec2(global::renderEngine->renderingResolution()) / 2.0;

    // In pixels from the centre of the screen. Dividing by the size of w rather than w
    // keeps the direction right for things behind the camera too, where w is negative
    // and dividing by it would turn them round.
    const bool behind = clip.w <= 0.0;
    const glm::dvec2 pixel = glm::dvec2(clip) / std::abs(clip.w) * halfScreen;
    const glm::dvec2 inner = glm::max(halfScreen - static_cast<double>(_margin), 1.0);
    const bool onScreen =
        !behind && std::abs(pixel.x) <= halfScreen.x && std::abs(pixel.y) <= halfScreen.y;

    const double size = _size;
    std::array<glm::vec2, 4> corners;
    int count = 0;
    GLenum mode = GL_LINE_LOOP;
    if (onScreen) {
        // A diamond around the node
        const std::array<glm::dvec2, 4> diamond = {
            glm::dvec2(0.0, size), glm::dvec2(size, 0.0),
            glm::dvec2(0.0, -size), glm::dvec2(-size, 0.0)
        };
        for (const glm::dvec2& d : diamond) {
            corners[count++] = glm::vec2((pixel + d) / halfScreen);
        }
    }
    else {
        // A triangle on the edge of the screen pointing at the node
        glm::dvec2 dir = glm::length(pixel) > 1e-6 ?
            glm::normalize(pixel) :
            glm::dvec2(0.0, -1.0);
        const double reach = std::min(
            dir.x != 0.0 ? inner.x / std::abs(dir.x) : 1e30,
            dir.y != 0.0 ? inner.y / std::abs(dir.y) : 1e30
        );
        const glm::dvec2 tip = dir * reach;
        const glm::dvec2 side = glm::dvec2(-dir.y, dir.x);
        const glm::dvec2 base = tip - dir * size * 1.6;
        corners[count++] = glm::vec2(tip / halfScreen);
        corners[count++] = glm::vec2((base + side * size * 0.8) / halfScreen);
        corners[count++] = glm::vec2((base - side * size * 0.8) / halfScreen);
        mode = GL_TRIANGLES;
    }
    glNamedBufferSubData(_vbo, 0, count * sizeof(glm::vec2), corners.data());

    _program->activate();
    _program->setUniform("color", _color);
    _program->setUniform("opacity", opacity());

    // Whatever state earlier renderables left: a marker is flat on the screen, faces
    // either way, and is never hidden by anything in the scene
    const GLboolean wasCulling = glIsEnabled(GL_CULL_FACE);
    glDisable(GL_CULL_FACE);
    glEnablei(GL_BLEND, 0);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    glDisable(GL_DEPTH_TEST);
    glDepthMask(GL_FALSE);
    glLineWidth(2.f);

    glBindVertexArray(_vao);
    glDrawArrays(mode, 0, count);
    if (mode == GL_TRIANGLES) {
        // An outline too, so its edge stays crisp
        glDrawArrays(GL_LINE_LOOP, 0, count);
    }
    glBindVertexArray(0);

    glLineWidth(1.f);
    glDepthMask(GL_TRUE);
    glEnable(GL_DEPTH_TEST);
    if (wasCulling) {
        glEnable(GL_CULL_FACE);
    }
    _program->deactivate();
}

} // namespace openspace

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

#include <modules/gameengine/rendering/renderablespacedust.h>

#include <openspace/camera/camera.h>
#include <openspace/documentation/documentation.h>
#include <openspace/engine/globals.h>
#include <openspace/filesystem/filesystem.h>
#include <openspace/opengl/programobject.h>
#include <openspace/rendering/renderengine.h>
#include <openspace/util/updatestructures.h>
#include <algorithm>
#include <cmath>
#include <optional>
#include <random>
#include <vector>

namespace {
    using namespace openspace;

    constexpr DoublePropertyInfo BoxSizeInfo = {
        .identifier = "BoxSize",
        .name = "Box size",
        .description = "Edge length of the box around the camera that the specks fill, "
            "in meters. Specks fade out towards its edges.",
        .visibility = Visibility::User,
        .defaults = { .value = 2000.0, .minMax = { 1.0, 1e12 } }
    };

    constexpr FloatPropertyInfo PointSizeInfo = {
        .identifier = "PointSize",
        .name = "Point size",
        .description = "Size of each speck on screen, in pixels.",
        .visibility = Visibility::User,
        .defaults = { .value = 2.f, .minMax = { 0.5f, 32.f } }
    };

    constexpr FloatPropertyInfo StreakTimeInfo = {
        .identifier = "StreakTime",
        .name = "Streak time",
        .description = "How long a streak each speck leaves when the camera moves: the "
            "distance travelled in this many seconds. 0 turns streaks off.",
        .visibility = Visibility::User,
        .defaults = { .value = 0.04f, .minMax = { 0.f, 1.f } }
    };

    constexpr Vec3PropertyInfo ColorInfo = {
        .identifier = "Color",
        .name = "Color",
        .description = "Color of the specks.",
        .visibility = Visibility::User,
        .defaults = {
            .value = glm::vec3(0.75f, 0.8f, 0.9f),
            .minMax = { glm::vec3(0.f), glm::vec3(1.f) }
        }
    };

    // A field of faint specks around the camera, fixed in the frame of the node this is
    // attached to, so that moving through that frame streams them past. For games, to
    // show speed in open space. See the GameEngine module.
    struct [[codegen::Dictionary(RenderableSpaceDust)]] Parameters {
        // The number of specks in the field. Set when the renderable is created.
        std::optional<int> count [[codegen::greater(0)]];
        std::optional<double> boxSize [[codegen::Info(BoxSizeInfo)]];
        std::optional<float> pointSize [[codegen::Info(PointSizeInfo)]];
        std::optional<float> streakTime [[codegen::Info(StreakTimeInfo)]];
        std::optional<glm::vec3> color [[codegen::Info(ColorInfo), codegen::color()]];
    };
} // namespace
#include "renderablespacedust_codegen.cpp"

namespace openspace {

Documentation RenderableSpaceDust::Documentation() {
    return codegen::doc<Parameters>(
        "gameengine_renderable_spacedust",
        Renderable::Documentation()
    );
}

RenderableSpaceDust::RenderableSpaceDust(const Dictionary& dictionary)
    : Renderable(dictionary)
    , _boxSize(BoxSizeInfo)
    , _pointSize(PointSizeInfo)
    , _streakTime(StreakTimeInfo)
    , _color(ColorInfo)
{
    const Parameters p = codegen::bake<Parameters>(dictionary);

    addProperty(Fadeable::_opacity);

    _count = p.count.value_or(_count);
    _boxSize = p.boxSize.value_or(_boxSize);
    addProperty(_boxSize);
    _pointSize = p.pointSize.value_or(_pointSize);
    addProperty(_pointSize);
    _streakTime = p.streakTime.value_or(_streakTime);
    addProperty(_streakTime);
    _color = p.color.value_or(_color);
    _color.setViewOption(Property::ViewOptions::Color);
    addProperty(_color);

    setRenderBin(RenderBin::PostDeferredTransparent);
}

void RenderableSpaceDust::initializeGL() {
    _program = global::renderEngine->buildRenderProgram(
        "SpaceDust",
        absPath("${MODULE_GAMEENGINE}/shaders/spacedust_vs.glsl"),
        absPath("${MODULE_GAMEENGINE}/shaders/spacedust_fs.glsl")
    ).release();

    // Each speck's place in the box as a fraction of the box size, fixed for the life
    // of the renderable. A fixed seed keeps the field the same from run to run.
    std::mt19937 rng(1337);
    std::uniform_real_distribution<float> unit(0.f, 1.f);
    std::vector<float> points;
    points.reserve(static_cast<size_t>(_count) * 3);
    for (int i = 0; i < _count * 3; i++) {
        points.push_back(unit(rng));
    }

    glCreateBuffers(1, &_vbo);
    glNamedBufferStorage(
        _vbo,
        points.size() * sizeof(float),
        points.data(),
        GL_NONE_BIT
    );
    glCreateVertexArrays(1, &_vao);
    glVertexArrayVertexBuffer(_vao, 0, _vbo, 0, 3 * sizeof(float));
    glEnableVertexArrayAttrib(_vao, 0);
    glVertexArrayAttribFormat(_vao, 0, 3, GL_FLOAT, GL_FALSE, 0);
    glVertexArrayAttribBinding(_vao, 0, 0);
    // One speck per instance, drawn as a point or as the two ends of a streak
    glVertexArrayBindingDivisor(_vao, 0, 1);
}

void RenderableSpaceDust::deinitializeGL() {
    glDeleteVertexArrays(1, &_vao);
    glDeleteBuffers(1, &_vbo);
    _vao = 0;
    _vbo = 0;
    if (_program) {
        global::renderEngine->removeRenderProgram(_program);
        _program = nullptr;
    }
}

void RenderableSpaceDust::updateVelocity(const glm::dvec3& cameraModel) {
    const std::chrono::steady_clock::time_point now = std::chrono::steady_clock::now();
    const double dt = std::chrono::duration<double>(now - _lastTime).count();
    // Rendering can happen more than once per frame, for example in stereo
    if (dt < 0.001) {
        return;
    }
    const glm::dvec3 moved = cameraModel - _lastCamera;
    _lastCamera = cameraModel;
    _lastTime = now;
    // A jump to somewhere else is not movement
    if (dt > 0.5 || glm::length(moved) > _boxSize) {
        _velocity = glm::dvec3(0.0);
        return;
    }
    // Smoothed, so uneven frame times don't make the streaks flicker
    _velocity = glm::mix(_velocity, moved / dt, std::min(1.0, dt * 10.0));
}

void RenderableSpaceDust::render(const RenderData& data, RendererTasks&) {
    const glm::dmat4 model = calcModelTransform(data);
    const glm::dmat4 modelView = calcModelViewTransform(data, model);

    // The camera in this node's frame. Only its position modulo the box size reaches
    // the GPU, so the field stays precise however far the node is from the origin.
    const glm::dvec3 cameraModel =
        glm::dvec3(glm::inverse(model) * glm::dvec4(data.camera.eyePosition(), 1.0));
    const double box = _boxSize;
    const glm::dvec3 cameraInBox = cameraModel - box * glm::floor(cameraModel / box);

    updateVelocity(cameraModel);
    glm::dvec3 streak = _velocity * static_cast<double>(_streakTime);
    const double longest = box / 6.0;
    if (glm::length(streak) > longest) {
        streak = glm::normalize(streak) * longest;
    }

    _program->activate();
    // Only the rotation part of the model-view transform: positions are sent relative
    // to the camera
    _program->setUniform("modelViewRotation", glm::mat3(modelView));
    _program->setUniform("projectionTransform", data.camera.projectionMatrix());
    _program->setUniform("cameraInBox", glm::vec3(cameraInBox));
    _program->setUniform("boxSize", static_cast<float>(box));
    _program->setUniform("pointSize", _pointSize);
    _program->setUniform("color", _color);
    _program->setUniform("opacity", opacity());
    _program->setUniform("streak", glm::vec3(streak));

    glEnable(GL_PROGRAM_POINT_SIZE);
    glEnablei(GL_BLEND, 0);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE);
    glDepthMask(GL_FALSE);

    glBindVertexArray(_vao);
    _program->setUniform("isStreak", false);
    glDrawArraysInstanced(GL_POINTS, 0, 1, _count);
    if (glm::length(streak) > 0.1) {
        _program->setUniform("isStreak", true);
        glLineWidth(1.5f);
        glDrawArraysInstanced(GL_LINES, 0, 2, _count);
        glLineWidth(1.f);
    }
    glBindVertexArray(0);

    glDepthMask(GL_TRUE);
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    _program->deactivate();
}

} // namespace openspace

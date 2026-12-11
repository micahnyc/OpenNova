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

#ifndef __OPENSPACE_MODULE_GAMEENGINE___RENDERABLESPACEDUST___H__
#define __OPENSPACE_MODULE_GAMEENGINE___RENDERABLESPACEDUST___H__

#include <openspace/rendering/renderable.h>

#include <openspace/properties/scalar/doubleproperty.h>
#include <openspace/properties/scalar/floatproperty.h>
#include <openspace/properties/vector/vec3property.h>
#include <openspace/opengl/gl.h>
#include <chrono>

namespace openspace {

namespace opengl { class ProgramObject; }

/**
 * A field of faint specks that surrounds the camera wherever it goes, fixed in the
 * frame of the node it is attached to. Moving through that frame streams the specks
 * past, stretched into streaks along the direction of travel, which shows speed and
 * direction when nothing else is close by. The field never runs out: each speck wraps around inside a box centred on the camera.
 */
class RenderableSpaceDust : public Renderable {
public:
    explicit RenderableSpaceDust(const Dictionary& dictionary);
    ~RenderableSpaceDust() override = default;

    void initializeGL() override;
    void deinitializeGL() override;

    void render(const RenderData& data, RendererTasks& rendererTask) override;

    static openspace::Documentation Documentation();

private:
    /// Keeps track of how fast the camera moves through the node's frame
    void updateVelocity(const glm::dvec3& cameraModel);

    int _count = 4000;
    DoubleProperty _boxSize;
    FloatProperty _pointSize;
    FloatProperty _streakTime;
    Vec3Property _color;

    opengl::ProgramObject* _program = nullptr;
    GLuint _vao = 0;
    GLuint _vbo = 0;

    /// The camera's velocity in the node's frame, in meters per second
    glm::dvec3 _velocity = glm::dvec3(0.0);
    glm::dvec3 _lastCamera = glm::dvec3(0.0);
    std::chrono::steady_clock::time_point _lastTime;
};

} // namespace openspace

#endif // __OPENSPACE_MODULE_GAMEENGINE___RENDERABLESPACEDUST___H__

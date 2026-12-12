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

#ifndef __OPENSPACE_MODULE_GAMEENGINE___RENDERABLESCREENMARKER___H__
#define __OPENSPACE_MODULE_GAMEENGINE___RENDERABLESCREENMARKER___H__

#include <openspace/rendering/renderable.h>

#include <openspace/properties/scalar/doubleproperty.h>
#include <openspace/properties/scalar/floatproperty.h>
#include <openspace/properties/vector/vec3property.h>
#include <openspace/opengl/gl.h>

namespace openspace {

namespace opengl { class ProgramObject; }

/**
 * A marker drawn over everything else that shows where its node is: a diamond around
 * the node when it is on screen, and a triangle at the edge of the screen pointing
 * towards it when it is not. Its size on screen is fixed in pixels, so it can be seen
 * however far away the node is. For games, to point the player at places to go.
 */
class RenderableScreenMarker : public Renderable {
public:
    explicit RenderableScreenMarker(const Dictionary& dictionary);
    ~RenderableScreenMarker() override = default;

    void initializeGL() override;
    void deinitializeGL() override;

    void render(const RenderData& data, RendererTasks& rendererTask) override;

    static openspace::Documentation Documentation();

private:
    Vec3Property _color;
    FloatProperty _size;
    FloatProperty _margin;
    DoubleProperty _minDistance;

    opengl::ProgramObject* _program = nullptr;
    GLuint _vao = 0;
    GLuint _vbo = 0;
};

} // namespace openspace

#endif // __OPENSPACE_MODULE_GAMEENGINE___RENDERABLESCREENMARKER___H__

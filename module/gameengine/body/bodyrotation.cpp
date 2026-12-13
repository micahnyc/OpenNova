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

#include <modules/gameengine/body/bodyrotation.h>

#include <modules/gameengine/body/bodytranslation.h>
#include <openspace/documentation/documentation.h>
#include <openspace/query/query.h>
#include <openspace/util/updatestructures.h>
#include <glm/gtc/matrix_transform.hpp>
#include <cmath>

namespace {
    // Faces the node toward the heading of the BodyTranslation on the same node, turning
    // about the parent's z axis. See the GameEngine module.
    struct [[codegen::Dictionary(BodyRotation)]] Parameters {
        // Identifier of the scene graph node whose BodyTranslation sets the heading.
        // Without it, the BodyTranslation on this node.
        std::optional<std::string> body [[codegen::identifier()]];

        // Turns by minus the heading, undoing the turn of a parent that faces the same
        // body's heading.
        std::optional<bool> inverse;
    };
} // namespace
#include "bodyrotation_codegen.cpp"

namespace openspace {

Documentation BodyRotation::Documentation() {
    return codegen::doc<Parameters>("gameengine_rotation_body", Rotation::Documentation());
}

BodyRotation::BodyRotation(const Dictionary& dictionary)
    : Rotation(dictionary)
{
    const Parameters p = codegen::bake<Parameters>(dictionary);
    _body = p.body.value_or("");
    _inverse = p.inverse.value_or(false);
}

void BodyRotation::setOwnerNode(SceneGraphNode* node) {
    _owner = node;
}

glm::dmat3 BodyRotation::matrix(const UpdateData&) const {
    // Looked up every frame: the body's node can be removed and added again.
    const SceneGraphNode* node = _body.empty() ? _owner : sceneGraphNode(_body);
    const BodyTranslation* body = BodyTranslation::of(node);
    if (!body) {
        return glm::dmat3(1.0);
    }
    const double h = _inverse ? -body->heading() : body->heading();
    const double c = std::cos(h);
    const double s = std::sin(h);
    // Column-major: rotation by h about z
    return glm::dmat3(
        c,   s,   0.0,
        -s,  c,   0.0,
        0.0, 0.0, 1.0
    );
}

} // namespace openspace

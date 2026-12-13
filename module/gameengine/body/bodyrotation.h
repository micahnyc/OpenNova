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

#ifndef __OPENSPACE_MODULE_GAMEENGINE___BODYROTATION___H__
#define __OPENSPACE_MODULE_GAMEENGINE___BODYROTATION___H__

#include <openspace/scene/rotation.h>

#include <string>

namespace openspace {

class SceneGraphNode;

/**
 * Turns a node about its parent's z axis to face the heading of the BodyTranslation on
 * the same node, so a model with its nose along +x points where the body is heading.
 *
 * With `Body`, it follows the BodyTranslation on that node instead. With `Inverse`, it
 * turns the other way: on a child of a node turned by a BodyRotation, that undoes the
 * parent's turn, so the child moves with the body but keeps its grandparent's axes.
 */
class BodyRotation : public Rotation {
public:
    explicit BodyRotation(const Dictionary& dictionary);

    void setOwnerNode(SceneGraphNode* node) override;
    glm::dmat3 matrix(const UpdateData& data) const override;

    static openspace::Documentation Documentation();

private:
    SceneGraphNode* _owner = nullptr;
    /** Identifier of the node with the BodyTranslation; empty for the owner. */
    std::string _body;
    bool _inverse = false;
};

} // namespace openspace

#endif // __OPENSPACE_MODULE_GAMEENGINE___BODYROTATION___H__

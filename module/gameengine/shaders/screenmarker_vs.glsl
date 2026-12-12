// GameEngine module for OpenSpace. Copyright (c) 2026 OpenNova contributors.
// SPDX-License-Identifier: MIT

#version 460 core

// Already on screen, in normalized device coordinates
layout(location = 0) in vec2 in_position;

out float vs_depth;

void main() {
  gl_Position = vec4(in_position, 0.0, 1.0);
  vs_depth = gl_Position.w;
}

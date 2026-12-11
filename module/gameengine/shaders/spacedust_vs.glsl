// GameEngine module for OpenSpace. Copyright (c) 2026 OpenNova contributors.
// SPDX-License-Identifier: MIT

#version 460 core

#include "powerscaling/powerscalingmath.glsl"

// Each speck's place in the box, as fractions of the box size
layout(location = 0) in vec3 in_unitPosition;

out float vs_fade;
out float vs_depth;

uniform mat3 modelViewRotation;
uniform mat4 projectionTransform;
// The camera's position within the repeating box, in meters
uniform vec3 cameraInBox;
uniform float boxSize;
uniform float pointSize;
// How far the camera moves while a speck streaks, in the node's frame, in meters
uniform vec3 streak;
uniform bool isStreak;

void main() {
  // Wrap the speck into the box centred on the camera: positions relative to the camera,
  // in the node's frame, each component in [-boxSize/2, boxSize/2)
  vec3 relative = mod(in_unitPosition * boxSize - cameraInBox + 0.5 * boxSize, boxSize)
    - 0.5 * boxSize;

  // Fade out towards the edge of the box so specks don't pop in and out
  float d = length(relative) / (0.5 * boxSize);
  vs_fade = clamp(1.0 - d * d, 0.0, 1.0);

  if (isStreak && gl_VertexID == 1) {
    // The far end: ahead of the speck, where the camera sees it coming from
    relative += streak;
    vs_fade = 0.0;
  }

  vec4 positionViewSpace = vec4(modelViewRotation * relative, 1.0);
  gl_Position = z_normalization(projectionTransform * positionViewSpace);
  vs_depth = gl_Position.w;
  gl_PointSize = pointSize;
}

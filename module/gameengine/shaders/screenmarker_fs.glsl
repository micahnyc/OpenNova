// GameEngine module for OpenSpace. Copyright (c) 2026 OpenNova contributors.
// SPDX-License-Identifier: MIT

#include "fragment.glsl"

in float vs_depth;

uniform vec3 color;
uniform float opacity;

Fragment getFragment() {
  Fragment frag;
  frag.color = vec4(color, opacity);
  frag.depth = vs_depth;
  frag.gPosition = vec4(0.0);
  frag.gNormal = vec4(0.0, 0.0, 0.0, 1.0);
  return frag;
}

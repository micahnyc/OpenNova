// GameEngine module for OpenSpace. Copyright (c) 2026 OpenNova contributors.
// SPDX-License-Identifier: MIT

#include "fragment.glsl"

in float vs_fade;
in float vs_depth;

uniform vec3 color;
uniform float opacity;
uniform bool isStreak;

Fragment getFragment() {
  // Round, soft specks
  vec2 c = gl_PointCoord - vec2(0.5);
  float r = isStreak ? 0.0 : dot(c, c) * 4.0;
  if (r > 1.0) {
    discard;
  }

  Fragment frag;
  frag.color = vec4(color, opacity * vs_fade * (1.0 - r));
  frag.depth = vs_depth;
  frag.gPosition = vec4(0.0);
  frag.gNormal = vec4(0.0, 0.0, 0.0, 1.0);
  frag.blend = BlendModeAdditive;
  return frag;
}

// A plastered wall with a carved ganch mehrob behind the wheel: a pointed
// arch niche filled with an eight-point girih lattice and framed by a carved
// ribbon. Outside the niche the plaster is plain, so text set on it reads.
// The carving is a height field; its normal comes from finite differences,
// so grooves catch the raking lamp on one side and fall into shadow on the
// other as the lamp follows the visitor's hand.
uniform vec3 uLight;        // world position of the raking lamp
uniform vec3 uGanch;
uniform vec3 uGanchShade;
uniform vec3 uKilnColor;
uniform float uKiln;        // 0..1, warm glow while the piece fires
uniform vec3 uPot;          // world position of the vessel's centre
uniform float uPotHeight;   // grows as the clay is pulled up
uniform float uDensity;
uniform vec4 uPanel;        // arch: centre x, springline y, half width, unused

varying vec3 vPos;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float groove(float d, float w) {
  return 1.0 - smoothstep(0.0, w, abs(d));
}

// Signed distance to a pointed (ravoq) arch: straight jambs below the
// springline, two intersecting circles above it.
float archSdf(vec2 p) {
  vec2 q = vec2(abs(p.x - uPanel.x), p.y - uPanel.y);
  float w = uPanel.z;
  if (q.y < 0.0) return q.x - w;
  float c = 0.6 * w;
  return length(q - vec2(-c, 0.0)) - (w + c);
}

// Girih lattice: 1 on the face, dropping into the carved lines.
float lattice(vec2 p) {
  vec2 q = fract(p * uDensity) - 0.5;
  float r = length(q);
  float a = atan(q.y, q.x);
  float star = r - (0.30 + 0.065 * cos(8.0 * a));
  float ring = r - 0.12;
  float strap = min(abs(q.x + q.y), abs(q.x - q.y)) * 0.7071;
  float frame = 0.5 - max(abs(q.x), abs(q.y));
  float g = groove(star, 0.022);
  g = max(g, groove(ring, 0.018) * 0.8);
  g = max(g, groove(strap, 0.014) * step(0.36, r));
  g = max(g, groove(frame, 0.012) * 0.6);
  float inside = 1.0 - smoothstep(-0.01, 0.01, star);
  return 1.0 - g * 0.9 - inside * 0.18 * step(0.13, r);
}

// Height of the whole wall at p.
float height(vec2 p) {
  float d = archSdf(p);
  float inNiche = 1.0 - smoothstep(-0.005, 0.005, d);
  // Carved ribbon frame just outside the niche: two lines and a bead row
  float ribbon = groove(d - 0.06, 0.012) + groove(d - 0.2, 0.012);
  float along = atan(p.y - uPanel.y + 3.0, p.x - uPanel.x) * 60.0;
  float beads = step(0.06, d) * step(d, 0.2) * smoothstep(0.55, 0.75, abs(fract(along) - 0.5) * 2.0) * 0.35;
  float h = 1.0 - min(ribbon, 1.0) * 0.8 - beads;
  // The niche is recessed and carved
  h = mix(h, lattice(p) - 0.25, inNiche);
  return h;
}

void main() {
  vec2 p = vPos.xy;
  float e = 0.0035;
  float h = height(p);
  float hx = height(p + vec2(e, 0.0));
  float hy = height(p + vec2(0.0, e));
  vec3 N = normalize(vec3((h - hx) / e * 0.03, (h - hy) / e * 0.03, 1.0));

  vec3 toL = uLight - vPos;
  float dist = length(toL);
  vec3 L = toL / dist;
  float diff = max(dot(N, L), 0.0);
  float pool = 1.0 / (1.0 + dist * dist * 0.11);

  float d = archSdf(p);
  float inNiche = 1.0 - smoothstep(-0.005, 0.005, d);
  // Soft occlusion inside the niche, deepest near its edge
  float ao = mix(1.0, 0.78 + 0.22 * smoothstep(-0.5, -0.05, -abs(d)) , inNiche);

  float grain = (hash(floor(p * 900.0)) - 0.5) * 0.03;
  vec3 base = mix(uGanchShade, uGanch, 0.45 + 0.55 * clamp(h, 0.0, 1.0)) + grain;
  // Mostly ambient so the plaster stays white; the lamp only rakes the relief.
  vec3 col = base * (0.97 + 0.18 * diff * pool) * ao;
  col = min(col, vec3(1.0));

  // The vessel's shadow on the wall, cast away from the lamp
  vec2 sc = uPot.xy + (uPot.xy - uLight.xy) * 0.22;
  vec2 sd = (p - sc) / vec2(0.75, 0.55 + uPotHeight * 0.45);
  col *= 1.0 - 0.1 * (1.0 - smoothstep(0.2, 1.0, length(sd)));

  // Kiln: the room dims and the heat washes the plaster around the piece
  float glow = 1.0 - smoothstep(0.0, 3.4, length(p - uPot.xy));
  col *= 1.0 - 0.55 * uKiln;
  col += uKilnColor * vec3(1.0, 0.55, 0.3) * glow * glow * uKiln * 1.1;

  vec2 v = vUv - 0.5;
  col *= 1.0 - dot(v, v) * 0.03;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}

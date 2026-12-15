/* ─────────────────────────────────────────────────────────────
   The ko'za's material: three's MeshStandardMaterial (so it gets real
   image-based reflections and lights) with the throw, the glaze and the
   kiln injected through onBeforeCompile.

   Raw glaze is chalky and pale; only the kiln turns it into glossy cobalt
   glass. uFired drives that change, so the firing is visible as a material
   change and not only as a glow.

   Reflections come from the shared procedural room in ./glsl.js.
   ───────────────────────────────────────────────────────────── */
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import { FAKE_ENV, MORPH_HEAD, MORPH_NORMAL } from './glsl';

const PATTERN = /* glsl */ `
uniform float uGlaze;
uniform float uFired;
uniform float uDry;
uniform float uKiln;
uniform float uTime;
uniform float uHeight;
uniform vec3 uClay;
uniform vec3 uLojuvard;
uniform vec3 uFiruza;
uniform vec3 uGanch;
uniform vec3 uKilnColor;
varying vec2 vLUv;
varying float vH;
float gGlazed;

const float CX_TAU = 6.28318530718;

float cxBand(float h, float a, float b) { return step(a, h) * step(h, b); }

// Eight-point star (the girih "yulduz") in a unit cell, antialiased.
float cxYulduz(vec2 p) {
  float a = atan(p.y, p.x);
  float r = length(p);
  float edge = 0.27 + 0.07 * cos(8.0 * a);
  float w = fwidth(r - edge);
  return 1.0 - smoothstep(-w, w, r - edge);
}

vec3 cxGlazeColor(float h) {
  vec3 col = uLojuvard;
  float beltA = 0.30, beltB = 0.58;
  if (cxBand(h, beltA, beltB) > 0.5) {
    vec2 p = fract(vec2(vLUv.x * 10.0, (h - beltA) / (beltB - beltA))) - 0.5;
    col = mix(uGanch, uLojuvard, cxYulduz(p));
    col = mix(col, uFiruza, 1.0 - smoothstep(0.07, 0.09, length(p)));
  }
  float lines = cxBand(h, beltA - 0.018, beltA - 0.006) + cxBand(h, beltB + 0.006, beltB + 0.018);
  col = mix(col, uGanch, lines);
  if (cxBand(h, 0.70, 0.79) > 0.5) {
    float s = fract(vLUv.x * 28.0 + sin(h * 70.0) * 0.08);
    col = mix(uFiruza, uGanch, smoothstep(0.42, 0.5, s) - smoothstep(0.82, 0.9, s));
  }
  return mix(col, uGanch, smoothstep(0.955, 0.97, h));
}
`;

export function createVesselMaterial({ height, palette }) {
  const uniforms = {
    uMorph: { value: 0 },
    uWet: { value: 0 },
    uGlaze: { value: 0 },
    uFired: { value: 0 },
    uDry: { value: 0 },
    uKiln: { value: 0 },
    uTime: { value: 0 },
    uHeight: { value: height },
    uClay: { value: new Color(palette.clay) },
    uLojuvard: { value: new Color(palette.lojuvard) },
    uFiruza: { value: new Color(palette.firuza) },
    uGanch: { value: new Color(palette.ganch) },
    uKilnColor: { value: new Color(palette.kiln) },
  };

  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, side: DoubleSide });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
${MORPH_HEAD}
uniform float uWet;
uniform float uTime;
varying vec2 vLUv;
varying float vH;`)
      .replace('#include <beginnormal_vertex>', MORPH_NORMAL)
      .replace('#include <begin_vertex>', `
vec3 transformed = mix(position, aTarget, uMorph);
// Ridges under the potter's fingers while the clay is being pulled
transformed.xz *= 1.0 + sin(transformed.y * 26.0 - uTime * 7.0) * 0.02 * uWet;
vLUv = uv;
vH = transformed.y;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PATTERN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float h = clamp(vH / uHeight, 0.0, 1.0);
// Glaze is poured from the rim and runs down, leaving drips at its edge;
// the foot stays bare, as on pieces that stood in the kiln.
float drips = pow(abs(sin(vLUv.x * CX_TAU * 7.0 + 1.3)), 10.0) * 0.09 + pow(abs(sin(vLUv.x * CX_TAU * 3.0)), 6.0) * 0.04;
float edge = 1.04 - uGlaze * 1.12 - drips * uGlaze;
gGlazed = smoothstep(edge - 0.015, edge + 0.015, h) * step(0.075, h);
vec3 clay = uClay * mix(1.0, 1.18, uDry) * (1.0 + 0.05 * sin(vH * 95.0));
vec3 glaze = gl_FrontFacing ? cxGlazeColor(h) : uLojuvard * 0.75;
// Unfired glaze is a pale, powdery coat
glaze = mix(mix(glaze, uGanch, 0.5), glaze, uFired);
diffuseColor.rgb = mix(clay, glaze, gGlazed);
// In the kiln the body goes dark and the heat shows through it
diffuseColor.rgb *= 1.0 - 0.8 * uKiln;`)
      .replace('#include <roughnessmap_fragment>', `
float roughnessFactor = mix(mix(0.32, 0.88, uDry), mix(0.82, 0.06, uFired), gGlazed);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float flicker = 0.8 + 0.2 * sin(vH * 24.0 + uTime * 5.0) * sin(vLUv.x * CX_TAU * 3.0 + uTime * 2.0);
// Hotter (yellower) at the belly, deeper red toward foot and rim
vec3 heatCol = mix(uKilnColor * vec3(1.0, 0.45, 0.2), uKilnColor * vec3(1.0, 1.25, 0.9), smoothstep(0.1, 0.45, h) * (1.0 - smoothstep(0.6, 0.95, h)));
totalEmissiveRadiance += heatCol * uKiln * flicker * 2.2;`)
      .replace('#include <opaque_fragment>', `float cxEnvDim = uKiln; float cxEnvGain = 1.0;${FAKE_ENV}#include <opaque_fragment>`);
  };

  return { material, uniforms };
}

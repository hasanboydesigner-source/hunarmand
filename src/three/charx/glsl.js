/* Shader snippets shared by the «Charx» crafts' materials. They are spliced
   into three's MeshStandardMaterial through onBeforeCompile. */

/**
 * Vertex: one mesh carries two shapes (position/normal and
 * aTarget/aTargetNormal) and uMorph mixes them on the GPU.
 */
export const MORPH_HEAD = /* glsl */ `
attribute vec3 aTarget;
attribute vec3 aTargetNormal;
uniform float uMorph;
`;
export const MORPH_NORMAL = /* glsl */ `
vec3 objectNormal = normalize(mix(normal, aTargetNormal, uMorph));`;
export const MORPH_POSITION = /* glsl */ `
vec3 transformed = mix(position, aTarget, uMorph);`;

/**
 * Fragment, inserted before <opaque_fragment>: reflections from a small
 * procedural room (warm walls, a bright window) instead of a PMREM
 * environment map. Generating one costs close to a second of main thread on
 * a mid-range phone; a glaze or a polished blade only needs a believable
 * sheen. Expects `roughnessFactor`, `metalnessFactor` and `diffuseColor`.
 * `cxEnvDim` (0..1) lets a material dim it, e.g. while glowing hot;
 * `cxEnvGain` lets polished metal, which shows almost nothing but its
 * reflections, take more of the room than a glaze does.
 */
export const FAKE_ENV = /* glsl */ `
{
  vec3 cxV = normalize(vViewPosition);
  vec3 cxR = reflect(-cxV, normal);
  float cxNdV = max(dot(normal, cxV), 0.0);
  vec3 cxRoom = mix(vec3(0.30, 0.26, 0.22), vec3(1.0, 0.97, 0.92), smoothstep(-0.25, 0.6, cxR.y));
  float cxWindow = smoothstep(0.22, 0.04, abs(cxR.x - 0.35)) * smoothstep(0.05, 0.45, cxR.y);
  vec3 cxEnv = cxRoom * 0.55 + vec3(1.7) * cxWindow;
  float cxGloss = 1.0 - roughnessFactor;
  // Dielectrics reflect at grazing angles; metals reflect everywhere, tinted
  vec3 cxF0 = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor);
  vec3 cxFres = cxF0 + (1.0 - cxF0) * pow(1.0 - cxNdV, 5.0);
  outgoingLight += cxEnv * cxFres * cxGloss * cxGloss * (1.0 - cxEnvDim) * cxEnvGain;
}
`;

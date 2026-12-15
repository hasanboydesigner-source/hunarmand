/* ─────────────────────────────────────────────────────────────
   Pichoqchi: a Chust knife is forged on an anvil.

   temir  (0..1)  a glowing billet is hammered into a blade; every stroke
                  throws sparks and the bar spreads toward its final outline
   sayqal (1..2)  the blade is ground: the steel cools from orange to black
                  forge scale, then polishes to a mirror as the grinder passes
   dasta  (finale) the horn handle with its coloured rings slides onto the
                  tang, the brass bolster seats, the maker's mark appears,
                  and the knife lifts to be shown

   The blade is one mesh carrying two outlines (billet and blade) sampled to
   the same points, so the forging is a single mix on the GPU.
   ───────────────────────────────────────────────────────────── */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { gsap } from '../../../motion/gsap';
import { FAKE_ENV, MORPH_HEAD, MORPH_NORMAL, MORPH_POSITION } from '../glsl';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const COUNTS = { top: 44, tip: 4, bottom: 44, end: 6 };
const STRIKES = 9;          // hammer strokes across the forging act
const SPARKS = 220;
const KNIFE_TILT = -Math.PI / 2 + 0.85; // lying on the anvil, raised toward the viewer

// ── Outlines ──────────────────────────────────────────────────────────────
// Both run clockwise from the top-left corner in four runs (top, tip/right
// end, bottom, left end), each resampled to a fixed number of points, so the
// billet's top edge becomes the blade's spine, its bottom the cutting edge.

function resample(path, n) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const d = path[i].distanceTo(path[i + 1]);
    seg.push(d); total += d;
  }
  const out = [];
  for (let k = 0; k < n; k++) {
    let t = (k / n) * total; // the run's last point is the next run's first
    let i = 0;
    while (i < seg.length - 1 && t > seg[i]) { t -= seg[i]; i++; }
    out.push(path[i].clone().lerp(path[i + 1], seg[i] ? t / seg[i] : 0));
  }
  return out;
}

const spineY = (x) => { const s = (x + 0.45) / 1.25; return 0.1 - 0.075 * Math.pow(clamp(s, 0, 1), 2.6); };
const edgeY = (x) => {
  const s = clamp((x + 0.45) / 1.25, 0, 1);
  const belly = -0.11 - 0.045 * Math.sin(Math.PI * s * 0.9);
  return belly + (0.015 - belly) * Math.pow(s, 6);
};

function bladeOutline() {
  const V = (x, y) => new Vector2(x, y);
  const top = [V(-0.8, 0.035), V(-0.47, 0.035), V(-0.45, 0.1)];
  for (let i = 1; i <= 40; i++) { const x = -0.45 + (i / 40) * 1.23; top.push(V(x, spineY(x))); }
  top.push(V(0.8, 0.025));
  const tip = [V(0.8, 0.025), V(0.8, 0.015)];
  const bottom = [];
  for (let i = 0; i <= 40; i++) { const x = 0.8 - (i / 40) * 1.25; bottom.push(V(x, edgeY(x))); }
  bottom.push(V(-0.47, -0.035), V(-0.8, -0.035));
  const end = [V(-0.8, -0.035), V(-0.8, 0.035)];
  return [...resample(top, COUNTS.top), ...resample(tip, COUNTS.tip), ...resample(bottom, COUNTS.bottom), ...resample(end, COUNTS.end)];
}

function billetOutline() {
  const V = (x, y) => new Vector2(x, y);
  return [
    ...resample([V(-0.55, 0.08), V(0.55, 0.08)], COUNTS.top),
    ...resample([V(0.55, 0.08), V(0.55, -0.08)], COUNTS.tip),
    ...resample([V(0.55, -0.08), V(-0.55, -0.08)], COUNTS.bottom),
    ...resample([V(-0.55, -0.08), V(-0.55, 0.08)], COUNTS.end),
  ];
}

function areaCentroid(pts) {
  let a = 0; let cx = 0; let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]; const q = pts[(i + 1) % pts.length];
    const c = p.x * q.y - q.x * p.y;
    a += c; cx += (p.x + q.x) * c; cy += (p.y + q.y) * c;
  }
  a *= 0.5;
  return { c: new Vector2(cx / (6 * a), cy / (6 * a)), signedArea: a };
}

/** Flat-sided prism of an outline: two fan caps and one quad per edge. */
function prism(pts, depth) {
  const n = pts.length;
  const { c } = areaCentroid(pts);
  const pos = []; const nor = [];
  const h = depth / 2;
  const push = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); };
  push(c.x, c.y, h, 0, 0, 1);
  pts.forEach((p) => push(p.x, p.y, h, 0, 0, 1));
  push(c.x, c.y, -h, 0, 0, -1);
  pts.forEach((p) => push(p.x, p.y, -h, 0, 0, -1));
  for (let i = 0; i < n; i++) {
    const a = pts[i]; const b = pts[(i + 1) % n];
    let nx = b.y - a.y; let ny = -(b.x - a.x);
    const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
    // Point the normal away from the centroid
    if ((a.x + b.x) / 2 * nx - c.x * nx + ((a.y + b.y) / 2 - c.y) * ny < 0) { nx = -nx; ny = -ny; }
    push(a.x, a.y, h, nx, ny, 0); push(b.x, b.y, h, nx, ny, 0);
    push(b.x, b.y, -h, nx, ny, 0); push(a.x, a.y, -h, nx, ny, 0);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor) };
}

function buildBladeGeometry() {
  const billet = billetOutline();
  const blade = bladeOutline();
  const n = billet.length;
  const A = prism(billet, 0.14);
  const B = prism(blade, 0.028);

  // Winding from the billet (both outlines run the same way round)
  const cw = areaCentroid(billet).signedArea < 0;
  const idx = [];
  const topC = 0; const botC = n + 1; const side = 2 * (n + 1);
  for (let i = 0; i < n; i++) {
    const a = 1 + i; const b = 1 + ((i + 1) % n);
    if (cw) idx.push(topC, b, a); else idx.push(topC, a, b);
    const a2 = n + 2 + i; const b2 = n + 2 + ((i + 1) % n);
    if (cw) idx.push(botC, a2, b2); else idx.push(botC, b2, a2);
    const q = side + i * 4; // a_top, b_top, b_bot, a_bot
    if (cw) idx.push(q, q + 1, q + 2, q, q + 2, q + 3); else idx.push(q, q + 2, q + 1, q, q + 3, q + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(A.pos, 3));
  g.setAttribute('normal', new BufferAttribute(A.nor, 3));
  g.setAttribute('aTarget', new BufferAttribute(B.pos, 3));
  g.setAttribute('aTargetNormal', new BufferAttribute(B.nor, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  g.boundingSphere.radius = 1.2; // covers both shapes
  return g;
}

// ── Materials ────────────────────────────────────────────────────────────

function createSteelMaterial(palette) {
  const uniforms = {
    uMorph: { value: 0 },
    uHeat: { value: 0 },
    uPolish: { value: 0 },
    uEngrave: { value: 0 },
    uSweep: { value: -2 },
    uTime: { value: 0 },
    uSteel: { value: new Color(palette.steel) },
    uScale: { value: new Color(palette.scale) },
    uBrass: { value: new Color(palette.brass) },
  };
  const material = new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.5, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${MORPH_HEAD}\nvarying vec3 vLocal;`)
      .replace('#include <beginnormal_vertex>', MORPH_NORMAL)
      .replace('#include <begin_vertex>', `${MORPH_POSITION}\nvLocal = transformed;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uHeat;
uniform float uPolish;
uniform float uEngrave;
uniform float uSweep;
uniform float uTime;
uniform vec3 uSteel;
uniform vec3 uScale;
uniform vec3 uBrass;
varying vec3 vLocal;
float gBand;
float gMark;
float cxHash(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
// The maker's mark near the bolster: an eight-point star in a ring
float cxMark(vec2 p) {
  vec2 q = (p - vec2(-0.3, 0.0)) / 0.055;
  float r = length(q); float a = atan(q.y, q.x);
  float star = abs(r - (0.62 + 0.14 * cos(8.0 * a)));
  float ring = abs(r - 1.0);
  float w = fwidth(r) * 1.2;
  return (1.0 - smoothstep(0.0, 0.08 + w, star)) + (1.0 - smoothstep(0.0, 0.06 + w, ring));
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
// Forge scale is mottled and dark; ground steel is bright and even
float mottle = cxHash(floor(vLocal.xy * 90.0)) * 0.35 + 0.65;
vec3 steel = uSteel * (0.92 + 0.08 * sin(vLocal.x * 40.0));
diffuseColor.rgb = mix(uScale * mottle, steel, uPolish);
// The grinder's pass: a bright band travelling along the blade
gBand = exp(-pow((vLocal.x - uSweep) * 9.0, 2.0)) * (1.0 - uPolish * 0.6);
diffuseColor.rgb += gBand * 0.25;
gMark = clamp(cxMark(vLocal.xy), 0.0, 1.0) * uEngrave;
diffuseColor.rgb = mix(diffuseColor.rgb, uBrass * 0.55, gMark);`)
      .replace('#include <roughnessmap_fragment>', `
float roughnessFactor = clamp(mix(0.85, 0.1, uPolish) - gBand * 0.3 + gMark * 0.25, 0.04, 1.0);`)
      .replace('#include <metalnessmap_fragment>', `
float metalnessFactor = mix(0.25, 1.0, uPolish);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// Steel glows by temperature; the thin edge cools first
float edgeCool = smoothstep(0.02, 0.14, abs(vLocal.y - 0.0)) * 0.25;
float t = clamp(uHeat - edgeCool * (1.0 - uHeat), 0.0, 1.0);
vec3 hot = mix(vec3(0.45, 0.03, 0.0), vec3(1.0, 0.38, 0.04), smoothstep(0.15, 0.7, t));
hot = mix(hot, vec3(1.0, 0.82, 0.42), smoothstep(0.82, 1.0, t));
float flick = 0.92 + 0.08 * sin(uTime * 13.0 + vLocal.x * 30.0);
totalEmissiveRadiance += hot * pow(t, 1.4) * 2.4 * flick;`)
      .replace('#include <opaque_fragment>', `float cxEnvDim = clamp(uHeat * 1.2, 0.0, 1.0); float cxEnvGain = 2.2;${FAKE_ENV}#include <opaque_fragment>`);
  };
  return { material, uniforms };
}

/** Horn handle with coloured rings by the bolster, as Chust makers do. */
function handleTexture(P) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#1b1715';
  g.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${150 + Math.random() * 60},${120 + Math.random() * 40},${90},${0.04 + Math.random() * 0.08})`;
    g.fillRect(0, Math.random() * 512, 64, 1 + Math.random() * 6);
  }
  // v runs from the bolster (top of canvas) to the pommel
  const rings = [P.firuza, P.ganch, P.anor, P.ganch, P.lojuvard, P.ganch, P.zar];
  let y = 6;
  rings.forEach((col, i) => { g.fillStyle = col; const hgt = i % 2 ? 5 : 11; g.fillRect(0, y, 64, hgt); y += hgt; });
  g.fillStyle = P.zar; g.fillRect(0, 496, 64, 16);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// ── Craft ────────────────────────────────────────────────────────────────

export class KnifeCraft {
  id = 'pichoq';
  acts = ['temir', 'sayqal', 'dasta'];
  /** -1: striking down moves the work forward. */
  gesture = -1;
  /** Camera for this craft: a little higher, looking down at the anvil. */
  view = { wide: { y: 2.7, look: 0.05, dist: 7.0, fov: 30 }, tall: { y: 3.1, look: -0.2, dist: 9.0, fov: 34 } };
  stature = 0.3;

  constructor(palette) {
    this.palette = palette;
    this.disposables = [];
    this.nextStrike = 1;
    this.lastP = 0;
  }

  async build(yieldToMain) {
    const P = this.palette;
    this.root = new Group();

    // Anvil on a stump
    // Worn iron: mostly diffuse, so it shades in the lamp rather than going black
    const iron = new MeshStandardMaterial({ color: '#4a4a50', roughness: 0.5, metalness: 0.3 });
    const wood = new MeshStandardMaterial({ color: '#4a3527', roughness: 0.85 });
    const parts = [
      [new BoxGeometry(1.9, 0.3, 0.72), iron, [0, -0.15, 0]],
      [new BoxGeometry(1.05, 0.36, 0.5), iron, [0, -0.48, 0]],
      [new BoxGeometry(1.55, 0.24, 0.82), iron, [0, -0.78, 0]],
      [new CylinderGeometry(0.62, 0.68, 3.2, 40), wood, [0, -2.5, 0]],
    ];
    const anvil = new Group();          // top face at y = 0
    anvil.scale.setScalar(0.85);
    this.root.add(anvil);
    parts.forEach(([geo, mat, p]) => { const m = new Mesh(geo, mat); m.position.set(...p); anvil.add(m); this.disposables.push(geo); });
    const hornGeo = new ConeGeometry(0.16, 0.75, 32);
    const horn = new Mesh(hornGeo, iron);
    horn.rotation.z = -Math.PI / 2;
    horn.position.set(1.3, -0.12, 0);
    anvil.add(horn);
    this.disposables.push(hornGeo, iron, wood);
    await yieldToMain();

    // The knife: blade, then (hidden until the finale) bolster and handle
    this.knife = new Group();
    this.knife.rotation.x = KNIFE_TILT;
    this.knife.position.set(0.05, 0.12, 0.05);
    this.knife.scale.setScalar(1.25);
    this.root.add(this.knife);

    const bladeGeo = buildBladeGeometry();
    const { material: steelMat, uniforms } = createSteelMaterial(P);
    this.u = uniforms;
    this.knife.add(new Mesh(bladeGeo, steelMat));

    this.fitting = new Group(); // bolster + handle, slides on as one
    const brass = new MeshStandardMaterial({ color: P.brass, roughness: 0.28, metalness: 1 });
    const bolsterGeo = new CylinderGeometry(0.105, 0.105, 0.09, 40);
    const bolster = new Mesh(bolsterGeo, brass);
    bolster.rotation.z = Math.PI / 2;
    bolster.scale.set(1, 1, 0.62);
    bolster.position.x = -0.47;
    const handleTex = handleTexture(P);
    const profile = [[0.0, 0], [0.078, 0.005], [0.086, 0.3], [0.08, 0.62], [0.096, 0.84], [0.07, 0.94], [0.0, 0.95]]
      .map(([r, y]) => new Vector2(r, y));
    const handleGeo = new LatheGeometry(profile, 40);
    const handle = new Mesh(handleGeo, new MeshStandardMaterial({ map: handleTex, roughness: 0.35, metalness: 0.05 }));
    handle.rotation.z = Math.PI / 2;     // lathe axis (y) along -x
    handle.scale.set(1, 1, 0.66);        // oval in section
    handle.position.x = -0.51;
    this.fitting.add(bolster, handle);
    this.fitting.visible = false;
    this.knife.add(this.fitting);
    this.disposables.push(bladeGeo, steelMat, bolsterGeo, brass, handleTex, handleGeo, handle.material);
    await yieldToMain();

    // Hammer, pivoting at the end of its handle
    this.hammer = new Group();
    this.hammer.position.set(1.5, 0.38, 0.35);
    const hHeadGeo = new BoxGeometry(0.34, 0.2, 0.2);
    const hShaftGeo = new CylinderGeometry(0.035, 0.045, 1.3, 16);
    const hHead = new Mesh(hHeadGeo, iron);
    hHead.position.set(-1.38, 0, 0);
    hHead.rotation.z = Math.PI / 2;
    const hShaft = new Mesh(hShaftGeo, wood);
    hShaft.rotation.z = Math.PI / 2;
    hShaft.position.x = -0.65;
    this.hammer.add(hHead, hShaft);
    this.hammer.rotation.z = -0.9; // raised: the head (at -x) swings up
    this.root.add(this.hammer);
    this.disposables.push(hHeadGeo, hShaftGeo);

    // Sparks: additive points; dead ones fade to black, which adds nothing
    const sGeo = new BufferGeometry();
    this.sPos = new Float32Array(SPARKS * 3);
    this.sCol = new Float32Array(SPARKS * 3);
    this.sVel = new Float32Array(SPARKS * 3);
    this.sLife = new Float32Array(SPARKS);
    sGeo.setAttribute('position', new BufferAttribute(this.sPos, 3));
    sGeo.setAttribute('color', new BufferAttribute(this.sCol, 3));
    const sMat = new PointsMaterial({ size: 0.045, vertexColors: true, blending: AdditiveBlending, depthWrite: false, transparent: true });
    this.sparks = new Points(sGeo, sMat);
    this.sparks.frustumCulled = false;
    this.root.add(this.sparks);
    this.sCursor = 0;
    this.disposables.push(sGeo, sMat);

    return this.root;
  }

  emit(x, y, z, count, speed, spreadUp = 1) {
    for (let i = 0; i < count; i++) {
      const k = this.sCursor; this.sCursor = (this.sCursor + 1) % SPARKS;
      this.sPos.set([x, y, z], k * 3);
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.sVel.set([Math.cos(a) * s, (0.4 + Math.random()) * s * spreadUp, Math.sin(a) * s * 0.6], k * 3);
      this.sLife[k] = 0.35 + Math.random() * 0.5;
    }
  }

  strike() {
    gsap.timeline()
      .to(this.hammer.rotation, { z: -0.02, duration: 0.09, ease: 'power3.in' })
      .add(() => {
        this.emit(0.1, 0.2, 0.1, 26, 2.6);
        this.flash = 1;
      })
      .to(this.hammer.rotation, { z: -0.9, duration: 0.3, ease: 'power2.out' });
  }

  update({ p, dt, time, act, stage }) {
    const u = this.u;
    u.uTime.value = time;
    if (act === 'temir' || act === 'sayqal') {
      u.uMorph.value = clamp(p, 0, 1);
      u.uHeat.value = p < 1 ? 1 - 0.25 * p : clamp(0.75 * (1 - (p - 1) * 1.7), 0, 1);
      u.uPolish.value = smooth(1.05, 2.0, p);
      // Thick bar sits higher on the anvil than the thin blade
      this.knife.position.y = 0.12 + 0.05 * (1 - u.uMorph.value);
    }

    // A hammer stroke each time forging passes the next mark
    if (act === 'temir' && p * STRIKES >= this.nextStrike && this.nextStrike < STRIKES) {
      this.nextStrike = Math.floor(p * STRIKES) + 1;
      this.strike();
    }
    this.hammer.visible = act === 'temir' || (act === 'sayqal' && p < 1.08);
    if (act === 'sayqal') this.hammer.rotation.z = Math.max(-1.6, this.hammer.rotation.z - dt * 3);

    // Grinding: the band travels along the blade and throws a stream of sparks
    const dp = p - this.lastP;
    this.lastP = p;
    if (act === 'sayqal' && p < 2) {
      u.uSweep.value = -0.45 + ((time * 0.9) % 1) * 1.25;
      if (dp > 0.0005) {
        const x = u.uSweep.value * Math.cos(0) + this.knife.position.x;
        this.emit(x, 0.08, 0.32, 3, 1.6, 0.6);
      }
    } else {
      u.uSweep.value = -2;
    }

    // Finished: a slow turn to catch the light
    if (act === 'tayyor') this.knife.rotation.y = Math.sin(time * 0.6) * 0.22;

    // Forge light on the wall follows the steel's heat (and each stroke's flash)
    this.flash = (this.flash || 0) * Math.exp(-dt * 10);
    const heat = act === 'temir' || act === 'sayqal' ? u.uHeat.value : 0;
    if (stage && act !== 'dasta') {
      stage.wallUniforms.uKiln.value = heat * 0.38 + this.flash * 0.25;
      stage.heatLight.intensity = heat * 2.2 + this.flash * 2;
    }

    // Sparks
    for (let k = 0; k < SPARKS; k++) {
      if (this.sLife[k] <= 0) { this.sCol[k * 3] = this.sCol[k * 3 + 1] = this.sCol[k * 3 + 2] = 0; continue; }
      this.sLife[k] -= dt;
      this.sVel[k * 3 + 1] -= 6 * dt;
      this.sPos[k * 3] += this.sVel[k * 3] * dt;
      this.sPos[k * 3 + 1] += this.sVel[k * 3 + 1] * dt;
      this.sPos[k * 3 + 2] += this.sVel[k * 3 + 2] * dt;
      const l = clamp(this.sLife[k] / 0.6, 0, 1);
      this.sCol[k * 3] = 1.0 * l; this.sCol[k * 3 + 1] = 0.55 * l * l; this.sCol[k * 3 + 2] = 0.15 * l * l * l;
    }
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.sparks.geometry.attributes.color.needsUpdate = true;
  }

  /** The handle goes on, the bolster seats, the mark appears, the knife is shown. */
  finale(stage) {
    const u = this.u;
    this.fitting.visible = true;
    this.fitting.position.x = -2.4;
    return gsap.timeline()
      .to([stage.wallUniforms.uKiln], { value: 0, duration: 0.6 }, 0)
      .to(stage.heatLight, { intensity: 0, duration: 0.6 }, 0)
      .to(u.uHeat, { value: 0, duration: 0.4 }, 0)
      .to(u.uPolish, { value: 1, duration: 0.4 }, 0)
      .to(this.fitting.position, { x: 0, duration: 0.9, ease: 'power3.out' }, 0.15)
      .to(this.knife.position, { x: 0.3, y: 0.5, z: 0.35, duration: 1.1, ease: 'power2.inOut' }, 0.9)
      .to(this.knife.rotation, { x: -0.32, duration: 1.1, ease: 'power2.inOut' }, 0.9)
      .to(u.uEngrave, { value: 1, duration: 0.8, ease: 'power1.out' }, 1.5)
      // A glint runs down the finished blade
      .fromTo(u.uSweep, { value: -0.5 }, { value: 0.9, duration: 0.9, ease: 'power1.inOut' }, 1.9)
      .set(u.uSweep, { value: -2 });
  }

  reset() {
    const u = this.u;
    u.uMorph.value = 0; u.uHeat.value = 1; u.uPolish.value = 0; u.uEngrave.value = 0; u.uSweep.value = -2;
    this.fitting.visible = false;
    this.knife.position.set(0.05, 0.17, 0.05);
    this.knife.rotation.set(KNIFE_TILT, 0, 0);
    this.hammer.rotation.z = -0.9;
    this.nextStrike = 1;
    this.lastP = 0;
  }

  finish() {
    const u = this.u;
    u.uMorph.value = 1; u.uHeat.value = 0; u.uPolish.value = 1; u.uEngrave.value = 1; u.uSweep.value = -2;
    this.fitting.visible = true;
    this.fitting.position.x = 0;
    this.knife.position.set(0.3, 0.5, 0.35);
    this.knife.rotation.set(-0.32, 0.2, 0);
    this.hammer.visible = false;
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}

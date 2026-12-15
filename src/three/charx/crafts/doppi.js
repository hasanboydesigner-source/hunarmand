/* ─────────────────────────────────────────────────────────────
   Do'ppido'z: a Chust do'ppi is sewn.

   mato   (0..1)  a square of black velvet on the table rises into the
                  four-sided cap
   kashta (1..2)  the needle works round the four sides, filling each with a
                  white qalampir (pepper/almond) motif in satin stitch, then
                  the crown
   qolip  (finale) the cap goes onto the wooden form; steam rises, the
                  corners set square, and it turns to be shown

   The cap is one grid, (angle, w) with w from the crown's centre (0) to the
   rim (1). The vertex shader computes both the flat cloth and the cap from
   those two numbers, mixes them by uMorph, and squares the corners by
   uSquare, so every stage is the same mesh and a few uniforms. Normals come
   from the same function by finite differences.
   ───────────────────────────────────────────────────────────── */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  SRGBColorSpace,
} from 'three';
import { gsap } from '../../../motion/gsap';
import { FAKE_ENV } from '../glsl';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SEG_U = 160;
const SEG_W = 56;
const STEAM = 90;

// Shared shape function (GLSL): position of grid point (a, w) on the cap
// and on the flat cloth. HALF is the cap's half-width, H its wall height.
const SHAPE = /* glsl */ `
uniform float uMorph;
uniform float uSquare;
uniform float uTime;
const float HALF = 0.6;
const float H = 0.6;
float cxSq(float a, float n) {
  return pow(pow(abs(cos(a)), n) + pow(abs(sin(a)), n), -1.0 / n);
}
vec3 cxCap(float a, float w) {
  float R = HALF * cxSq(a, uSquare);
  float total = R + H;
  float s = w * total;                       // distance from crown centre along the surface
  float r; float y;
  if (s < R) {                               // crown: a shallow dome
    r = s;
    float t = s / R;
    y = H + 0.07 * (1.0 - t * t);
  } else {                                   // wall, tapering a little to the crown
    float d = s - R;
    r = R * (1.0 + 0.05 * d / H);
    y = H - d;
  }
  return vec3(cos(a) * r, y, sin(a) * r);
}
vec3 cxCloth(float a, float w) {
  float R = HALF * cxSq(a, 4.0);
  float r = w * (R + H) * 0.98;
  // Velvet lying on the table, with a few soft folds
  float fold = 0.018 * sin(a * 6.0 + w * 5.0) * w + 0.01 * sin(w * 14.0 + a * 3.0) * w;
  return vec3(cos(a) * r, 0.012 + fold, sin(a) * r);
}
vec3 cxShape(float a, float w) {
  return mix(cxCloth(a, w), cxCap(a, w), uMorph);
}
`;

function buildCapGrid() {
  const verts = (SEG_U + 1) * (SEG_W + 1);
  const grid = new Float32Array(verts * 2);
  const pos = new Float32Array(verts * 3); // real positions are computed in the shader
  let k = 0;
  for (let j = 0; j <= SEG_W; j++) {
    for (let i = 0; i <= SEG_U; i++) {
      grid[k * 2] = (i / SEG_U) * Math.PI * 2;
      grid[k * 2 + 1] = j / SEG_W;
      pos[k * 3 + 1] = 0.3;
      k++;
    }
  }
  const idx = [];
  for (let j = 0; j < SEG_W; j++) {
    for (let i = 0; i < SEG_U; i++) {
      const a = j * (SEG_U + 1) + i; const b = a + 1; const c = a + SEG_U + 1; const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('aGrid', new BufferAttribute(grid, 2));
  g.setIndex(idx);
  g.boundingSphere = null;
  g.computeBoundingSphere();
  g.boundingSphere.radius = 1.5;
  g.boundingSphere.center.set(0, 0.3, 0);
  return g;
}

function createCapMaterial(P) {
  const uniforms = {
    uMorph: { value: 0 },
    uSquare: { value: 4 },
    uStitch: { value: 0 },
    uTime: { value: 0 },
    uVelvet: { value: new Color(P.velvet) },
    uThread: { value: new Color(P.ganch) },
  };
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 aGrid;
varying vec2 vGrid;
${SHAPE}`)
      .replace('#include <beginnormal_vertex>', `
float ga = aGrid.x;
float gw = max(aGrid.y, 0.002);
vec3 cxP = cxShape(ga, gw);
vec3 cxDa = cxShape(ga + 0.004, gw) - cxP;
vec3 cxDw = cxShape(ga, gw + 0.004) - cxP;
vec3 objectNormal = normalize(cross(cxDw, cxDa));
if (objectNormal.y < -0.98 && uMorph < 0.5) objectNormal = vec3(0.0, 1.0, 0.0);`)
      .replace('#include <begin_vertex>', `
vec3 transformed = cxP;
vGrid = aGrid;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uStitch;
uniform float uMorph;
uniform float uTime;
uniform vec3 uVelvet;
uniform vec3 uThread;
varying vec2 vGrid;
float gThread;
const float CX_PI = 3.14159265;

// Union of a chain of circles along a curve: a qalampir with its tip curling
float cxQalampir(vec2 p) {
  float d = 1e3;
  for (int k = 0; k < 7; k++) {
    float fk = float(k);
    vec2 c = vec2(0.13 * sin(fk * 0.55) - 0.03, 0.40 + 0.075 * fk);
    float r = 0.19 * (1.0 - fk / 7.5);
    d = min(d, length(p - c) - r);
  }
  return d;
}
float cxLine(float d, float w) { return 1.0 - smoothstep(w * 0.6, w, abs(d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
// Where on the cap: crown share and wall height come from the same shape
float a = vGrid.x;
float w = vGrid.y;
float R = 0.6 * pow(pow(abs(cos(a)), 4.0) + pow(abs(sin(a)), 4.0), -0.25);
float crownShare = R / (R + 0.6);
float onWall = step(crownShare, w);
// Four panels, each centred on a side
float fa = a / (CX_PI * 0.5) + 0.5;
float side = mod(floor(fa), 4.0);
float px = fract(fa) - 0.5;
float wy = clamp(1.0 - (w - crownShare) / (1.0 - crownShare), 0.0, 1.0); // 0 rim .. 1 top of wall
float ct = clamp(w / crownShare, 0.0, 1.0);                              // 0 crown centre .. 1 crown edge

float motif = 0.0;
float order = 0.0;
if (onWall > 0.5) {
  vec2 q = vec2(px * 1.05, wy);
  float d = cxQalampir(q);
  float fill = 1.0 - smoothstep(-0.004, 0.004, d);
  float inner = cxLine(d + 0.045, 0.012);                   // a black line drawn inside the motif
  float eye = 1.0 - smoothstep(0.035, 0.045, length(q - vec2(-0.02, 0.42)));
  motif = max(fill * (1.0 - inner) * (1.0 - eye), 0.0);
  motif = max(motif, cxLine(wy - 0.07, 0.012));             // rim line
  motif = max(motif, cxLine(wy - 0.93, 0.01));              // line under the crown
  order = (side + wy) / 4.6;
} else {
  // Crown: four small qalampir pointing in from the edges, and an edge line
  vec2 c = vec2(px * 1.4, 1.0 - ct);
  float d = cxQalampir(vec2(c.x, c.y * 1.6 + 0.12) * 1.6);
  motif = 1.0 - smoothstep(-0.004, 0.004, d);
  motif = max(motif, cxLine(ct - 0.93, 0.012));
  order = (4.0 + (1.0 - ct) * 0.6) / 4.6;
}
float sewn = step(order, uStitch) * step(0.5, uMorph);
gThread = motif * sewn;
// Satin stitch: fine parallel threads across each motif
float satin = 0.82 + 0.18 * sin((px * 9.0 + w * 6.0) * 120.0);
diffuseColor.rgb = mix(uVelvet, uThread * satin, gThread);`)
      .replace('#include <roughnessmap_fragment>', `
float roughnessFactor = mix(0.92, 0.5, gThread);`)
      .replace('#include <opaque_fragment>', `
// Velvet: light catches the pile at grazing angles
{
  float cxNdV = max(dot(normal, normalize(vViewPosition)), 0.0);
  outgoingLight += vec3(0.32, 0.33, 0.42) * pow(1.0 - cxNdV, 2.5) * 0.55 * (1.0 - gThread);
}
float cxEnvDim = 0.0; float cxEnvGain = 0.6;${FAKE_ENV}#include <opaque_fragment>`);
  };
  return { material, uniforms };
}

/** A low carved table top: walnut with a scored border. */
function tableTexture(wood) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = wood;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.06})`;
    g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 256;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + Math.random() * 6); g.stroke();
  }
  g.strokeStyle = 'rgba(255,230,200,0.14)';
  g.lineWidth = 3;
  g.strokeRect(14, 14, 484, 228);
  g.strokeRect(24, 24, 464, 208);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export class DoppiCraft {
  id = 'doppi';
  acts = ['mato', 'kashta', 'qolip'];
  /** +1: pulling the thread up moves the work forward. */
  gesture = 1;
  view = { wide: { y: 1.7, look: 0.15, dist: 6.6, fov: 30 }, tall: { y: 2.1, look: -0.2, dist: 8.6, fov: 34 } };

  constructor(palette) {
    this.palette = palette;
    this.disposables = [];
  }

  get stature() { return this.u.uMorph.value * 0.55; }

  async build(yieldToMain) {
    const P = this.palette;
    this.root = new Group();

    // Table
    const tableTex = tableTexture('#5a4132');
    const topGeo = new BoxGeometry(2.6, 0.12, 1.5);
    const topMat = [
      new MeshStandardMaterial({ color: '#4a3528', roughness: 0.7 }),
      new MeshStandardMaterial({ color: '#4a3528', roughness: 0.7 }),
      new MeshStandardMaterial({ map: tableTex, roughness: 0.55 }),
      new MeshStandardMaterial({ color: '#3e2c21', roughness: 0.7 }),
      new MeshStandardMaterial({ color: '#4a3528', roughness: 0.7 }),
      new MeshStandardMaterial({ color: '#4a3528', roughness: 0.7 }),
    ];
    const top = new Mesh(topGeo, topMat);
    top.position.y = -0.06;
    this.root.add(top);
    const legGeo = new CylinderGeometry(0.07, 0.05, 3, 16);
    [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]].forEach(([x, z]) => {
      const leg = new Mesh(legGeo, topMat[0]);
      leg.position.set(x, -1.62, z);
      this.root.add(leg);
    });
    this.disposables.push(tableTex, topGeo, ...topMat, legGeo);
    await yieldToMain();

    // The wooden form (qolip), hidden under the table top until the finale
    // Narrower than the cap even at its corners, so it never shows through the wall
    const formGeo = new BoxGeometry(0.88, 1.0, 0.88);
    const formMat = new MeshStandardMaterial({ color: '#b48a5e', roughness: 0.6 });
    this.form = new Mesh(formGeo, formMat);
    this.form.position.y = -0.56;
    this.form.visible = false;
    this.root.add(this.form);
    this.disposables.push(formGeo, formMat);

    // The cap
    this.cap = new Group();
    this.root.add(this.cap);
    const capGeo = buildCapGrid();
    const { material: capMat, uniforms } = createCapMaterial(P);
    this.u = uniforms;
    const capMesh = new Mesh(capGeo, capMat);
    capMesh.frustumCulled = false;
    this.cap.add(capMesh);
    this.disposables.push(capGeo, capMat);
    await yieldToMain();

    // Needle with a short white thread
    this.needle = new Group();
    const steel = new MeshStandardMaterial({ color: '#d9dce1', roughness: 0.2, metalness: 1 });
    const needleGeo = new CylinderGeometry(0.006, 0.002, 0.28, 8);
    const needle = new Mesh(needleGeo, steel);
    needle.rotation.z = Math.PI / 2;
    const threadGeo = new CylinderGeometry(0.003, 0.003, 0.5, 6);
    const thread = new Mesh(threadGeo, new MeshStandardMaterial({ color: P.ganch, roughness: 0.6 }));
    thread.rotation.z = Math.PI / 2 - 0.5;
    thread.position.set(0.28, 0.11, 0);
    this.needle.add(needle, thread);
    this.needle.visible = false;
    this.root.add(this.needle);
    this.disposables.push(steel, needleGeo, threadGeo, thread.material);

    // Steam for the finale
    const sGeo = new BufferGeometry();
    this.sPos = new Float32Array(STEAM * 3);
    this.sCol = new Float32Array(STEAM * 3);
    this.sLife = new Float32Array(STEAM);
    sGeo.setAttribute('position', new BufferAttribute(this.sPos, 3));
    sGeo.setAttribute('color', new BufferAttribute(this.sCol, 3));
    const sMat = new PointsMaterial({ size: 0.16, vertexColors: true, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 });
    this.steam = new Points(sGeo, sMat);
    this.steam.frustumCulled = false;
    this.root.add(this.steam);
    this.steaming = 0;
    this.disposables.push(sGeo, sMat);

    return this.root;
  }

  update({ p, dt, time, act }) {
    const u = this.u;
    u.uTime.value = time;
    if (act === 'mato' || act === 'kashta') {
      u.uMorph.value = clamp(p, 0, 1);
      u.uStitch.value = clamp(p - 1, 0, 1);
    }

    // The cap turns slowly once it has its shape, so every side shows
    if (u.uMorph.value > 0.5) this.cap.rotation.y += dt * (act === 'tayyor' ? 0.3 : 0.45);
    this.form.rotation.y = this.cap.rotation.y; // the form turns with the cap it carries

    // Needle: at the stitch being sewn, dipping in and out
    const sewing = act === 'kashta' && p < 1.995;
    this.needle.visible = sewing;
    if (sewing) {
      const e = u.uStitch.value * 4.6;
      const side = Math.min(Math.floor(e), 4);
      const wy = e - side;
      const local = side < 4 ? (side * Math.PI) / 2 : 0;
      const ang = local + this.cap.rotation.y * -1;
      const r = side < 4 ? 0.64 : 0.2;
      const y = side < 4 ? 0.06 + wy * 0.5 : 0.7;
      const dip = Math.sin(time * 14) * 0.03;
      this.needle.position.set(Math.cos(ang) * (r + 0.04 + dip), y, Math.sin(ang) * (r + 0.04 + dip));
      this.needle.rotation.y = -ang;
    }

    // Steam
    if (this.steaming > 0) {
      this.steaming -= dt;
      for (let n = 0; n < 2; n++) {
        const k = Math.floor(Math.random() * STEAM);
        if (this.sLife[k] <= 0) {
          const a = Math.random() * Math.PI * 2;
          this.sPos.set([Math.cos(a) * 0.5, 0.5 + Math.random() * 0.3, Math.sin(a) * 0.5], k * 3);
          this.sLife[k] = 1.4 + Math.random();
        }
      }
    }
    for (let k = 0; k < STEAM; k++) {
      if (this.sLife[k] <= 0) { this.sCol[k * 3] = this.sCol[k * 3 + 1] = this.sCol[k * 3 + 2] = 0; continue; }
      this.sLife[k] -= dt;
      this.sPos[k * 3 + 1] += dt * 0.5;
      this.sPos[k * 3] += Math.sin(time * 2 + k) * dt * 0.08;
      const l = clamp(this.sLife[k] / 2.2, 0, 1) * 0.35;
      this.sCol[k * 3] = l; this.sCol[k * 3 + 1] = l; this.sCol[k * 3 + 2] = l * 1.05;
    }
    this.steam.geometry.attributes.position.needsUpdate = true;
    this.steam.geometry.attributes.color.needsUpdate = true;
  }

  /** The cap goes onto the wooden form; steam; the corners set square. */
  finale() {
    const u = this.u;
    this.form.visible = true;
    return gsap.timeline()
      // The form rises inside the cap and lifts it; its foot shows below the rim
      .to(this.form.position, { y: 0.48, duration: 0.9, ease: 'power2.out' }, 0)
      .to(this.cap.position, { y: 0.4, duration: 0.9, ease: 'power2.out' }, 0)
      .add(() => { this.steaming = 1.6; }, 0.6)
      .to(u.uSquare, { value: 7, duration: 1.4, ease: 'power2.inOut' }, 0.7)
      .to(this.cap.rotation, { y: `+=${Math.PI * 0.75}`, duration: 2.2, ease: 'power2.inOut' }, 0.4);
  }

  reset() {
    const u = this.u;
    u.uMorph.value = 0; u.uStitch.value = 0; u.uSquare.value = 4;
    this.cap.position.y = 0;
    this.cap.rotation.y = 0.35;
    this.form.position.y = -0.56;
    this.form.visible = false;
    this.needle.visible = false;
    this.steaming = 0;
    this.sLife.fill(0);
  }

  finish() {
    const u = this.u;
    u.uMorph.value = 1; u.uStitch.value = 1; u.uSquare.value = 7;
    this.form.position.y = 0.48;
    this.form.visible = true;
    this.cap.position.y = 0.4;
    this.cap.rotation.y = 0.55;
    this.form.rotation.y = 0.55;
    this.needle.visible = false;
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}

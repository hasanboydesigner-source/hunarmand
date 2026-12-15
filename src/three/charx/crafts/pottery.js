/* ─────────────────────────────────────────────────────────────
   Kulol: a lump of clay on a potter's wheel. Pulling up raises it into
   a ko'za (0..1), pulling again pours the Rishton glaze (1..2), and the
   kiln fires it into glossy cobalt glass.
   ───────────────────────────────────────────────────────────── */
import { CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { gsap } from '../../../motion/gsap';
import { buildThrowGeometry, VESSEL_HEIGHT } from '../../profiles';
import { createVesselMaterial } from '../vesselMaterial';

const SPIN = { loy: 2.6, sir: 1.5, xumdon: 0.9, tayyor: 0.35 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Rings and spokes on the wheel head so its turning reads. */
function wheelTexture(wood) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = wood;
  g.fillRect(0, 0, s, s);
  g.translate(s / 2, s / 2);
  for (let r = 20; r < s / 2; r += 7) {
    g.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.08})`;
    g.lineWidth = 2 + Math.random() * 2;
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  }
  g.strokeStyle = 'rgba(255,240,220,0.12)';
  g.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath(); g.moveTo(Math.cos(a) * 90, Math.sin(a) * 90); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke();
  }
  // Clay slurry darkening where the pot stands
  const grad = g.createRadialGradient(0, 0, 40, 0, 0, 170);
  grad.addColorStop(0, 'rgba(40,24,16,0.65)');
  grad.addColorStop(1, 'rgba(40,24,16,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(0, 0, 170, 0, Math.PI * 2); g.fill();
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export class PotteryCraft {
  id = 'kulol';
  acts = ['loy', 'sir', 'xumdon'];
  /** +1: pulling up moves the work forward. */
  gesture = 1;
  /** Camera for this craft: just above the rim, so the mouth of the ko'za reads. */
  view = { wide: { y: 1.55, look: 0.25, dist: 7.4, fov: 30 }, tall: { y: 1.9, look: -0.1, dist: 9.6, fov: 34 } };

  constructor(palette) {
    this.palette = palette;
    this.disposables = [];
  }

  async build(yieldToMain) {
    const P = this.palette;
    this.root = new Group();
    this.spinner = new Group();
    this.root.add(this.spinner);

    const { material: potMat, uniforms } = createVesselMaterial({ height: VESSEL_HEIGHT, palette: P });
    this.u = uniforms;
    const potGeo = buildThrowGeometry(112);
    this.spinner.add(new Mesh(potGeo, potMat));
    await yieldToMain();

    const wheelTex = wheelTexture(P.wood);
    const headGeo = new CylinderGeometry(0.95, 0.98, 0.1, 96);
    const headMat = [
      new MeshStandardMaterial({ color: P.wood, roughness: 0.7 }),
      new MeshStandardMaterial({ map: wheelTex, roughness: 0.55 }),
      new MeshStandardMaterial({ color: P.wood, roughness: 0.7 }),
    ];
    const head = new Mesh(headGeo, headMat);
    head.position.y = -0.05;
    this.spinner.add(head);

    // The column stays still while the head turns
    const columnGeo = new CylinderGeometry(0.11, 0.16, 4, 32);
    const ironMat = new MeshStandardMaterial({ color: '#2b2a2e', roughness: 0.6, metalness: 0.3 });
    const column = new Mesh(columnGeo, ironMat);
    column.position.y = -2.1;
    this.root.add(column);

    this.disposables.push(potGeo, potMat, headGeo, ...headMat, wheelTex, columnGeo, ironMat);
    return this.root;
  }

  /** How tall the piece stands, 0..1, for its shadow on the wall. */
  get stature() { return this.u.uMorph.value; }

  update({ p, dt, time, wet, spinBoost, act }) {
    const u = this.u;
    u.uMorph.value = clamp(p, 0, 1);
    u.uGlaze.value = clamp(p - 1, 0, 1);
    u.uDry.value = clamp((p - 0.92) * 6, 0, 1);
    u.uWet.value = wet * (1 - u.uDry.value);
    u.uTime.value = time;
    this.spinner.rotation.y += (SPIN[act] + spinBoost) * dt;
  }

  /** The kiln: the room dims, the piece glows, and the glaze turns to glass. */
  finale(stage) {
    const u = this.u;
    const wu = stage.wallUniforms;
    return gsap.timeline()
      .to([u.uKiln, wu.uKiln], { value: 1, duration: 0.9, ease: 'power2.in' })
      .to(stage.heatLight, { intensity: 3.5, duration: 0.9, ease: 'power2.in' }, 0)
      .to(stage.key, { intensity: 0.25, duration: 0.9 }, 0)
      .to([u.uKiln, wu.uKiln], { value: 0, duration: 1.6, ease: 'power2.out' }, 1.5)
      .to(stage.heatLight, { intensity: 0, duration: 1.6, ease: 'power2.out' }, 1.5)
      .to(stage.key, { intensity: 2.2, duration: 1.6 }, 1.5)
      .to(u.uFired, { value: 1, duration: 1.8, ease: 'hunar' }, 1.4);
  }

  reset() {
    const u = this.u;
    u.uFired.value = 0; u.uKiln.value = 0;
    u.uMorph.value = 0; u.uGlaze.value = 0; u.uDry.value = 0;
  }

  /** The finished, glazed piece (for a still frame). */
  finish() {
    const u = this.u;
    u.uMorph.value = 1; u.uGlaze.value = 1; u.uFired.value = 1; u.uDry.value = 1; u.uKiln.value = 0;
    this.spinner.rotation.y = 0.6;
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}

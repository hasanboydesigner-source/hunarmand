/* ─────────────────────────────────────────────────────────────
   «Charx»: the stage for the hero's crafts.

   A carved ganch mehrob lit by a raking lamp that follows the hand, and in
   front of it one craft at a time: the potter's wheel (crafts/pottery.js)
   or the knife-maker's anvil (crafts/knife.js).

   Progress is one number, 0..2 (two acts), then the craft's finale.
   Dragging, scrolling, the keyboard and "let the master finish it" all move
   the same target, and the scene eases toward it, so every input feels like
   the same material.

   Attract mode: until the visitor touches anything, the masters work on
   their own, one piece after the other, alternating crafts. The first
   touch, key, scroll or craft choice hands the work to the visitor.
   ───────────────────────────────────────────────────────────── */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { gsap } from '../../motion/gsap';
import { isSoftwareRenderer } from '../device';
import { PotteryCraft } from './crafts/pottery';
import { KnifeCraft } from './crafts/knife';
import { DoppiCraft } from './crafts/doppi';
import wallVert from './shaders/ganchWall.vert.glsl?raw';
import wallFrag from './shaders/ganchWall.frag.glsl?raw';

const MAX_DPR = 1.6;
const WALL_Z = -1.7;
const IDLE_FRAME_MS = 1000 / 30 - 2;
const SINK = -4.6;   // where a craft goes when it leaves the stage

// From tokens.css
const PALETTE = {
  clay: '#a87a5a',
  lojuvard: '#1f4fa3',
  firuza: '#17847f',
  anor: '#b02a43',
  zar: '#b8872a',
  ganch: '#f3f4ef',
  ganchShade: '#c9c4b4',
  wall: '#ffffff',       // the page behind the hero is white, so the plaster is too
  wallShade: '#d8d4c8',  // carved grooves
  wood: '#4a3a30',
  kiln: '#ff5a14',
  lamp: '#fff1dc',
  steel: '#c8ccd2',
  scale: '#2e2b29',
  brass: '#c9a24a',
  velvet: '#14172a',
};

const CRAFTS = { kulol: PotteryCraft, pichoq: KnifeCraft, doppi: DoppiCraft };
export const CRAFT_ORDER = ['kulol', 'pichoq', 'doppi'];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const yieldToMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
const idle = (cb) => (window.requestIdleCallback ? requestIdleCallback(cb, { timeout: 2000 }) : setTimeout(cb, 300));

export class CharxScene {
  /**
   * @param {HTMLElement} host element the canvas fills
   * @param {HTMLElement} grip element that receives drags (and keys)
   * @param {{ craft?: string, attract?: boolean,
   *           onState?: (s: { craft: string, act: string, progress: number, touched: boolean, attract: boolean }) => void,
   *           onContextLost?: () => void }} opts
   */
  constructor(host, grip, { craft = 'kulol', attract = true, onState, onContextLost } = {}) {
    this.host = host;
    this.grip = grip;
    this.onState = onState;
    this.onContextLost = onContextLost;
    this.visible = true;
    this.attract = attract;
    this.startCraft = craft;

    this.crafts = {};
    this.target = 0;         // where the inputs want progress to be (0..2)
    this.scrollFloor = 0;    // scrolling can push progress forward, never back
    this.progress = 0;       // eased
    this.fired = false;
    this.spinBoost = 0;
    this.wet = 0;
    this.lastReport = '';
    this.light = { x: 1.5, y: 2.2, tx: 1.5, ty: 2.2 };
    this.cam = { y: 1.55, look: 0.25, dist: 7.4, fov: 30 };
    this.disposables = [];
  }

  // ── Build ──────────────────────────────────────────────────────────────

  /**
   * Builds the stage and the first craft in steps, handing the main thread
   * back between them, so the work arrives as short tasks rather than one
   * long one that would block taps and scrolling.
   */
  async build() {
    const { host, grip } = this;

    // Refuses (throws) on a GPU the browser itself flags as too slow
    const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (isSoftwareRenderer(renderer.getContext())) {
      renderer.dispose();
      renderer.forceContextLoss();
      throw new Error('software WebGL');
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.scene = new Scene();
    this.scene.background = new Color(PALETTE.wall);
    this.camera = new PerspectiveCamera(30, 1, 0.1, 40);
    await yieldToMain();
    if (this.disposed) return;

    // Ganch wall
    this.wallUniforms = {
      uLight: { value: new Vector3(1.5, 2.2, 1.4) },
      uGanch: { value: new Color(PALETTE.wall) },
      uGanchShade: { value: new Color(PALETTE.wallShade) },
      uKilnColor: { value: new Color(PALETTE.kiln) },
      uKiln: { value: 0 },
      uPot: { value: new Vector3() },
      uPotHeight: { value: 0 },
      uDensity: { value: 2.1 },
      uPanel: { value: new Vector4(0, 1, 1.5, 0) },
    };
    const wallGeo = new PlaneGeometry(16, 10);
    // Not tone mapped: ACES would pull the white plaster down to grey.
    const wallMat = new ShaderMaterial({ vertexShader: wallVert, fragmentShader: wallFrag, uniforms: this.wallUniforms, toneMapped: false });
    const wall = new Mesh(wallGeo, wallMat);
    wall.position.set(0, 1.2, WALL_Z);
    this.scene.add(wall);
    this.disposables.push(wallGeo, wallMat);

    // Lights: a warm lamp, a heat light for kiln and forge, a soft fill
    this.key = new DirectionalLight(PALETTE.lamp, 2.2);
    this.key.position.set(2, 3, 3);
    this.heatLight = new DirectionalLight(PALETTE.kiln, 0);
    this.heatLight.position.set(0, 1, 2);
    this.scene.add(this.key, this.heatLight, new HemisphereLight('#fffaf0', '#6b5a4c', 0.9));
    await yieldToMain();
    if (this.disposed) return;

    // First craft
    this.craft = await this.loadCraft(this.startCraft);
    if (this.disposed) return;
    this.craft.root.position.y = 0;
    this.craft.root.visible = true;
    this.act = this.craft.acts[0];

    // Input
    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);
    this.onDown = this.onDown.bind(this);
    this.onMove = this.onMove.bind(this);
    this.onUp = this.onUp.bind(this);
    this.onHover = this.onHover.bind(this);
    this.onKey = this.onKey.bind(this);
    this.onLost = (e) => { e.preventDefault(); this.onContextLost?.(); };
    grip.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onHover, { passive: true });
    grip.addEventListener('keydown', this.onKey);
    renderer.domElement.addEventListener('webglcontextlost', this.onLost);
    this.ro = new ResizeObserver(this.resize);
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; });
    this.io.observe(host);
    this.resize();
    this.snapCamera();
    this.built = true;
  }

  /**
   * Each craft sits in a mount that layout places (right of the copy, or
   * above it); the craft's own root moves only for the switch animation,
   * between 0 (on stage) and SINK (below the frame).
   */
  async loadCraft(id) {
    if (this.crafts[id]) return this.crafts[id];
    const craft = new CRAFTS[id](PALETTE);
    await craft.build(yieldToMain);
    craft.reset();
    craft.mount = new Group();
    craft.mount.add(craft.root);
    craft.root.position.y = SINK;
    craft.root.visible = false;
    this.scene.add(craft.mount);
    this.crafts[id] = craft;
    if (this.rigX !== undefined) craft.mount.position.set(this.rigX, this.rigY, 0);
    return craft;
  }

  /** Build, compile shaders off the main thread where the driver allows, then run. */
  async start() {
    await this.build();
    if (this.disposed) return;
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    gsap.ticker.add(this.tick);
    this.report(true);
    if (this.attract) this.attractTimer = gsap.delayedCall(1.4, () => this.attractStep());
    // Prepare the other craft in a quiet moment, so switching is instant
    idle(() => this.prepare(this.otherCraft()));
  }

  async prepare(id) {
    if (this.disposed || this.crafts[id]) return;
    const craft = await this.loadCraft(id);
    if (this.disposed) return;
    // Visible (below the frame) just while its shaders compile
    craft.root.visible = true;
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.craft !== craft && !this.switching) craft.root.visible = false;
  }

  /** One finished frame and no loop (motion reduced). */
  async still() {
    await this.build();
    if (this.disposed) return;
    this.fired = true;
    this.target = this.progress = 2;
    this.craft.finish();
    this.act = 'tayyor';
    await this.renderer.compileAsync(this.scene, this.camera);
    if (!this.disposed) this.renderer.render(this.scene, this.camera);
    this.report(true);
  }

  otherCraft() {
    return CRAFT_ORDER[(CRAFT_ORDER.indexOf(this.craft.id) + 1) % CRAFT_ORDER.length];
  }

  // ── Attract mode ─────────────────────────────────────────────────────

  attractStep() {
    if (!this.attract || this.disposed) return;
    if (this.act === 'tayyor') {
      // Hold the finished piece, then hand the stage to the other master
      this.attractTimer = gsap.delayedCall(3.2, async () => {
        if (!this.attract) return;
        await this.switchCraft(this.otherCraft(), { byVisitor: false });
        this.attractTimer = gsap.delayedCall(0.9, () => this.attractStep());
      });
    } else if (!this.autoTween?.isActive() && !this.fired) {
      this.autoMake(4.6);
    }
  }

  /** The visitor takes over: masters stop working on their own. */
  takeOver() {
    if (!this.attract) return;
    this.attract = false;
    this.attractTimer?.kill();
    this.autoTween?.kill();
    this.report(true);
  }

  // ── Public controls ──────────────────────────────────────────────────

  nudge(delta) {
    if (this.fired || this.switching) return;
    this.target = clamp(this.target + delta, 0, 2);
  }

  setScrollFloor(v) {
    if (this.fired || this.switching) return;
    if (v > this.progress + 0.02) this.takeOver();
    this.scrollFloor = clamp(v, 0, 2);
  }

  autoMake(total = 3.8) {
    if (this.fired || this.switching) return;
    this.autoTween?.kill();
    this.autoTween = gsap.to(this, { target: 2, duration: (2 - this.target) * (total / 2) + 0.4, ease: 'power1.inOut' });
  }

  /** Called by the "let the master finish it" button. */
  finishForMe() {
    this.takeOver();
    this.autoMake();
  }

  reset() {
    this.takeOver();
    this.restart();
  }

  restart() {
    this.finaleTl?.kill();
    this.autoTween?.kill();
    this.fired = false;
    this.target = this.progress = this.scrollFloor = 0;
    this.wallUniforms.uKiln.value = 0;
    this.heatLight.intensity = 0;
    this.key.intensity = 2.2;
    this.craft.reset();
    this.act = this.craft.acts[0];
    this.report(true);
  }

  /**
   * The current craft sinks out of the frame and the other rises into it.
   * @param {string} id
   * @param {{ byVisitor?: boolean }} opts
   */
  async switchCraft(id, { byVisitor = true } = {}) {
    if (this.switching || this.disposed || id === this.craft.id) return;
    if (byVisitor) this.takeOver();
    this.switching = true;
    const prev = this.craft;
    const next = this.crafts[id] || await this.loadCraft(id);
    if (this.disposed) return;
    next.root.position.y = SINK;
    next.root.visible = true;
    this.finaleTl?.kill();
    this.autoTween?.kill();

    await new Promise((resolve) => {
      gsap.timeline({ onComplete: resolve })
        .to(prev.root.position, { y: SINK, duration: 0.55, ease: 'power2.in' })
        .to(this.wallUniforms.uKiln, { value: 0, duration: 0.4 }, 0)
        .to(this.heatLight, { intensity: 0, duration: 0.4 }, 0)
        .add(() => {
          prev.root.visible = false;
          prev.reset();
          this.craft = next;
          this.fired = false;
          this.target = this.progress = this.scrollFloor = 0;
          next.reset();
          this.act = next.acts[0];
          this.layoutStage(true);
          this.report(true);
        })
        .to(this.cam, { ...this.viewFor(next), duration: 0.9, ease: 'power2.inOut', onUpdate: () => this.applyCamera() }, 0.35)
        .to(next.root.position, { y: 0, duration: 0.85, ease: 'power3.out' }, 0.6);
    });
    this.switching = false;
  }

  // ── Input ────────────────────────────────────────────────────────────

  onDown(e) {
    if (e.button !== 0) return;
    this.takeOver();
    this.dragging = { y: e.clientY, x: e.clientX };
    this.grip.setPointerCapture(e.pointerId);
    this.grip.addEventListener('pointermove', this.onMove);
    this.grip.addEventListener('pointerup', this.onUp);
    this.grip.addEventListener('pointercancel', this.onUp);
  }

  onMove(e) {
    if (!this.dragging) return;
    const dy = this.dragging.y - e.clientY; // positive: pulled up
    const dx = e.clientX - this.dragging.x;
    this.dragging.y = e.clientY;
    this.dragging.x = e.clientX;
    // One full gesture across ~55% of the stage height completes one act;
    // the craft decides whether up (pulling clay) or down (striking) counts.
    const along = dy * this.craft.gesture;
    if (along > 0) this.nudge(along / (this.host.clientHeight * 0.55));
    this.spinBoost = clamp(this.spinBoost + dx * 0.03, -6, 8);
    this.wet = Math.min(1, this.wet + Math.abs(dy) * 0.04);
  }

  onUp() {
    this.dragging = null;
    this.grip.removeEventListener('pointermove', this.onMove);
    this.grip.removeEventListener('pointerup', this.onUp);
    this.grip.removeEventListener('pointercancel', this.onUp);
  }

  onHover(e) {
    const r = this.host.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 2 - 1;
    const py = ((e.clientY - r.top) / r.height) * 2 - 1;
    this.light.tx = px * 4.2;
    this.light.ty = 1.6 - py * 2.2;
    this.lastHover = performance.now();
  }

  onKey(e) {
    const step = { ArrowUp: 0.08, ArrowRight: 0.08, ArrowDown: -0.08, ArrowLeft: -0.08, PageUp: 0.3, PageDown: -0.3 }[e.key];
    if (step) { e.preventDefault(); this.takeOver(); this.nudge(step); this.wet = 0.6; }
    if (e.key === 'Home') { e.preventDefault(); this.takeOver(); this.nudge(-2); }
    if (e.key === 'End' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.finishForMe(); }
  }

  // ── State ────────────────────────────────────────────────────────────

  setAct(act) {
    if (act === this.act) return;
    this.act = act;
    this.report(true);
    if (act === 'tayyor' && this.attract) this.attractStep();
  }

  report(force) {
    const key = `${this.craft?.id}|${this.act}|${Math.round(this.progress * 50)}|${this.touched}|${this.attract}`;
    if (!force && key === this.lastReport) return;
    this.lastReport = key;
    this.onState?.({ craft: this.craft.id, act: this.act, progress: this.progress, touched: Boolean(this.touched), attract: this.attract });
  }

  fire() {
    this.fired = true;
    this.setAct(this.craft.acts[2]);
    this.finaleTl = this.craft.finale(this).eventCallback('onComplete', () => this.setAct('tayyor'));
  }

  // ── Layout and camera ────────────────────────────────────────────────

  viewFor(craft) {
    const { clientWidth: w, clientHeight: h } = this.host;
    return (w / h > 1.05 ? craft.view.wide : craft.view.tall);
  }

  applyCamera() {
    const c = this.cam;
    const x = this.rigX * 0.3;
    this.camera.fov = c.fov;
    this.camera.position.set(x, c.y, c.dist);
    this.camera.lookAt(x, c.look, 0);
    this.camera.updateProjectionMatrix();
  }

  snapCamera() {
    Object.assign(this.cam, this.viewFor(this.craft));
    this.applyCamera();
  }

  /** The work sits right of the copy on wide screens and above it on tall ones. */
  layoutStage(keepCamera) {
    const { clientWidth: w, clientHeight: h } = this.host;
    const aspect = w / h;
    const wide = aspect > 1.05;
    this.rigX = wide ? Math.min(1.9, 1.05 * aspect - 0.15) : 0;
    const rigY = wide ? -0.35 : 0.6;
    this.rigY = rigY;
    Object.values(this.crafts).forEach((c) => c.mount.position.set(this.rigX, rigY, 0));
    this.camera.aspect = aspect;
    if (!keepCamera) this.snapCamera(); else this.camera.updateProjectionMatrix();
    this.wallUniforms.uPot.value.set(this.rigX, rigY + 0.6, WALL_Z);
    this.wallUniforms.uPanel.value.set(this.rigX * 1.18, rigY + (wide ? 1.55 : 1.75), wide ? 1.85 : 1.35, 0);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.layoutStage(this.switching);
  }

  // ── Frame ────────────────────────────────────────────────────────────

  tick(time, deltaMs) {
    if (!this.visible) return;
    const settled = this.act === 'tayyor' && !this.dragging && !this.switching && performance.now() - (this.lastHover || 0) > 1500;
    this.acc = (this.acc || 0) + deltaMs;
    if (settled && this.acc < IDLE_FRAME_MS) return;
    const dt = Math.min(this.acc / 1000, 0.05);
    this.acc = 0;

    const craft = this.craft;
    if (!this.fired && !this.switching) {
      const goal = Math.max(this.target, this.scrollFloor);
      if (goal > this.target) this.target = goal;
      this.progress += (goal - this.progress) * (1 - Math.exp(-dt * 6));
      if (Math.abs(goal - this.progress) < 0.0005) this.progress = goal;
      if (this.progress > 0.02 && !this.touched && !this.attract) { this.touched = true; this.report(true); }
      this.setAct(this.progress < 1 ? craft.acts[0] : craft.acts[1]);
      if (this.progress >= 1.985) { this.progress = 2; this.fire(); }
    }

    this.wet *= Math.exp(-dt * 2.5);
    this.spinBoost *= Math.exp(-dt * 1.4);
    craft.update({ p: this.progress, dt, time, act: this.act, wet: this.wet, spinBoost: this.spinBoost, stage: this });
    this.wallUniforms.uPotHeight.value = craft.stature;

    // The lamp drifts on its own when nobody is pointing
    if (performance.now() - (this.lastHover || 0) > 3000) {
      this.light.tx = 2.6 * Math.sin(time * 0.25) + 0.8;
      this.light.ty = 2.0 + 0.8 * Math.sin(time * 0.37);
    }
    const k = 1 - Math.exp(-dt * 3);
    this.light.x += (this.light.tx - this.light.x) * k;
    this.light.y += (this.light.ty - this.light.y) * k;
    this.wallUniforms.uLight.value.set(this.light.x, this.light.y, 0.95);
    this.key.position.set(this.light.x, this.light.y + 0.8, 3);

    this.report(false);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    gsap.ticker.remove(this.tick);
    this.attractTimer?.kill();
    this.finaleTl?.kill();
    this.autoTween?.kill();
    Object.values(this.crafts).forEach((c) => c.dispose());
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
    if (!this.built) {
      this.renderer?.dispose();
      this.renderer?.forceContextLoss();
      this.renderer?.domElement.remove();
      return;
    }
    this.onUp();
    this.grip.removeEventListener('pointerdown', this.onDown);
    this.grip.removeEventListener('keydown', this.onKey);
    window.removeEventListener('pointermove', this.onHover);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onLost);
    this.ro.disconnect();
    this.io.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

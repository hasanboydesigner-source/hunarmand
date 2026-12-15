/* ─────────────────────────────────────────────────────────────
   The two shapes of a thrown vessel, shared by every pottery scene:
   the lump of clay slapped onto the wheel, and the finished ko'za.
   One LatheGeometry carries both (position/normal = lump,
   aTarget/aTargetNormal = ko'za); both lathes share point count and
   segments, so vertices correspond one to one and the throw is a
   single mix on the GPU.
   ───────────────────────────────────────────────────────────── */
import { Float32BufferAttribute, LatheGeometry, SplineCurve, Vector2 } from 'three';

const POINTS = 56;          // profile samples; both shapes must share this
const FOOT = 0.1;           // share of the profile spent on the flat base
export const VESSEL_HEIGHT = 1.25;

/** Foot, full belly, narrow neck, flared lip. */
function vesselProfile() {
  const spline = new SplineCurve([
    new Vector2(0.3, 0.0),
    new Vector2(0.4, 0.1),
    new Vector2(0.6, 0.36),
    new Vector2(0.56, 0.58),
    new Vector2(0.3, 0.8),
    new Vector2(0.2, 0.9),
    new Vector2(0.24, 1.0),
    new Vector2(0.29, 1.03),
  ]);
  return buildProfile((t) => {
    const p = spline.getPoint(t);
    return new Vector2(p.x, p.y * VESSEL_HEIGHT);
  });
}

/** A squat closed dome of clay. */
function lumpProfile() {
  return buildProfile((t) => {
    const a = t * Math.PI * 0.5;
    const r = 0.58 * Math.pow(Math.cos(a), 0.75);
    return new Vector2(Math.max(r, 0.02), 0.56 * Math.sin(a));
  }, 0.58);
}

/**
 * Both shapes start at the axis and run out across a flat base before rising,
 * so the base of one morphs into the base of the other.
 */
function buildProfile(wall, baseRadius = 0.3) {
  const pts = [];
  const footPts = Math.round(POINTS * FOOT);
  for (let i = 0; i < footPts; i++) {
    pts.push(new Vector2(Math.max((i / footPts) * baseRadius, 0.001), 0));
  }
  const wallPts = POINTS - footPts;
  for (let i = 0; i < wallPts; i++) pts.push(wall(i / (wallPts - 1)));
  return pts;
}

/** The lump geometry, carrying the finished ko'za as aTarget/aTargetNormal. */
export function buildThrowGeometry(segments = 96) {
  const lump = new LatheGeometry(lumpProfile(), segments);
  const vessel = new LatheGeometry(vesselProfile(), segments);
  lump.setAttribute('aTarget', new Float32BufferAttribute(vessel.attributes.position.array, 3));
  lump.setAttribute('aTargetNormal', new Float32BufferAttribute(vessel.attributes.normal.array, 3));
  vessel.dispose();
  return lump;
}

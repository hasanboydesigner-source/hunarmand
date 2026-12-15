/**
 * Device checks for the 3D scenes, kept tiny and outside the three.js chunk.
 *
 * deviceCanAfford3D: cheap checks with no WebGL context. A probe context
 *   starts the GPU process and can stall the main thread for hundreds of
 *   milliseconds, so the GPU itself is tested on the real renderer, with
 *   isSoftwareRenderer, once the scene is being built.
 */
export function deviceCanAfford3D() {
  if (typeof window === 'undefined') return false;
  const conn = navigator.connection;
  if (conn?.saveData) return false;
  if (/(^|-)2g$/.test(conn?.effectiveType || '')) return false;
  if (navigator.deviceMemory && navigator.deviceMemory < 4) return false;
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return false;
  return true;
}

// WebGL drawn on the CPU (no GPU, blocklisted driver, VMs, some headless test
// browsers) blocks the main thread on every frame; those devices get a photo.
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;

export function isSoftwareRenderer(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  return SOFTWARE.test(String(name));
}

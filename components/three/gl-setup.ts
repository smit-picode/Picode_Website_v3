import type { WebGLRenderer } from "three";

/**
 * Renderer tweaks shared by every <Canvas> on the site.
 *
 * three.js checks every shader for compile errors by default, which makes the browser wait for
 * each shader to finish compiling (getProgramInfoLog). On the home page's 3D tech scene that
 * froze scrolling for 4–5 seconds. In production the shaders are known-good, so skip the check
 * and let the GPU driver compile them in the background.
 */
export function setupGl(gl: WebGLRenderer) {
  gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
}

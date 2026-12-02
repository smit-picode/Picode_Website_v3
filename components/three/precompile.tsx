"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { HalfFloatType, WebGLRenderTarget } from "three";

/**
 * Compiles every material in the scene in the background before the first frame is drawn.
 *
 * The first draw of a material makes the browser wait for its shader to finish compiling; with
 * dozens of materials that froze the page for several seconds. `compileAsync` starts all the
 * compiles at once and polls for completion without blocking (KHR_parallel_shader_compile).
 * Keep the canvas on frameloop="never" until `onDone` fires, then let it render.
 * Place it last inside the <Canvas> so the scene's objects already exist.
 *
 * `offscreen`: the scene is drawn into a render target (post-processing). Shaders differ for
 * off-screen targets (no tone mapping, linear colour), so compile those variants instead.
 */
export function Precompile({
  onDone,
  offscreen = false,
  warmup = false,
}: {
  onDone: () => void;
  offscreen?: boolean;
  /**
   * Also draw one hidden frame while the browser is idle. Shadow maps and post-processing
   * passes compile their own shaders on the first real frame; doing it now means it doesn't
   * happen mid-scroll when the section comes into view.
   */
  warmup?: boolean;
}) {
  const { gl, scene, camera, advance } = useThree();
  useEffect(() => {
    let live = true;
    let idle = 0;
    const finish = () => live && onDone();
    const done = () => {
      if (!live) return;
      if (!warmup) return finish();
      const run = () => {
        if (!live) return;
        advance(performance.now());
        finish();
      };
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(run, { timeout: 1500 });
      else idle = window.setTimeout(run, 50);
    };
    // A frame's delay lets objects added in effects (lights, helpers) join the scene first.
    const id = requestAnimationFrame(() => {
      const target = offscreen ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
      const previous = gl.getRenderTarget();
      if (target) gl.setRenderTarget(target);
      // compileAsync picks the shader variants synchronously, so the target can be restored right after.
      const ready = gl.compileAsync(scene, camera);
      if (target) {
        gl.setRenderTarget(previous);
        target.dispose();
      }
      ready.then(done, done);
    });
    return () => {
      live = false;
      cancelAnimationFrame(id);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
    // Runs once per canvas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

import type { FrostRevealOptions, FrostRenderer } from "../core/types";
import { createCanvasRenderer } from "../core/canvas-renderer";
import { createWebGLRenderer, isWebGLAvailable } from "../core/webgl-renderer";
import { createEraser, type EraserController } from "../core/eraser";

export interface FrostRevealInstance {
  /** Destroy the instance and clean up all resources */
  destroy(): void;
  /** Get current erase progress 0-1 */
  getProgress(): number;
  /** Set global overlay opacity (for fade-out animation) */
  setOpacity(opacity: number): void;
}

/**
 * Create a frost reveal effect on a container element.
 *
 * @example
 * ```ts
 * import { createFrostReveal } from "frost-reveal/vanilla";
 *
 * const frost = createFrostReveal(document.getElementById("app")!, {
 *   condensationSrc: "/ketsuro.webp",
 *   backgroundSrc: "/bg.webp",
 *   onReveal: () => console.log("Revealed!"),
 * });
 *
 * // Later:
 * frost.destroy();
 * ```
 */
export function createFrostReveal(
  container: HTMLElement,
  options: FrostRevealOptions,
): FrostRevealInstance {
  if (typeof window === "undefined") {
    // SSR: return noop
    return {
      destroy() {},
      getProgress: () => 0,
      setOpacity() {},
    };
  }

  // Create canvas element
  const canvas = document.createElement("canvas");
  canvas.style.position = "absolute";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.pointerEvents = "auto";

  // Ensure container is positioned
  const style = getComputedStyle(container);
  if (style.position === "static") {
    container.style.position = "relative";
  }

  container.appendChild(canvas);

  // Select renderer
  const rendererType = options.renderer ?? "auto";
  let renderer: FrostRenderer;

  if (rendererType === "webgl" || (rendererType === "auto" && isWebGLAvailable())) {
    try {
      renderer = createWebGLRenderer(canvas, options);
    } catch {
      // Fallback to canvas
      renderer = createCanvasRenderer(canvas, options);
    }
  } else {
    renderer = createCanvasRenderer(canvas, options);
  }

  // Create eraser controller
  const eraser: EraserController = createEraser(renderer, options);

  // Initialize
  renderer.init().then(() => {
    eraser.attach(canvas);
  });

  // Resize handler
  const onResize = () => renderer.resize();
  window.addEventListener("resize", onResize);

  return {
    destroy() {
      window.removeEventListener("resize", onResize);
      eraser.detach();
      renderer.destroy();
      canvas.remove();
    },
    getProgress() {
      return renderer.getProgress();
    },
    setOpacity(opacity: number) {
      renderer.setOpacity(opacity);
    },
  };
}

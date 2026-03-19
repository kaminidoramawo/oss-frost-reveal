import type { FrostRenderer, FrostRevealOptions, ResponsiveValue } from "./types";
import { resolveResponsive } from "./types";

export interface EraserController {
  /** Attach pointer event listeners to the target element */
  attach(target: HTMLElement): void;
  /** Detach all event listeners */
  detach(): void;
  /** Get current erase progress 0-1 */
  getProgress(): number;
}

export function createEraser(
  renderer: FrostRenderer,
  options: FrostRevealOptions,
): EraserController {
  const brushRadius: ResponsiveValue = options.brushRadius ?? {
    mobile: 35,
    desktop: 80,
  };
  const threshold: ResponsiveValue = options.revealThreshold ?? {
    mobile: 0.9,
    desktop: 0.85,
  };
  const breakpoint = options.breakpoint ?? 768;

  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;
  let revealed = false;
  let target: HTMLElement | null = null;

  function getCanvasCoords(e: PointerEvent): { x: number; y: number } {
    if (!target) return { x: 0, y: 0 };
    const rect = target.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function checkReveal() {
    if (revealed) return;
    const progress = renderer.getProgress();
    options.onProgress?.(progress);

    const currentThreshold = resolveResponsive(threshold, breakpoint);
    if (progress >= currentThreshold) {
      revealed = true;
      options.onReveal?.();
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (revealed) return;
    e.preventDefault();
    isDrawing = true;
    const { x, y } = getCanvasCoords(e);
    lastX = x;
    lastY = y;
    renderer.drawEraser(x, y);
    checkReveal();
  }

  function onPointerMove(e: PointerEvent) {
    if (!isDrawing || revealed) return;
    e.preventDefault();
    const { x, y } = getCanvasCoords(e);
    renderer.drawLine(lastX, lastY, x, y);
    lastX = x;
    lastY = y;
    checkReveal();
  }

  function onPointerUp() {
    isDrawing = false;
  }

  function onPointerLeave() {
    isDrawing = false;
  }

  return {
    attach(el: HTMLElement) {
      target = el;
      el.addEventListener("pointerdown", onPointerDown);
      el.addEventListener("pointermove", onPointerMove);
      el.addEventListener("pointerup", onPointerUp);
      el.addEventListener("pointerleave", onPointerLeave);
      el.style.touchAction = "none";
    },
    detach() {
      if (!target) return;
      target.removeEventListener("pointerdown", onPointerDown);
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerup", onPointerUp);
      target.removeEventListener("pointerleave", onPointerLeave);
      target = null;
    },
    getProgress() {
      return renderer.getProgress();
    },
  };
}

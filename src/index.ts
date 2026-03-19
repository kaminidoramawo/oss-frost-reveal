// Core types
export type {
  FrostRevealOptions,
  FrostRenderer,
  RendererType,
  ResponsiveValue,
} from "./core/types";
export { resolveResponsive } from "./core/types";

// Renderers
export { createCanvasRenderer } from "./core/canvas-renderer";
export { createWebGLRenderer, isWebGLAvailable } from "./core/webgl-renderer";

// Eraser
export { createEraser, type EraserController } from "./core/eraser";

// Vanilla API
export {
  createFrostReveal,
  type FrostRevealInstance,
} from "./vanilla/index";

// React (re-export for convenience — tree-shaken if unused)
export { FrostReveal, type FrostRevealProps } from "./react/FrostReveal";

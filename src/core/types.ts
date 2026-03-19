/** Renderer backend selection */
export type RendererType = "auto" | "webgl" | "canvas";

/** Responsive value — single number or separate mobile/desktop */
export type ResponsiveValue =
  | number
  | { mobile: number; desktop: number };

/** Resolve a ResponsiveValue for the current viewport */
export function resolveResponsive(
  value: ResponsiveValue,
  breakpoint = 768,
): number {
  if (typeof value === "number") return value;
  return typeof window !== "undefined" && window.innerWidth >= breakpoint
    ? value.desktop
    : value.mobile;
}

/** Options for creating a frost reveal instance */
export interface FrostRevealOptions {
  /** Condensation texture image URL */
  condensationSrc: string;
  /** Background image URL (shown after reveal) */
  backgroundSrc: string;
  /** Pre-blurred background URL (optional — if omitted, Canvas blur or shader blur is used) */
  blurredSrc?: string;
  /** Eraser brush radius in px (default: { mobile: 35, desktop: 80 }) */
  brushRadius?: ResponsiveValue;
  /** Fraction of area that must be erased to trigger reveal (default: { mobile: 0.9, desktop: 0.85 }) */
  revealThreshold?: ResponsiveValue;
  /** Condensation texture opacity 0-1 (default: 0.6) */
  condensationOpacity?: number;
  /** Blur amount in px for the frosted layer (default: 20) */
  blurAmount?: number;
  /** Renderer backend (default: "auto" — tries WebGL first, falls back to Canvas 2D) */
  renderer?: RendererType;
  /** Primary gradient color [r,g,b] 0-1 — used by WebGL renderer only */
  primaryColor?: [number, number, number];
  /** Secondary gradient color [r,g,b] 0-1 — used by WebGL renderer only */
  secondaryColor?: [number, number, number];
  /** Frost overlay opacity for WebGL (default: 0.35) */
  frostOpacity?: number;
  /** Max device-pixel-ratio for canvas resolution (default: 2) */
  maxDpr?: number;
  /** Responsive breakpoint in px (default: 768) */
  breakpoint?: number;
  /** Called with erase progress ratio 0-1 */
  onProgress?: (ratio: number) => void;
  /** Called when reveal threshold is reached */
  onReveal?: () => void;
}

/** Common interface for renderers (Canvas 2D and WebGL) */
export interface FrostRenderer {
  /** Initialize: load textures, set up canvas */
  init(): Promise<void>;
  /** Resize canvas to container dimensions */
  resize(): void;
  /** Draw a single eraser brush stroke at (x, y) in CSS px */
  drawEraser(x: number, y: number): void;
  /** Draw an interpolated eraser line between two points */
  drawLine(fromX: number, fromY: number, toX: number, toY: number): void;
  /** Get current erase progress 0-1 */
  getProgress(): number;
  /** Set global opacity for fade-out animation */
  setOpacity(opacity: number): void;
  /** Clean up all resources */
  destroy(): void;
}

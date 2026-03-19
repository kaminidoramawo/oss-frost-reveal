import { useRef, useEffect, type ReactNode } from "react";
import type { FrostRevealOptions, FrostRenderer } from "../core/types";
import { createCanvasRenderer } from "../core/canvas-renderer";
import { createWebGLRenderer, isWebGLAvailable } from "../core/webgl-renderer";
import { createEraser } from "../core/eraser";

export interface FrostRevealProps
  extends Omit<FrostRevealOptions, "onProgress" | "onReveal"> {
  /** Called with erase progress ratio 0-1 */
  onProgress?: (ratio: number) => void;
  /** Called when reveal threshold is reached */
  onReveal?: () => void;
  /** Content to render behind the frost overlay */
  children?: ReactNode;
  /** Additional className for the container */
  className?: string;
  /** Additional style for the container */
  style?: React.CSSProperties;
}

/**
 * React component that renders a frost/condensation overlay with eraser interaction.
 *
 * @example
 * ```tsx
 * import { FrostReveal } from "frost-reveal/react";
 *
 * function App() {
 *   return (
 *     <FrostReveal
 *       condensationSrc="/ketsuro.webp"
 *       backgroundSrc="/bg.webp"
 *       onReveal={() => console.log("Revealed!")}
 *     >
 *       <h1>Hidden content</h1>
 *     </FrostReveal>
 *   );
 * }
 * ```
 */
export function FrostReveal({
  condensationSrc,
  backgroundSrc,
  blurredSrc,
  brushRadius,
  revealThreshold,
  condensationOpacity,
  blurAmount,
  renderer: rendererType = "auto",
  primaryColor,
  secondaryColor,
  frostOpacity,
  maxDpr,
  breakpoint,
  onProgress,
  onReveal,
  children,
  className,
  style,
}: FrostRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FrostRenderer | null>(null);

  // Store callbacks in refs to avoid re-initializing on callback change
  const onProgressRef = useRef(onProgress);
  const onRevealRef = useRef(onReveal);
  onProgressRef.current = onProgress;
  onRevealRef.current = onReveal;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const options: FrostRevealOptions = {
      condensationSrc,
      backgroundSrc,
      blurredSrc,
      brushRadius,
      revealThreshold,
      condensationOpacity,
      blurAmount,
      renderer: rendererType,
      primaryColor,
      secondaryColor,
      frostOpacity,
      maxDpr,
      breakpoint,
      onProgress: (ratio) => onProgressRef.current?.(ratio),
      onReveal: () => onRevealRef.current?.(),
    };

    // Select renderer
    let renderer: FrostRenderer;
    if (
      rendererType === "webgl" ||
      (rendererType === "auto" && isWebGLAvailable())
    ) {
      try {
        renderer = createWebGLRenderer(canvas, options);
      } catch {
        renderer = createCanvasRenderer(canvas, options);
      }
    } else {
      renderer = createCanvasRenderer(canvas, options);
    }

    rendererRef.current = renderer;

    const eraser = createEraser(renderer, options);

    renderer.init().then(() => {
      eraser.attach(canvas);
    });

    const onResize = () => renderer.resize();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      eraser.detach();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [
    condensationSrc,
    backgroundSrc,
    blurredSrc,
    brushRadius,
    revealThreshold,
    condensationOpacity,
    blurAmount,
    rendererType,
    primaryColor,
    secondaryColor,
    frostOpacity,
    maxDpr,
    breakpoint,
  ]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ position: "relative", ...style }}
    >
      {children}
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "auto",
        }}
      />
    </div>
  );
}

import type { FrostRenderer, FrostRevealOptions, ResponsiveValue } from "./types";
import { resolveResponsive } from "./types";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export function createCanvasRenderer(
  canvas: HTMLCanvasElement,
  options: FrostRevealOptions,
): FrostRenderer {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context not available");

  const maxDpr = options.maxDpr ?? 2;
  const condensationOpacity = options.condensationOpacity ?? 0.6;
  const blurAmount = options.blurAmount ?? 20;
  const brushRadius: ResponsiveValue = options.brushRadius ?? {
    mobile: 35,
    desktop: 80,
  };
  const breakpoint = options.breakpoint ?? 768;

  let bgImg: HTMLImageElement | null = null;
  let blurImg: HTMLImageElement | null = null;
  let condensationImg: HTMLImageElement | null = null;

  // Erase tracking
  let erasedPixels = 0;
  let totalPixels = 0;
  let globalOpacity = 1;

  function getDpr(): number {
    return Math.min(window.devicePixelRatio || 1, maxDpr);
  }

  function getRadius(): number {
    return resolveResponsive(brushRadius, breakpoint);
  }

  /** Draw blurred background (uses ctx.filter or fallback downscale) */
  function drawBlurredBackground(w: number, h: number) {
    if (!ctx) return;

    if (blurImg) {
      // Pre-blurred image provided
      ctx.drawImage(blurImg, 0, 0, w, h);
      return;
    }

    if (!bgImg) return;

    // Try CSS filter blur
    const supportsFilter =
      typeof ctx.filter !== "undefined" && ctx.filter !== undefined;

    if (supportsFilter) {
      ctx.save();
      ctx.filter = `blur(${blurAmount}px)`;
      // Draw slightly larger to avoid blur edge artifacts
      const expand = blurAmount * 2;
      ctx.drawImage(bgImg, -expand, -expand, w + expand * 2, h + expand * 2);
      ctx.restore();
    } else {
      // Fallback: 3-step downscale blur
      const steps = 3;
      let sw = w;
      let sh = h;
      const tmpCanvas = document.createElement("canvas");
      const tmpCtx = tmpCanvas.getContext("2d");
      if (!tmpCtx) return;

      tmpCanvas.width = w;
      tmpCanvas.height = h;
      tmpCtx.drawImage(bgImg, 0, 0, w, h);

      for (let i = 0; i < steps; i++) {
        sw = Math.max(1, Math.floor(sw / 2));
        sh = Math.max(1, Math.floor(sh / 2));
        tmpCtx.drawImage(tmpCanvas, 0, 0, tmpCanvas.width, tmpCanvas.height, 0, 0, sw, sh);
        tmpCtx.drawImage(tmpCanvas, 0, 0, sw, sh, 0, 0, tmpCanvas.width, tmpCanvas.height);
      }

      ctx.drawImage(tmpCanvas, 0, 0, w, h);
    }
  }

  /** Draw condensation texture overlay */
  function drawCondensation(w: number, h: number) {
    if (!ctx || !condensationImg) return;
    ctx.save();
    ctx.globalAlpha = condensationOpacity;
    ctx.drawImage(condensationImg, 0, 0, w, h);
    ctx.restore();
  }

  /** Full redraw (background + condensation) */
  function redraw() {
    if (!ctx) return;
    const w = canvas.width / getDpr();
    const h = canvas.height / getDpr();

    ctx.save();
    ctx.setTransform(getDpr(), 0, 0, getDpr(), 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (globalOpacity < 1) {
      ctx.globalAlpha = globalOpacity;
    }

    drawBlurredBackground(w, h);
    drawCondensation(w, h);
    ctx.restore();
  }

  return {
    async init() {
      const promises: Promise<HTMLImageElement>[] = [
        loadImage(options.backgroundSrc),
        loadImage(options.condensationSrc),
      ];
      if (options.blurredSrc) {
        promises.push(loadImage(options.blurredSrc));
      }

      const results = await Promise.all(promises);
      bgImg = results[0];
      condensationImg = results[1];
      blurImg = results[2] ?? null;

      this.resize();
      redraw();
    },

    resize() {
      const parent = canvas.parentElement;
      if (!parent) return;

      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const dpr = getDpr();

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      totalPixels = w * h;
      // Note: don't reset erasedPixels on resize to preserve progress

      redraw();
    },

    drawEraser(x: number, y: number) {
      if (!ctx) return;
      const dpr = getDpr();
      const radius = getRadius();

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "destination-out";

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
      gradient.addColorStop(0.6, "rgba(0, 0, 0, 0.8)");
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Approximate erased area
      erasedPixels += Math.PI * radius * radius * 0.5;
    },

    drawLine(fromX: number, fromY: number, toX: number, toY: number) {
      const dx = toX - fromX;
      const dy = toY - fromY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const radius = getRadius();
      const step = Math.max(radius * 0.3, 1);
      const steps = Math.ceil(dist / step);

      for (let i = 0; i <= steps; i++) {
        const t = steps === 0 ? 0 : i / steps;
        this.drawEraser(fromX + dx * t, fromY + dy * t);
      }
    },

    getProgress() {
      if (totalPixels === 0) return 0;
      return Math.min(1, erasedPixels / totalPixels);
    },

    setOpacity(opacity: number) {
      globalOpacity = opacity;
      redraw();
    },

    destroy() {
      bgImg = null;
      blurImg = null;
      condensationImg = null;
      erasedPixels = 0;
      totalPixels = 0;
    },
  };
}

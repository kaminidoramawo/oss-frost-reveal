import * as twgl from "twgl.js";
import type { FrostRenderer, FrostRevealOptions, ResponsiveValue } from "./types";
import { resolveResponsive } from "./types";
import { vertexShader, fragmentShader } from "./shaders";

function loadImageBitmap(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load: ${src}`));
    img.src = src;
  });
}

export function createWebGLRenderer(
  canvas: HTMLCanvasElement,
  options: FrostRevealOptions,
): FrostRenderer {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
  });
  if (!gl) throw new Error("WebGL not available");

  const maxDpr = options.maxDpr ?? 2;
  const brushRadius: ResponsiveValue = options.brushRadius ?? {
    mobile: 35,
    desktop: 80,
  };
  const breakpoint = options.breakpoint ?? 768;
  const primaryColor = options.primaryColor ?? [0.733, 0.878, 0.953]; // #BBE0F3
  const secondaryColor = options.secondaryColor ?? [0.929, 0.867, 0.835]; // #EDDED6
  const frostOpacity = options.frostOpacity ?? 0.35;

  let programInfo: twgl.ProgramInfo | null = null;
  let bufferInfo: twgl.BufferInfo | null = null;
  let condensationTex: WebGLTexture | null = null;
  let maskTex: WebGLTexture | null = null;

  // Mask canvas (half resolution for performance)
  const maskCanvas = document.createElement("canvas");
  const maskCtx = maskCanvas.getContext("2d");

  let maskScale = 0.5;
  let globalOpacity = 1;
  let erasedPixels = 0;
  let totalPixels = 0;

  function getDpr(): number {
    return Math.min(window.devicePixelRatio || 1, maxDpr);
  }

  function getRadius(): number {
    return resolveResponsive(brushRadius, breakpoint);
  }

  function render() {
    if (!gl || !programInfo || !bufferInfo || !condensationTex || !maskTex)
      return;

    // Upload mask texture
    twgl.setTextureFromElement(gl, maskTex, maskCanvas, {
      wrap: gl.CLAMP_TO_EDGE,
      min: gl.LINEAR,
      mag: gl.LINEAR,
    });

    twgl.resizeCanvasToDisplaySize(canvas, getDpr());
    gl.viewport(0, 0, canvas.width, canvas.height);

    gl.useProgram(programInfo.program);
    twgl.setBuffersAndAttributes(gl, programInfo, bufferInfo);
    twgl.setUniforms(programInfo, {
      uCondensation: condensationTex,
      uMask: maskTex,
      uPrimaryColor: primaryColor,
      uSecondaryColor: secondaryColor,
      uFrostOpacity: frostOpacity,
      uGlobalOpacity: globalOpacity,
    });
    twgl.drawBufferInfo(gl, bufferInfo);
  }

  return {
    async init() {
      if (!gl || !maskCtx) return;

      // Compile shaders
      programInfo = twgl.createProgramInfo(gl, [vertexShader, fragmentShader]);

      // Full-screen quad
      bufferInfo = twgl.createBufferInfoFromArrays(gl, {
        position: { numComponents: 2, data: [-1, -1, 1, -1, -1, 1, 1, 1] },
        texcoord: { numComponents: 2, data: [0, 1, 1, 1, 0, 0, 1, 0] },
      });

      // Load condensation texture
      const condensationImg = await loadImageBitmap(options.condensationSrc);
      condensationTex = twgl.createTexture(gl, {
        src: condensationImg,
        wrap: gl.CLAMP_TO_EDGE,
        min: gl.LINEAR,
        mag: gl.LINEAR,
      });

      // Create initial white mask (all unrevealed)
      maskTex = twgl.createTexture(gl, {
        width: 1,
        height: 1,
        wrap: gl.CLAMP_TO_EDGE,
        min: gl.LINEAR,
        mag: gl.LINEAR,
      });

      this.resize();
    },

    resize() {
      if (!gl || !maskCtx) return;
      const parent = canvas.parentElement;
      if (!parent) return;

      const w = parent.clientWidth;
      const h = parent.clientHeight;

      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      maskCanvas.width = Math.floor(w * maskScale);
      maskCanvas.height = Math.floor(h * maskScale);

      // Fill mask white (unrevealed)
      maskCtx.fillStyle = "#fff";
      maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

      totalPixels = w * h;

      render();
    },

    drawEraser(x: number, y: number) {
      if (!maskCtx) return;
      const radius = getRadius() * maskScale;
      const mx = x * maskScale;
      const my = y * maskScale;

      maskCtx.save();
      maskCtx.globalCompositeOperation = "destination-out";

      const gradient = maskCtx.createRadialGradient(mx, my, 0, mx, my, radius);
      gradient.addColorStop(0, "rgba(0,0,0,1)");
      gradient.addColorStop(0.6, "rgba(0,0,0,0.8)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");

      maskCtx.fillStyle = gradient;
      maskCtx.beginPath();
      maskCtx.arc(mx, my, radius, 0, Math.PI * 2);
      maskCtx.fill();
      maskCtx.restore();

      const fullRadius = getRadius();
      erasedPixels += Math.PI * fullRadius * fullRadius * 0.5;

      render();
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
      render();
    },

    destroy() {
      if (gl) {
        if (condensationTex) gl.deleteTexture(condensationTex);
        if (maskTex) gl.deleteTexture(maskTex);
      }
      condensationTex = null;
      maskTex = null;
      programInfo = null;
      bufferInfo = null;
      erasedPixels = 0;
      totalPixels = 0;
    },
  };
}

/** Check if WebGL is available */
export function isWebGLAvailable(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

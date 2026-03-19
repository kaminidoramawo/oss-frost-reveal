# frost-reveal

Interactive frost/condensation overlay effect with eraser interaction. Wipe away the frost to reveal content underneath.

**Canvas 2D + WebGL dual renderer** — automatically falls back to Canvas 2D when WebGL is unavailable.

[日本語 README](./README.ja.md)

## Features

- Frost/condensation texture overlay with finger/cursor eraser interaction
- Canvas 2D and WebGL (TWGL) dual renderer with automatic fallback
- React component and Vanilla JS API
- Responsive brush radius and reveal threshold
- Progress tracking and reveal callback
- SSR-safe (`typeof window` check)
- Lightweight core (< 15KB gzipped)

## Installation

```bash
npm install frost-reveal
# or
pnpm add frost-reveal
# or
bun add frost-reveal
```

## Usage

### Vanilla JS

```typescript
import { createFrostReveal } from "frost-reveal/vanilla";

const frost = createFrostReveal(document.getElementById("app")!, {
  condensationSrc: "/ketsuro.webp",
  backgroundSrc: "/bg.webp",
  blurredSrc: "/bg-blur.webp", // optional — pre-blurred for better performance
  brushRadius: { mobile: 35, desktop: 80 },
  revealThreshold: { mobile: 0.9, desktop: 0.85 },
  onProgress: (ratio) => {
    console.log(`${Math.round(ratio * 100)}% erased`);
  },
  onReveal: () => {
    console.log("Fully revealed!");
  },
});

// Clean up
frost.destroy();
```

### React

```tsx
import { FrostReveal } from "frost-reveal/react";

function App() {
  return (
    <FrostReveal
      condensationSrc="/ketsuro.webp"
      backgroundSrc="/bg.webp"
      brushRadius={{ mobile: 35, desktop: 80 }}
      onReveal={() => console.log("Revealed!")}
      style={{ width: "100%", height: "100vh" }}
    >
      <h1>Hidden content behind frost</h1>
    </FrostReveal>
  );
}
```

## API Reference

### `createFrostReveal(container, options)`

Creates a frost reveal instance on a container element.

**Returns:** `FrostRevealInstance`

| Method | Description |
|--------|-------------|
| `destroy()` | Remove the overlay and clean up all resources |
| `getProgress()` | Get current erase progress (0-1) |
| `setOpacity(opacity)` | Set global overlay opacity for fade-out animation |

### `<FrostReveal />` (React)

React component wrapping the frost effect.

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `condensationSrc` | `string` | *required* | Condensation texture image URL |
| `backgroundSrc` | `string` | *required* | Background image URL (shown after reveal) |
| `blurredSrc` | `string` | — | Pre-blurred background URL (better performance) |
| `brushRadius` | `number \| { mobile, desktop }` | `{ mobile: 35, desktop: 80 }` | Eraser brush radius in px |
| `revealThreshold` | `number \| { mobile, desktop }` | `{ mobile: 0.9, desktop: 0.85 }` | Fraction of area to erase before reveal triggers |
| `condensationOpacity` | `number` | `0.6` | Condensation texture opacity (0-1) |
| `blurAmount` | `number` | `20` | Blur amount in px for frosted layer |
| `renderer` | `"auto" \| "webgl" \| "canvas"` | `"auto"` | Renderer backend selection |
| `primaryColor` | `[r, g, b]` | `[0.733, 0.878, 0.953]` | Primary gradient color (WebGL only, 0-1) |
| `secondaryColor` | `[r, g, b]` | `[0.929, 0.867, 0.835]` | Secondary gradient color (WebGL only, 0-1) |
| `frostOpacity` | `number` | `0.35` | Frost overlay opacity (WebGL only) |
| `maxDpr` | `number` | `2` | Max device-pixel-ratio for canvas resolution |
| `breakpoint` | `number` | `768` | Responsive breakpoint in px |
| `onProgress` | `(ratio: number) => void` | — | Called with erase progress (0-1) |
| `onReveal` | `() => void` | — | Called when reveal threshold is reached |

### React-only Props

| Prop | Type | Description |
|------|------|-------------|
| `children` | `ReactNode` | Content to render behind the frost overlay |
| `className` | `string` | Additional className for the container |
| `style` | `CSSProperties` | Additional style for the container |

## How It Works

1. A frosted overlay (blurred background + condensation texture) covers the container
2. The user wipes the frost by moving their finger/cursor over the overlay
3. Erased areas reveal the clear content underneath
4. When enough area is erased (configurable threshold), `onReveal` fires

### Renderer Selection

- **`"auto"`** (default): Tries WebGL first, falls back to Canvas 2D
- **`"webgl"`**: Forces WebGL (throws if unavailable)
- **`"canvas"`**: Forces Canvas 2D

The WebGL renderer uses TWGL.js for a shader-based approach with better performance on supported devices. The Canvas 2D renderer uses `globalCompositeOperation: "destination-out"` for the eraser effect with CSS filter blur.

## Browser Support

- Chrome 69+
- Firefox 62+
- Safari 12+
- Edge 79+
- iOS Safari 12+

## License

MIT

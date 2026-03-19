- [ ] ADD ISSUE
- [x] GO
- [ ] DONE

---

## Goal

結露エフェクト（消しゴムインタラクション）を汎用NPMパッケージ `frost-reveal` としてゼロから構築する。Canvas 2D + WebGL（TWGL）デュアル実装。React / Vanilla JS 両対応。README は英語・日本語。

## Source

移植元: `event.kmdr.app_yurakucho-marui`
- `src/components/OpeningSection/OpeningSection.tsx` — Canvas 2D実装（本番稼働中）
- `src/lib/webgl/opening-renderer.ts` — WebGLレンダラー（未使用だが完成済み）
- `src/lib/webgl/opening-shaders.ts` — vertex/fragment shader

## Repo

- GitHub: `kaminidoramawo/oss-frost-reveal`
- Remote: `git@github.com:kaminidoramawo/oss-frost-reveal.git`
- 開発ディレクトリ: `.temp/oss-frost-reveal/`

## Package Structure

```
.temp/oss-frost-reveal/
├── src/
│   ├── index.ts                  # barrel export
│   ├── core/
│   │   ├── types.ts              # 型定義
│   │   ├── eraser.ts             # 消しゴム（ブラシ）ロジック
│   │   ├── canvas-renderer.ts    # Canvas 2D レンダラー
│   │   ├── webgl-renderer.ts     # WebGL レンダラー（TWGL）
│   │   └── shaders.ts            # GLSL shaders
│   ├── react/
│   │   ├── FrostReveal.tsx       # React コンポーネント
│   │   └── index.ts
│   └── vanilla/
│       └── index.ts              # createFrostReveal() API
├── README.md                     # English
├── README.ja.md                  # 日本語
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── biome.json
├── .gitignore
└── LICENSE                       # MIT
```

## Tasks

### Phase 1: 基盤セットアップ
1. `package.json` — name, exports, peerDeps, scripts
2. `tsconfig.json` — strict, jsx: react-jsx
3. `tsup.config.ts` — ESM + CJS dual build, dts
4. `biome.json` — lint/format設定
5. `.gitignore`, `LICENSE` (MIT)

### Phase 2: コアロジック
6. `src/core/types.ts` — FrostRevealOptions, RendererInterface
7. `src/core/eraser.ts` — ブラシ描画、進捗計算、ポインタイベント処理
8. `src/core/canvas-renderer.ts` — Canvas 2D（OpeningSectionから移植）
9. `src/core/shaders.ts` — GLSL（opening-shaders.tsから移植）
10. `src/core/webgl-renderer.ts` — WebGL（opening-renderer.tsから移植）

### Phase 3: API
11. `src/vanilla/index.ts` — createFrostReveal(container, options)
12. `src/react/FrostReveal.tsx` — <FrostReveal /> コンポーネント
13. `src/index.ts` — barrel export

### Phase 4: ドキュメント
14. `README.md` — English（install, usage, API reference, browser compat）
15. `README.ja.md` — 日本語

### Phase 5: ビルド検証
16. `bun run build` で dist/ 生成確認
17. git init + push to origin

## Exports Map

```json
{
  "exports": {
    ".": { "import": "./dist/index.mjs", "require": "./dist/index.cjs", "types": "./dist/index.d.ts" },
    "./react": { "import": "./dist/react/index.mjs", "require": "./dist/react/index.cjs", "types": "./dist/react/index.d.ts" },
    "./vanilla": { "import": "./dist/vanilla/index.mjs", "require": "./dist/vanilla/index.cjs", "types": "./dist/vanilla/index.d.ts" }
  }
}
```

## API Design

```typescript
// Vanilla
const frost = createFrostReveal(container, {
  condensationSrc: "/ketsuro.webp",
  backgroundSrc: "/bg.webp",
  blurredSrc: "/bg-blur.webp",        // optional
  brushRadius: { mobile: 35, desktop: 80 },
  revealThreshold: { mobile: 0.9, desktop: 0.85 },
  onProgress: (ratio) => {},
  onReveal: () => {},
  renderer: "auto",                    // "auto" | "webgl" | "canvas"
});
frost.destroy();

// React
<FrostReveal
  condensationSrc="/ketsuro.webp"
  backgroundSrc="/bg.webp"
  brushRadius={{ mobile: 35, desktop: 80 }}
  onReveal={() => {}}
>
  <h1>Hidden content</h1>
</FrostReveal>
```

## Notes

- peerDependencies: `react >= 18`（react/ サブパスのみ）
- `twgl.js` は bundled（peerではない）
- GSAP非依存: リビールアニメーションは `onReveal` コールバックで利用側に委譲
- バンドルサイズ目標: core < 15KB gzipped
- Canvas 2D fallback: WebGL非対応時に自動切替（`renderer: "auto"`）
- SSR-safe: `typeof window` チェック

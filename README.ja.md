# frost-reveal

結露（くもりガラス）エフェクトを指やカーソルで拭き取って、隠されたコンテンツを表示するインタラクティブなオーバーレイ。

**Canvas 2D + WebGL デュアルレンダラー** — WebGL非対応環境では自動的にCanvas 2Dにフォールバック。

[English README](./README.md)

## 特徴

- 結露テクスチャオーバーレイ + 指/カーソルによる消しゴムインタラクション
- Canvas 2D / WebGL (TWGL) デュアルレンダラー（自動フォールバック）
- React コンポーネント & Vanilla JS API
- レスポンシブ対応（ブラシサイズ・リビール閾値）
- 進捗トラッキング & リビールコールバック
- SSR-safe（`typeof window` チェック）
- 軽量コア (< 15KB gzipped)

## インストール

```bash
npm install frost-reveal
# or
pnpm add frost-reveal
# or
bun add frost-reveal
```

## 使い方

### Vanilla JS

```typescript
import { createFrostReveal } from "frost-reveal/vanilla";

const frost = createFrostReveal(document.getElementById("app")!, {
  condensationSrc: "/ketsuro.webp",
  backgroundSrc: "/bg.webp",
  blurredSrc: "/bg-blur.webp", // 任意 — 事前にぼかした画像を渡すとパフォーマンス向上
  brushRadius: { mobile: 35, desktop: 80 },
  revealThreshold: { mobile: 0.9, desktop: 0.85 },
  onProgress: (ratio) => {
    console.log(`${Math.round(ratio * 100)}% 消去`);
  },
  onReveal: () => {
    console.log("リビール完了！");
  },
});

// クリーンアップ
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
      onReveal={() => console.log("リビール完了！")}
      style={{ width: "100%", height: "100vh" }}
    >
      <h1>結露の奥に隠されたコンテンツ</h1>
    </FrostReveal>
  );
}
```

## API リファレンス

### `createFrostReveal(container, options)`

コンテナ要素にフロストリビールエフェクトを作成する。

**戻り値:** `FrostRevealInstance`

| メソッド | 説明 |
|---------|------|
| `destroy()` | オーバーレイを削除し、全リソースをクリーンアップ |
| `getProgress()` | 現在の消去進捗を取得（0-1） |
| `setOpacity(opacity)` | フェードアウト用にオーバーレイの透明度を設定 |

### `<FrostReveal />` (React)

フロストエフェクトをラップするReactコンポーネント。

### オプション

| オプション | 型 | デフォルト | 説明 |
|-----------|------|---------|------|
| `condensationSrc` | `string` | *必須* | 結露テクスチャ画像URL |
| `backgroundSrc` | `string` | *必須* | 背景画像URL（リビール後に表示） |
| `blurredSrc` | `string` | — | 事前ぼかし済み背景URL（パフォーマンス向上） |
| `brushRadius` | `number \| { mobile, desktop }` | `{ mobile: 35, desktop: 80 }` | 消しゴムブラシの半径(px) |
| `revealThreshold` | `number \| { mobile, desktop }` | `{ mobile: 0.9, desktop: 0.85 }` | リビール発火に必要な消去割合 |
| `condensationOpacity` | `number` | `0.6` | 結露テクスチャの不透明度(0-1) |
| `blurAmount` | `number` | `20` | フロストレイヤーのぼかし量(px) |
| `renderer` | `"auto" \| "webgl" \| "canvas"` | `"auto"` | レンダラー選択 |
| `primaryColor` | `[r, g, b]` | `[0.733, 0.878, 0.953]` | プライマリグラデーション色(WebGLのみ, 0-1) |
| `secondaryColor` | `[r, g, b]` | `[0.929, 0.867, 0.835]` | セカンダリグラデーション色(WebGLのみ, 0-1) |
| `frostOpacity` | `number` | `0.35` | フロストオーバーレイ不透明度(WebGLのみ) |
| `maxDpr` | `number` | `2` | Canvas解像度の最大デバイスピクセル比 |
| `breakpoint` | `number` | `768` | レスポンシブブレークポイント(px) |
| `onProgress` | `(ratio: number) => void` | — | 消去進捗コールバック(0-1) |
| `onReveal` | `() => void` | — | リビール閾値到達時のコールバック |

### React専用Props

| Prop | 型 | 説明 |
|------|------|------|
| `children` | `ReactNode` | フロストオーバーレイの背後に表示するコンテンツ |
| `className` | `string` | コンテナの追加className |
| `style` | `CSSProperties` | コンテナの追加スタイル |

## 仕組み

1. フロスト化されたオーバーレイ（ぼかし背景 + 結露テクスチャ）がコンテナを覆う
2. ユーザーが指/カーソルでフロストを拭き取る
3. 消去された部分からクリアなコンテンツが見える
4. 十分な面積が消去されると（閾値は設定可能）`onReveal` が発火

### レンダラー選択

- **`"auto"`** (デフォルト): WebGLを試行し、非対応ならCanvas 2Dにフォールバック
- **`"webgl"`**: WebGLを強制（非対応時はエラー）
- **`"canvas"`**: Canvas 2Dを強制

WebGLレンダラーはTWGL.jsによるシェーダーベースのアプローチで、対応デバイスでより高いパフォーマンスを発揮。Canvas 2Dレンダラーは `globalCompositeOperation: "destination-out"` とCSSフィルターblurで消しゴムエフェクトを実現。

## ブラウザ対応

- Chrome 69+
- Firefox 62+
- Safari 12+
- Edge 79+
- iOS Safari 12+

## ライセンス

MIT

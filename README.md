# Magoten / マゴテン

A pixel-art action adventure by 果糖 (Kato). A hero turns into a backscratcher and saves a kingdom from fleas. The shift in form changes the way you fight, and the adventure later takes you through a purple gate into another world.

[Play the current public edition](https://takkaspringer.github.io/magoten/)

## Quick start

The game interface is in Japanese. Select **はじめる** (Start), then **つぎへ** (Next) or **スキップ** (Skip). Walk up to the baker to start the first rescue.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | Arrow keys or WASD | On-screen directional pad |
| Hit a flea | Click when it lands and shows white marks | Tap when it lands |
| Scratch an itch | Drag back and forth over the glowing spot | Swipe back and forth over the glowing spot |
| Activate Fever from level 5 | F when the gauge is full | Tap the Fever button |

**つづきから** resumes your progress in the same browser. **せってい** opens the audio and motion settings. After the kingdom ending, choose **街へもどる** and follow the story to the purple gate.

## Build

Use Node.js 24, the version used by the Pages workflow.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The production build is in `dist/`. Its relative asset paths support deployment below a site path. The linked GitHub Pages edition is deployed from `main`.

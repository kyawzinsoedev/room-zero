# Room Zero

A frontend 3D puzzle game built with React, TypeScript, Vite and Three.js. Escape Mode contains four rooms. Detective Mode contains two investigations. Each mode keeps its own local progress.

## Run

Use Node.js 22.12+ or 24 LTS and install Google Chrome for Playwright.

```sh
npm ci
npm run dev
npm run build
npm run preview
npm test -- --workers=1
```

Open the address printed by Vite after running `npm run dev`. The build includes TypeScript checking. No separate lint script is configured. Run a single spec with `npm test -- tests/gameplay-views.spec.ts`.

## Play

Choose **New Game**, **Select Level**, or **Game Modes → Detective**. **Continue** restores the most recent available attempt. Completion unlocks the following level or case. Confirmed resets apply to the mode named in the dialog.

Drag or swipe to look, and click or tap a prop or marker to inspect it. Focus the scene to use the arrow keys and **+ / −**. Toggle markers in the gameplay toolbar. Keyboard users can still focus markers when they are hidden visually.

During gameplay, the **Classic View / Immersive View** button switches the presentation and remembers the selection. In Immersive View, use **Tools** to collapse the toolbar and **Panels** for objectives, hints and additional controls. Mobile tools open sheets. Fullscreen is optional and uses the browser's fullscreen API.

Audio starts after a trusted gesture. The entry cue plays when a room or case starts or resumes from the menu. Room ambience and effects use the saved volume and mute settings. Graphics settings and reduced motion apply to both views.

## Develop

Read [AGENTS.md](AGENTS.md), then use [GAME_CATALOG.md](GAME_CATALOG.md) to find the relevant content and tests. [ARCHITECTURE.md](ARCHITECTURE.md) describes module boundaries, save compatibility and minimal registration examples. Update the catalog when moving or extending a reusable system.

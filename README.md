# ORBITAL

A browser sky for moving through star systems, reading what is published and what is drawn, and generating worlds that rebuild from a seed.

## Run

```bash
npm install
npm run dev
```

Open the local URL Vite prints. `npm run verify` checks that a seed rebuilds and that a circular orbit sits on the expected axes. `npm run build` typechecks and writes `dist`. `npm run preview` serves that build.

## Look around

Drag to orbit. Scroll or pinch to move closer. Click a body to read it, and click it again to approach. The names along the bottom approach directly. WASD flies, Shift is faster, Q and E move up and down. Escape closes a panel, then leaves free flight, then returns to the system. Sound stays off until you turn it on.

Sol, 51 Pegasi, and TRAPPIST-1 are demonstration systems. Figures marked Observed are rounded published values. Interpretive marks a model or a drawing. Synthetic marks a world made in the forge. The same seed and the same settings rebuild the same world. Saves, favorites, history, and settings stay in this browser.

## Deploy

The app is a static Vite build. [vercel.json](vercel.json) sets the build command, the `dist` output, and a rewrite to `index.html`.

```bash
npm run build
npx vercel
```

No environment variables and no backend are required.

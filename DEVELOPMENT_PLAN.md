# Development plan

Checked items were exercised in this workspace: TypeScript, the determinism script, a production build when noted below, and a headless Chrome pass of the scene and the panels. Gesture hardware and a live Vercel project were not part of that pass.

## 1. Audit and records

- [x] Repository started from a title-only README.
- [x] PRODUCT.md, PRODUCT_SPEC.md, ARCHITECTURE.md, this plan.

## 2. Foundation

- [x] Vite, React, TypeScript, the scene canvas, loading veil, and the instrument bar.
- [x] Camera: drag, wheel, pinch distance, click, second click, WASD, Shift, Q/E, Escape.

## 3. Rendering

- [x] Surface, cloud, atmosphere, corona, and ring shaders.
- [x] Instanced stars, optional nebula, impostors, segment LOD, pixel-ratio cap, dispose on unmount.
- [x] High, Medium, Low, Auto, and performance mode.
- [x] Sol overview, Earth, Jupiter, and Saturn were drawn in headless WebGL and read back as images.

## 4. Exploration

- [x] Sol, 51 Pegasi, and TRAPPIST-1 with moons and orbits.
- [x] Approach, system switch, and the reading panel, including provenance words.

## 5. Generator

- [x] Deterministic rebuild (`npm run verify`).
- [x] Live workshop preview, schematic worker image, save, export control, import parser.

## 6. Discovery

- [x] Catalog filters and rows, favorites, approach history.
- [x] IndexedDB round-trip: a saved world, a kept body, and a visit survived reload.

## 7. Polish

- [x] Boot and plaque motion, reduced-motion flag, original synthesised sound that stays off until the control.
- [x] 390×844 layout with no horizontal page scroll.
- [ ] Pinch and drag were implemented; they were not driven on a touch device.

## 8. Release

- [x] `tsc --noEmit` clean during implementation.
- [x] `npm run build` completed on 16 Dec 2026, 21:52 Moscow (18:52 UTC). The main chunk is the engine and Three.js, about 1.3 MB minified.
- [x] `vercel.json` SPA rewrite.
- [ ] A Vercel project was not created from this workspace. Deploy steps are in README.md.

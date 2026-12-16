# ORBITAL architecture

The scene, the records, and the interface are separate. A body is a typed record. The renderer does not know whether the record was published or generated.

## Layout

- `src/data` holds types, formatting, and the three demonstration systems.
- `src/engine/procedural` builds a world from a `ForgeInput`. Hashing is deterministic. `Math.random` is not used there.
- `src/engine/orbits` solves a simplified Kepler problem and maps it into a y-up scene. AU and kilometre orbits use compressed display scales.
- `src/engine/scene` advances a module clock, lays out positions, and draws the star field and nebula.
- `src/engine/shaders` owns the GLSL for surface, clouds, atmosphere, corona, rings, stars, and dust.
- `src/engine/planets` turns records into meshes, with level of detail and disposal.
- `src/engine/quality` maps High, Medium, and Low onto star count, noise octaves, segments, nebula, and pixel ratio.
- `src/features/exploration` is the canvas and the camera rig.
- `src/features/planet-generator` is the forge panel.
- `src/features/discovery` is the catalog.
- `src/store` is the Zustand session plus IndexedDB (`orbital` / `kv` / `state`).
- `src/workers` draws a CPU schematic for synthetic bodies only.
- `src/audio` synthesizes a quiet bed in Web Audio. It starts only after the Sound control.

## Clock and camera

Simulation days live in a module, not in React state, so the frame loop does not re-render the tree. The camera is a custom rig. Orbit mode stores a spherical offset around the focused body or the system origin. Free flight copies the pose when WASD begins and restores a sphere when it ends. Approach eases with `1 - exp(-dt * 7)` and, for a planet, aims the camera at the day side.

## Drawing

Shader materials use GLSL 1 style. Three.js upgrades them. Logarithmic depth is declared in each shader because the near plane is 0.08 and the star shell sits past 2000 units. The renderer uses ACES and sRGB. `@react-three/drei` contributes `PerformanceMonitor` only. Stars are one instanced mesh. Gas giants and ice giants do not get a separate cloud shell; their bands are the surface.

## Honesty

`record` says whether the body exists in a published system. Each measurement has its own provenance. Surface drawings of published bodies are interpretive. Import parses a `ForgeInput` and rebuilds, so a file cannot label itself observed.

## Deploy

Vite builds to `dist`. `vercel.json` rewrites every path to `index.html`. There is no server.

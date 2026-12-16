# ORBITAL product spec

ORBITAL is a browser experience for moving through star systems. The scene is the product. Panels exist to read a body, change system, generate a world, or keep a local record.

## Visitor

An adult at a desktop, sometimes a phone. No account. English interface. Astronomy is optional. The visitor must be able to tell a published measurement from a drawing or a generated world.

## Exploration

- Drag orbits the camera. Scroll or pinch moves closer and farther.
- Click a body to read it. Click it again within 320 ms, or double-click, to approach. The name row approaches directly.
- WASD flies. Shift is faster. Q and E move up and down. Escape closes a panel, then leaves free flight, then steps back to the system view.
- Time runs at 2, 12, 80, or 400 days per second, or paused. Orbits follow a simplified Kepler solver. Sizes and distances are compressed for looking; the reading still shows the stored figure.
- Sol, 51 Pegasi, and TRAPPIST-1 ship as demonstration systems. Saved worlds appear in the same row.

## Reading

A selected body shows name, class, record, radius, mass, temperature, gravity, day, tilt, orbit, atmosphere, surface, and rings when present. Each figure carries Observed, Interpretive, or Synthetic. Generated worlds say they are not published observations. The worker map under a synthetic body is a schematic, not the live shader and not a photograph.

## Generator

Seed, class, climate, relief, clouds, atmosphere, temperature, tilt, day length, satellites, and rings. The same seed and the same settings rebuild the same world. Case of the seed does not change the world. Structural size comes from the seed and class, so a cloud slider does not reshuffle the radius. Save up to 24 worlds in this browser. Export and import a JSON file shaped as `{ format: "orbital-world", version: 1, input }`. Import rebuilds from the input and cannot claim an observed record.

## Collection

Catalog with search, class, kept, studied, and published or synthetic. Favorites, studied bodies, and the last 40 approaches stay in IndexedDB with the settings. Sound is not stored, and it stays off until the Sound control is used.

## Graphics

High, Medium, and Low, plus Auto and a performance mode that forces Low. Auto starts lower on a narrow screen, a coarse pointer, or a modest device, and can step down if the frame rate falls. Stars are instanced. Planet meshes drop segments with angular size. Pixel ratio is capped. Materials and geometries are disposed on unmount. The only texture is a small shared impostor used when a body is far away.

## Acceptance

The app builds, three systems can be flown, planets and rings draw, the camera and the reading panel work, a seed rebuilds, a save survives reload, the catalog and history work, and a 390 px width does not scroll sideways.

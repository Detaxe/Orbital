# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Confirmed by the brief: React, TypeScript, Vite, Three.js through React Three Fiber, @react-three/drei where it earns its place, custom GLSL, GSAP, Zustand, IndexedDB, Web Workers. Browser-only. No paid APIs, no required backend. Deploy target named in the brief: Vercel.

Inferred and labeled: `idb` wraps IndexedDB. `@fontsource/atkinson-hyperlegible` self-hosts the reading face. No UI kit. Bloom was not added; the star’s corona shader is the glow.

## Users

Inferred from the brief. Primary visitor: an adult at a desktop (keyboard and pointer), sometimes a phone (touch), who opens a browser to explore a star system rather than to read a document or complete a transaction. Prior knowledge of astronomy is optional. They need to tell observed measurements from artistic or generated appearance. Frequency is a sitting of exploration, not a daily operations tool. No named organization, role, or account model.

## Product Purpose

ORBITAL is a browser experience for moving through star systems, approaching planets and moons, reading their characteristics, generating deterministic worlds, and keeping a local record of what was visited, favored, and saved. Success is a session in which those actions work on several systems, the scene remains the subject, and fictional parameters are never presented as published science.

## Positioning

The mechanism is a single planetary renderer driven by typed body records: the same surface, atmosphere, cloud, and ring shaders draw published systems and seed-generated worlds, and every record carries a provenance of observed, interpretive, or synthetic. A gallery of unrelated models, or a dashboard about space, does not have that mechanism.

## Operating Context

One sitting in a desktop browser, with a reduced mobile path. Local persistence only (IndexedDB). Sound stays off until a gesture. Graphics quality can drop on small screens and weaker GPUs. No login, no network data source required after the app is loaded.

## Capabilities and Constraints

Required capabilities, from the brief:

- Space exploration: free camera, travel between bodies, zoom, orbit, system switching, click select, double-click focus, visible orbits, rotation, distance-aware scale, cinematic transitions, return to system view.
- Pointer: drag orbits, scroll zooms, click selects, double-click focuses. Keys: WASD flies, Shift accelerates, Escape steps back or closes a panel. Touch equivalents on small screens.
- Body classes: rocky, terrestrial, gas giant, ice giant, ice world, desert, ocean, volcanic, barren moon. Configurable radius, surface, palette, relief, clouds, atmosphere, temperature, light, spin, tilt, rings, satellites.
- At least three systems: a solar system, a gas-giant system, an unusual exoplanet system. Typed data, not values buried in components. Simplified Keplerian motion. Distances and sizes may be visually compressed; relative traits stay consistent.
- Selection panel: name, class, radius, mass, temperature, gravity, day length, orbital period, atmosphere, surface. Observed and fictional values stay distinct.
- Generator: seed, category, parameters, climate and surface, atmosphere and clouds, lighting, rings and moons, instant preview, regenerate with the same seed, save, export and import. Same seed and parameters must match.
- Discovery: catalog, studied objects, favorites, visit history, saved systems, discovery cards, type filters. Local only.
- Interface states: loading, exploration start, system overview, selected body, close approach, free flight, information panel, generator, catalog. Settings for quality, effect intensity, animation speed, camera, performance mode. Three graphics profiles: High, Medium, Low.
- Optional original ambient audio, off by default.
- Performance: instancing, LOD, frustum culling, draw-call discipline, no simultaneous load of every heavy texture, lazy paths, dynamic quality, pixel-ratio cap, GPU disposal, workers for heavy CPU work.

Constraints: no paid services; no claim that a procedural picture is a spacecraft photograph; no placeholder in a primary path.

Undecided, left open: accounts, sharing beyond JSON import/export, a specific scientific catalog version beyond the rounded values shipped with the three demonstration systems.

## Brand Commitments

Name: ORBITAL. Binding visual constraints from the brief, not a designed system: the scene leads; interface is minimal, with thin rules and translucent panels; deep black space; photoreal aim for planets (atmosphere, clouds, rings, PBR-style response); no cartoon, no acid palette, no stock game-asset look, no SaaS component kit as the design, no purple-blue dashboard, no emoji as icons, no empty controls, no decoration without a job, no static image standing in for the scene, no flat colored sphere presented as a finished planet.

Voice: precise, quiet, willing to say when a figure is published, interpretive, or generated. Language of the interface follows the brief (Russian request); interface copy is English for astronomical proper names and short instrument labels, with Russian only if a later decision says so. Inferred: English UI, because the product name and scientific labels in the brief are English and no locale was specified. Reopen if a Russian interface is required.

## Evidence on Hand

No photographs, textures, audio files, logos, testimonials, or partner marks are in the repository. The repository at audit contained only a title line in README.md. Demonstration astronomy figures will be rounded published values, labeled observed, or explicitly interpretive/synthetic. Nothing else may be invented as a measurement, review, price, or citation.

## Product Principles

- The sky is the product; panels appear only to support a look, a choice, or a reading.
- One renderer, many records. Generated worlds and published systems share the same drawing path.
- Say what is known. Separate observed numbers, interpretive appearance, and synthetic bodies.
- Motion explains travel. A transition is a flight, not a cut between screens.
- Quality degrades by profile, not by removing the ability to explore.

## Accessibility & Inclusion

Inferred from the brief’s keyboard, touch, and responsive requirements, plus a floor for a visual product: named controls, visible focus, text that remains readable on translucent panels, no horizontal page scroll, touch targets that can be used on a phone, and a reduced-motion path that cuts nonessential camera theatrics and continuous decorative motion. No conformance claim is made here.

---
name: ORBITAL
description: A night sky you can fly, with a quiet instrument panel.
colors:
  ground: "#07080b"
  panel: "#12110f"
  ink: "#f4f0e6"
  secondary: "#c9c3b6"
  lamp: "#e8a85a"
  error: "#ffb4a8"
  selection-ink: "#1a1208"
  line: "rgba(244, 240, 230, 0.18)"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible, Segoe UI, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0em"
  title:
    fontFamily: "Atkinson Hyperlegible, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
  body:
    fontFamily: "Atkinson Hyperlegible, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Atkinson Hyperlegible, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.14em"
rounded:
  none: "0px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
    height: "44px"
  button-current:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.lamp}"
    rounded: "{rounded.none}"
    padding: "8px 12px"
    height: "44px"
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px"
    height: "44px"
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "24px"
---

# Design System: ORBITAL

## Overview

**Creative North Star: "The Open Dome"**

The room is the night. The visitor stands under an open observatory and the sky does the talking. Type is the color of paper, the current choice is a single lamp, and the panels are flat plates laid on the dark, not glass and not cards.

Density stays low. Controls sit in two strips, top and bottom, and a reading opens beside the body it describes. Motion is a flight or a short rise of that plate. Reduced motion cuts the flight ease, the boot fade, and the dust drift.

**Key Characteristics:**

- The sky occupies the viewport. Interface strips do not become a dashboard.
- One lamp color marks the current system, the current body, and provenance words.
- Corners are square. Depth is the scene, not a shadow.
- Atkinson Hyperlegible is the only face, including the wordmark.
- Published, interpretive, and synthetic are said in words, not in a color code alone.

## Colors

The palette is a dark ground, paper ink, a warm lamp, and a clay error.

### Primary

- **Lamp** (#e8a85a): the current tab, the current body name, provenance words, the focus ring, and the selection circle in the sky. It is not a fill for large areas.

### Neutral

- **Ground** (#07080b): the page, the canvas clear, and text fields.
- **Panel** (#12110f): instrument plates at 90% opacity, `rgba(18, 17, 15, 0.9)`.
- **Ink** (#f4f0e6): body text, headings, and the idle orbit lines.
- **Secondary** (#c9c3b6): definitions, notes, hints, and legends.
- **Line** (rgba(244, 240, 230, 0.18)): the 1px rule on buttons, fields, and plates.
- **Error** (#ffb4a8): a failed import or a storage note.
- **Selection ink** (#1a1208): text when the lamp is the selection background.

### Named Rules

**The Lamp Rule.** #e8a85a marks a current choice or a provenance word. It does not paint buttons, planets, or headings by default.

## Typography

**Display Font:** Atkinson Hyperlegible (with Segoe UI, sans-serif)
**Body Font:** Atkinson Hyperlegible (with Segoe UI, sans-serif)

**Character:** One face, chosen for reading at night against a bright planet. No second family and no monospace costume.

### Hierarchy

- **Display** (700, 2.25rem, 1.1): the body or system being read. On viewports at or below 720px it is 1.75rem.
- **Title** (700, 1.25rem, 1.2): a section inside a plate, such as Recent approaches.
- **Body** (400, 1rem, 1.45): paragraphs, definitions, and controls. Inputs inherit it so a phone does not zoom the field.
- **Label** (400, 1rem, 0.14em tracking): the wordmark ORBITAL only.

### Named Rules

**The One Face Rule.** Do not introduce a second type family for numbers, labels, or code.

## Layout

The canvas is the full viewport. The top strip holds the wordmark, time, systems, and actions, and scrolls inside itself. The bottom strip is the bodies in view and scrolls inside itself. A plate sits from 7.5rem below the top to 5.5rem above the bottom on a wide screen, 28rem wide, on the right. At 720px and below the plate becomes a sheet above the name row, inset 0.5rem, and the hint hides. Page overflow stays hidden. Safe-area insets pad the strips.

Spacing on the plates uses 8px, 12px, 16px, and 24px. The definition list is two columns, 8.5rem and the rest, and one column on a narrow screen.

## Elevation & Depth

Surfaces are flat. There is no drop shadow and no backdrop blur. A plate is a translucent rectangle and a 1px rule. Depth belongs to the sky: logarithmic depth, atmosphere, and the flight of the camera.

### Named Rules

**The Flat Plate Rule.** Do not add a shadow, a blur, or a glow behind interface plates.

## Shapes

Corners are square (`border-radius: 0`). Rules are 1px. The selection mark in the sky is a thin ring facing the camera, not a filled badge. Orbit lines are hairlines.

## Components

### Buttons

- **Shape:** square corners, 1px line, minimum height 44px, padding 8px 12px.
- **Default:** panel fill, ink text.
- **Current:** lamp text and a lamp border when `aria-current` is set, or when a radio inside a choice is checked.
- **Focus:** 2px lamp outline, 2px offset.

### Navigation

The wordmark returns to the system overview. System names and actions share one scrolling row. The current system uses the lamp. On a narrow screen the row scrolls; the page does not.

### Panels

Reading, catalog, forge, and settings share the plate. The heading is the name of the thing, with Close on the same row. Long readings scroll inside the plate.

### Inputs

Fields use the ground color, a 1px line, and the body size. Range controls use the lamp as the accent. A choice is a real radio or checkbox inside a label, not a picture of one.

### Bodies

The bottom row is a sequence of names. A moon is the same control, slightly indented. The current body uses the lamp border.

## Do's and Don'ts

### Do:

- **Do** keep the sky visible when a plate is open.
- **Do** say Observed, Interpretive, or Synthetic next to a figure.
- **Do** use the lamp only for the current choice and for provenance words.

### Don't:

- **Don't** put an eyebrow or a kicker above a heading.
- **Don't** use emoji as icons, gradient text, or a purple-and-blue dashboard.
- **Don't** blur the plate or give it a drop shadow.
- **Don't** replace the sky with a still image.

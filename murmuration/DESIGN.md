---
name: Murmuration
description: A starling flock at dusk, simulated on the graphics card, with a small paper placard and three sliders.
colors:
  ink: "oklch(0.22 0.05 290)"
  paper: "oklch(0.96 0.03 70)"
  dusk-ground: "oklch(0.3 0.09 290)"
  horizon-orange: "#ff9a5c"
  horizon-rose: "#f0667a"
  dusk-plum: "#8a4a92"
  dusk-indigo: "#2c2a66"
  zenith-navy: "#12143a"
  under-horizon: "#241a3a"
  low-sun: "#ffe2b0"
  land-silhouette: "#15102a"
  starling: "#120e22"
typography:
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Atkinson Hyperlegible, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  caption:
    fontFamily: "Atkinson Hyperlegible, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Atkinson Hyperlegible, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.4
rounded:
  chip: "6px"
spacing:
  edge: "1rem"
  fallback-card: "1.5rem"
  slider-column: "9rem"
components:
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "0.6rem 0.85rem"
  placard:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.chip}"
    padding: "0.6rem 0.85rem"
    width: "19rem"
  slider-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "0.6rem 0.85rem"
  back-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.chip}"
    padding: "0.6rem 0.85rem"
  fallback-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    padding: "{spacing.fallback-card}"
    width: "26rem"
---

# Design System: Murmuration

## Overview

**Creative North Star: "The Field Placard at Dusk"**

The page is the last light of the day and a flock against it. The whole window is a sky that runs from orange at the horizon through rose and plum to navy overhead, with a pale sun low in it. Everything else in the scene is a near-black shape: the ground, a ring of pointed trees, and several thousand starlings, each two flat triangles that beat. Nothing is lit or shaded. The camera sits low and looks up, so most of the view is sky, and it circles slowly.

The interface is three small paper cards, the kind of placard fixed beside a view: a title with one sentence and a choice of flock size, a panel of three sliders, and a link back. They are cream with a dark violet outline and stay out of the middle of the window. If the browser has no WebGPU, one larger card replaces all of it.

The page uses the collection's two typefaces at small sizes and none of the hall's colours.

**Key Characteristics:**
- A scene of silhouettes: one gradient sky, one sun, and flat near-black shapes.
- Two interface colours: violet ink on cream paper.
- One container: a paper chip with a 2px ink border and 6px corners. No shadows.
- Small type: one 1.75rem title and 0.9375rem for everything else on the placards.
- Native controls: the sliders are the browser's own, tinted ink.
- The pointer is part of the scene, a crosshair that scatters the flock.

## Colors

A dusk gradient and a silhouette colour in the scene; ink and paper in the interface.

### Primary
- **Horizon Orange** (`horizon-orange`): the sky exactly at the horizon, the brightest and warmest band on screen. The flock is read against it.

### Secondary
- **Horizon Rose** (`horizon-rose`): the sky just above the horizon (7% of the way up).
- **Low Sun** (`low-sun`): a flat pale disc sitting on the horizon.

### Tertiary
- **Dusk Plum** (`dusk-plum`): the sky at 22% of the way up.
- **Dusk Indigo** (`dusk-indigo`): the sky halfway up.
- **Zenith Navy** (`zenith-navy`): the sky overhead.
- **Under Horizon** (`under-horizon`): the sky dome below the horizon, mostly hidden by the ground.

### Neutral
- **Ink** (`ink`): all interface text, every chip border, the slider tint and the focus ring. A dark violet.
- **Paper** (`paper`): the fill of every chip. A warm cream.
- **Dusk Ground** (`dusk-ground`): the page background before the canvas draws.
- **Land Silhouette** (`land-silhouette`): the ground disc and the 260 cone trees on it.
- **Starling** (`starling`): every bird. A shade darker than the land.

### Named Rules
**The Silhouette Rule.** The scene has no lights. The sky is a painted gradient and every object in front of it is one flat near-black colour, so the flock reads only by its outline against the sky.

**The Two Colour Interface Rule.** Chips, text, borders and controls use ink and paper and nothing else.

## Typography

**Display Font:** Bricolage Grotesque 800 (with sans-serif)
**Body Font:** Atkinson Hyperlegible 400 and 700 (with sans-serif)

**Character:** A heavy, tight title on a small card, and plain legible text beside it. The type is deliberately small so the placards stay out of the sky. Both faces are the collection's and are loaded from its shared font files.

### Hierarchy
- **Title** (800, 1.75rem, 1, -0.025em): the name on the placard, and the heading of the no-WebGPU card.
- **Body** (400, 1rem, 1.4): the page default; paragraphs on the no-WebGPU card.
- **Caption** (400, 0.9375rem): the placard's sentence, the flock-size links, the slow-machine note and the link back to the hall.
- **Label** (700, 0.9375rem): the three slider labels, and the flock size currently shown.

Weight 700 does two jobs at the same size: it marks the slider labels, and it marks the current flock size, which also loses its underline.

## Layout

The canvas fills the window and the page never scrolls. Three chips sit 1rem from the corners and leave the fourth corner and the centre to the sky.

- **Top left:** the placard, at most 19rem wide: title, one sentence 0.4rem below it, then the three flock sizes in a row 0.9rem apart. A note appears under them if the machine is struggling.
- **Bottom left:** the sliders, a two-column grid: labels at their natural width, sliders in a 9rem column, rows 0.35rem apart and columns 0.8rem apart.
- **Bottom right:** the link back to the hall, a chip on its own.

Without WebGPU those three are hidden and one card, at most 26rem wide and padded 1.5rem, sits in the centre of the window with paragraphs 0.75rem apart.

**At 600px and below** the placard's sentence drops to 0.875rem on a tighter line, and the slider column narrows to 6.5rem.

## Elevation & Depth

Flat in both layers. The interface has no shadows, blurs or gradients; a chip is separated from the scene by its opaque fill and its ink border. The scene has no lighting, fog or post-processing. Its depth comes from overlap and scale alone: birds shrink with distance, the trees stand in front of the sky, and the flock passes in front of the sun.

## Shapes

One corner radius, 6px, and one border, 2px ink, on every chip. The sliders keep the browser's native shape. In the scene the forms are the simplest that will read as silhouettes: five-sided cones for trees, two triangles for a bird, a circle for the sun.

## Components

### Chips
- **Shape:** paper fill, 2px ink border, 6px corners, padding 0.6rem 0.85rem. No shadow.
- **Use:** every piece of interface is one of these. They are never nested, except that the no-WebGPU card is a chip inside a full-window layer.

### Placard
The title chip. Bricolage title, one caption sentence that also gives the instructions, and the flock-size choice.

### Flock Size Links
Three plain links in a row: 2,000, 4,000, 8,000. Underlined with the underline set 0.2em below the text; the current size is bold with no underline. Choosing one reloads the page with that flock. There is no hover state.

### Sliders
A form of three labelled ranges: Stay close, Fly in step, Keep apart. Labels are bold captions. The ranges are native controls tinted ink with `accent-color`, filling a 9rem column.

### Back Link
A chip that is itself the link: underlined caption text, bottom right.

### Focus
A 3px ink outline offset 3px on links and sliders, over a 6px band of paper so the ring holds where it falls on the dark land.

### No-WebGPU Card
A larger chip (padding 1.5rem, up to 26rem) centred in the window: a title-size heading, a paragraph that says why, and a link back. It replaces the placard, the sliders and the back link.

### The Flock
The subject. 2,048, 4,096 or 8,192 birds, each two triangles in Starling whose wingtips beat on their own phase. The pointer is shown as a crosshair over the canvas; moving it through the flock scatters the birds near its line, and pressing widens and strengthens that for a moment.

## Do's and Don'ts

### Do:
- **Do** keep the scene to a gradient sky and flat near-black shapes, with no lights.
- **Do** build every piece of interface from the one chip: paper fill, 2px ink border, 6px corners.
- **Do** keep the interface to ink and paper.
- **Do** keep the chips small and in the corners, 1rem from the edge, so the sky stays open.
- **Do** set placard text at 0.9375rem and keep the title the only large type.
- **Do** use native range inputs tinted with ink.

### Don't:
- **Don't** light, shade, texture or outline the birds, trees or ground.
- **Don't** add fog, bloom or any post-processing to the sky.
- **Don't** add shadows, blur or gradients to the chips.
- **Don't** bring the hall's wall colours or another page's palette into the chips or the sky.
- **Don't** place interface in the centre of the window while the flock is flying.

---
name: Thermal
description: An engine-less glider over procedural islands, flown through rings, with paper instrument chips over a flat-shaded sky and sea.
colors:
  ink: "oklch(0.24 0.05 250)"
  paper: "oklch(0.97 0.03 85)"
  sky-veil: "oklch(0.78 0.08 235)"
  ring-amber: "#ffb21a"
  ring-cream: "#fff1cf"
  wingtip-orange: "#ff6a3d"
  glider-white: "#fdfbf5"
  golden-horizon: "#ffdcb0"
  golden-mid: "#8cc4ec"
  golden-zenith: "#2c6cb8"
  dusk-horizon: "#ff9a7a"
  dusk-mid: "#9a6aa8"
  dusk-zenith: "#2a2f6e"
  night-horizon: "#2c3c68"
  night-mid: "#151d46"
  night-zenith: "#070a20"
  dawn-horizon: "#ffc6a0"
  dawn-mid: "#9fb8e0"
  dawn-zenith: "#3a5fa8"
  sunlight: "#ffe2b0"
  moonlight: "#9fb4ff"
  sand: "#ead9a0"
  grass-light: "#86b96a"
  grass-dark: "#64a258"
  rock: "#928a7c"
  snow: "#f8f5ee"
  sea-floor: "#3f9c9a"
  sea: "#2a93a4"
  tree: "#3f7d4a"
  bird: "#1d2b3a"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(3rem, 10vw, 5.5rem)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.035em"
  toast:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  figure:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  button:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1
  body:
    fontFamily: "Atkinson Hyperlegible, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.4
  legend:
    fontFamily: "Atkinson Hyperlegible, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
  unit:
    fontFamily: "Atkinson Hyperlegible, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  chip: "6px"
spacing:
  edge: "1rem"
  card: "1.75rem"
  instrument-gap: "1.1rem"
components:
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    padding: "0.5rem 0.8rem"
  chip-legend:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.legend}"
    rounded: "{rounded.chip}"
    padding: "0.5rem 0.8rem"
  card-start:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.chip}"
    padding: "{spacing.card}"
    width: "30rem"
  button-start:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.chip}"
    padding: "0.9rem 1.4rem"
  button-start-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  figure:
    textColor: "{colors.ink}"
    typography: "{typography.figure}"
  toast:
    textColor: "{colors.ink}"
    typography: "{typography.toast}"
  compass-needle:
    textColor: "{colors.ink}"
    size: "2.2rem"
---

# Design System: Thermal

## Overview

**Creative North Star: "The Paper Instrument Card"**

The page is a small glider in a big, simple sky. The world is flat-shaded and untextured: faceted islands in sand, two greens, rock and snow, a teal sea, white clouds made of a few rough spheres, and a white glider with orange wingtips. The sky is a three-colour gradient that turns through golden hour, dusk, night and dawn, seven minutes each, and the fog always takes the horizon's colour so land fades into sky.

The interface is a few paper cards pinned to the corners of that view, the way an instrument card is clipped to a cockpit. Each card is cream with a dark blue outline and holds large figures with small units. There are four of them and one line of floating text for events. The interface has two colours; everything else on screen belongs to the world.

The page borrows the collection's two typefaces, a heavy grotesque for figures and titles and a plain legible sans for words, but none of the hall's colours.

**Key Characteristics:**
- Two interface colours: ink on paper, on every chip, card and button.
- One container: a paper chip with a 2px ink border and 6px corners. No shadows.
- Figures large and heavy, units small and plain, always in that order.
- A world of flat faces and plain colours, lit by one sun and one sky light, with no textures.
- Colour that changes with the hour in the sky and fog, never in the interface.
- One bright target: the next ring is amber, the rings after it pale cream.

## Colors

The interface is ink and paper. All other colour is in the scene, where it is written as hexadecimal constants.

### Primary
- **Ring Amber** (`ring-amber`): the next ring to fly through, an unlit solid colour so it reads at any hour. It pulses in scale by 4%. The one thing on screen the player is meant to aim at.

### Secondary
- **Wingtip Orange** (`wingtip-orange`): the glider's wingtips and fin. With the white body it keeps the glider readable against land, sea and sky.

### Tertiary
- **Ring Cream** (`ring-cream`): the five rings after the next one, at 70% opacity.
- **Golden hour** (`golden-horizon`, `golden-mid`, `golden-zenith`): the opening sky: peach at the horizon, light blue above it, deep blue overhead.
- **Dusk** (`dusk-horizon`, `dusk-mid`, `dusk-zenith`): coral, mauve, indigo.
- **Night** (`night-horizon`, `night-mid`, `night-zenith`): three dark blues, with stars above the horizon.
- **Dawn** (`dawn-horizon`, `dawn-mid`, `dawn-zenith`): pale peach, pale blue, mid blue.
- **Sunlight** and **Moonlight** (`sunlight`, `moonlight`): the colour of the one directional light, warm by day and blending to cool blue at night.
- **Land** (`sand`, `grass-light`, `grass-dark`, `rock`, `snow`, `sea-floor`): one colour per triangle, chosen by height and steepness: sea floor below the water, sand to 5 m, two greens mixed at random, rock on steep or high ground, snow above 300 m. Each face is shaded up or down by up to 8% so the facets show.
- **Sea** (`sea`): a single plane at 86% opacity over the sea floor.
- **Tree** (`tree`): five-sided cones on low ground.
- **Bird** (`bird`): four dark birds circling near the top of each thermal.

### Neutral
- **Ink** (`ink`): all interface text, every border, the compass needle, the button fill and the focus ring. A dark blue, not black.
- **Paper** (`paper`): the fill of every chip and of the start card; the button's text.
- **Sky Veil** (`sky-veil`): the page background before the canvas draws, and at 55% alpha the wash over the scene behind the start card.
- **Glider White** (`glider-white`): the glider's body and wings. Clouds and wingtip trails are pure white; thermal specks are a warm white.

### Named Rules
**The Two Colour Interface Rule.** Chips, cards, text and the button use ink and paper and nothing else. No state, score or warning is shown by a third colour.

**The Fog Is The Horizon Rule.** The fog colour is copied from the sky's horizon colour every frame, in every phase of the day. Distant land always fades into the sky it sits under.

## Typography

**Display Font:** Bricolage Grotesque 800 (with sans-serif)
**Body Font:** Atkinson Hyperlegible 400 (with sans-serif)

**Character:** Heavy, tightly tracked numerals that can be read in a glance while flying, beside small plain words that say what they measure. Both faces are the collection's and are loaded from its shared font files. Only weight 400 of the body face is loaded.

### Hierarchy
- **Display** (800, clamp(3rem, 10vw, 5.5rem), 0.9, -0.035em): the game's name on the start card.
- **Toast** (800, 1.75rem, 1.1, -0.02em): the floating event line.
- **Figure** (800, 1.6rem, 1, -0.02em, tabular figures): every number in a chip: rings, distance, speed, height, climb.
- **Button** (800, 1.125rem, 1): the start button. It has no tracking set, unlike the other three uses of the display face.
- **Body** (400, 1rem, 1.4): the start card's two paragraphs and its link, and the chain or best-score note beside the ring count.
- **Legend** (400, 0.875rem): the key legend chip.
- **Unit** (400, 0.8125rem): the word after each figure, set 0.25rem to its right.

The chain note is set in the body face at 700, which is loaded alongside the 400.

### Named Rules
**The Figure Then Unit Rule.** A reading is a heavy Bricolage numeral followed by its unit in small Atkinson: `0 rings`, `0 m to ring`, `0 km/h`, `0 m`, `0.0 m/s climb`. All five readings follow it.

## Layout

The canvas fills the window and the page never scrolls. Four chips sit 1rem from the corners and ignore the pointer.

- **Top left:** the ring count, with the current chain or the best score beside it.
- **Top right:** the compass: a needle that turns to point at the next ring, and the distance to it.
- **Bottom left:** the instruments in one chip, three readings in a row 1.1rem apart: speed, height, climb.
- **Bottom right:** the key legend.
- **Centre:** the toast at 22% from the top.

Before take-off a wash covers the scene and the start card sits in the middle of it, up to 30rem wide and never closer than 1rem to the window edge, padded 1.75rem. The glider circles slowly behind it.

**At 720px and below** the key legend is hidden and the instrument gap closes to 0.7rem. **On a touch device** (`pointer: coarse`) the legend is hidden and the whole window becomes a drag surface for steering.

## Elevation & Depth

The interface is flat: no shadows, blurs or gradients on any chip. A chip is separated from the scene by its opaque paper fill and its ink border.

The scene gets its depth from four things: linear fog from 500 to 1750 units in the horizon colour, flat shading that gives every triangle its own tone, a sun and a sky light whose strength follows the hour (sun 2.1 at golden hour down to 0.3 at night), and a soft dark disc under the glider that shrinks and fades with height. Clouds dim at night. The sky is drawn in a shader with a sun disc and glow, and stars at night.

## Shapes

One corner radius, 6px, on chips, the start card and the button, and one border, 2px ink. The compass needle is the only drawn mark in the interface: a four-point arrowhead with a notched tail.

In the scene every form is a low-polygon solid: faceted terrain, cone trees, clouds made of squashed faceted spheres, a glider built from a cone and flat boxes, torus rings, two-triangle birds. Thermals are columns of small round specks that rise and spiral.

## Components

### Chips
- **Shape:** paper fill, 2px ink border, 6px corners, padding 0.5rem 0.8rem. No shadow.
- **Content:** one or more readings, each a figure then its unit. The compass chip puts a 2.2rem needle before its reading.
- **Behaviour:** fixed to a corner, never interactive.

### Start Card
The same chip, larger: padding 1.75rem, up to 30rem wide, centred over a Sky Veil wash at 55%. It holds the display title, two short paragraphs with 0.75rem between them, the start button and a link back to the hall.

### Buttons
- **Shape:** 6px corners, 2px ink border, padding 0.9rem 1.4rem.
- **Start:** ink fill, paper text, Bricolage 800 at 1.125rem.
- **Hover:** inverts to paper fill with ink text over 0.2 seconds; the border stays.
- **Focus:** a 3px ink outline offset 4px, on the button and on links.

### Toast
One line of Bricolage 800 at 1.75rem in ink, centred, on its own paper card (2px ink border, 6px radius, like the chips, with its own padding), so it reads against any hour of the sky. It appears at once, holds 2.4 seconds and fades over 0.35 seconds; the fade is dropped under reduced motion.

### Compass
A paper chip holding an ink arrowhead that rotates to the bearing of the next ring, and the distance in metres as figure then unit.

### Rings
The course. A torus 22 units in radius; the next one Ring Amber and pulsing, the five beyond it Ring Cream at 70%. Both are unlit, so they keep their colour through the night.

## Do's and Don'ts

### Do:
- **Do** build every piece of interface from the one chip: paper fill, 2px ink border, 6px corners.
- **Do** keep the interface to ink and paper, and leave colour to the sky, land and rings.
- **Do** set every reading as a Bricolage 800 figure followed by a small Atkinson unit, with tabular figures.
- **Do** pin chips 1rem from the window corners and keep the middle of the view clear.
- **Do** keep the world flat-shaded and untextured, one colour per face.
- **Do** copy the horizon colour into the fog whenever the sky changes.
- **Do** keep the next ring amber and unlit so it reads at every hour.

### Don't:
- **Don't** add shadows, blur or gradients to chips or the card.
- **Don't** bring the hall's wall colours or another page's palette into the chips or the scene.
- **Don't** show state with a third interface colour.
- **Don't** add textures, outlines or post-processing to the scene.
- **Don't** make the corner chips interactive; they ignore the pointer.

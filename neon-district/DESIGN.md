---
name: Neon District
description: A night-city driving game with a synthwave look, a glowing monospace HUD over a bloomed 3D street grid.
colors:
  neon-magenta: "#ff2d95"
  neon-cyan: "#2de2ff"
  neon-amber: "#ffb02d"
  neon-violet: "#9d4dff"
  neon-green: "#3dff9a"
  hud-magenta: "#f0f"
  hud-cyan: "#8ff"
  start-cyan: "#9ff"
  nitro-blue: "#6cf"
  hud-pink: "#f9f"
  drift-pink: "#ff8ad8"
  damage-pink: "#ff5ea8"
  cash-mint: "#7dffb2"
  cash-glow: "#0f8"
  heat-gold: "#ffd23d"
  mission-cream: "#ffe9a8"
  title-indigo: "#5b2dff"
  hud-white: "#fff"
  night-base: "#07041a"
  panel-night: "#0a0620"
  fog-violet: "#2a0f4a"
  sky-zenith: "#05021a"
  sky-indigo: "#1a0a4a"
  horizon-magenta: "#c2267a"
  horizon-orange: "#ff7a3d"
  sun-yellow: "#fff3a0"
  sun-orange: "#ff8a3d"
  asphalt: "#17142a"
  tower-wall: "#3a3658"
  map-block: "#3a2a6a"
typography:
  display:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "clamp(40px, 9vw, 120px)"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.12em"
  speed:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "44px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  timer:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  heat:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  cash:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  drift:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  panel:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  body:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.3
  label:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
  hint:
    fontFamily: "ui-monospace, Menlo, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0.08em"
rounded:
  none: "0"
  map: "8px"
  touch: "14px"
spacing:
  hud-top: "16px"
  hud-left: "20px"
  hud-bottom: "20px"
  hud-right: "24px"
  touch-right: "18px"
components:
  readout-cash:
    textColor: "{colors.cash-mint}"
    typography: "{typography.cash}"
  readout-tapes:
    textColor: "{colors.cash-mint}"
    typography: "{typography.label}"
  readout-mission:
    textColor: "{colors.mission-cream}"
    typography: "{typography.panel}"
  readout-timer:
    textColor: "{colors.hud-white}"
    typography: "{typography.timer}"
  readout-heat:
    textColor: "{colors.heat-gold}"
    typography: "{typography.heat}"
  readout-speed:
    textColor: "{colors.hud-cyan}"
    typography: "{typography.speed}"
  bar-nitro:
    backgroundColor: "{colors.nitro-blue}"
    rounded: "{rounded.none}"
    width: "150px"
    height: "6px"
  bar-damage:
    backgroundColor: "{colors.damage-pink}"
    rounded: "{rounded.none}"
    width: "150px"
    height: "6px"
  minimap:
    backgroundColor: "{colors.panel-night}"
    rounded: "{rounded.map}"
    size: "180px"
  toast:
    textColor: "{colors.hud-white}"
    typography: "{typography.timer}"
  hint-line:
    textColor: "{colors.hud-white}"
    typography: "{typography.hint}"
  panel-garage:
    backgroundColor: "{colors.panel-night}"
    textColor: "{colors.hud-white}"
    typography: "{typography.panel}"
    rounded: "{rounded.none}"
    padding: "22px 30px"
    width: "430px"
  touch-button:
    backgroundColor: "{colors.panel-night}"
    textColor: "{colors.hud-cyan}"
    typography: "{typography.label}"
    rounded: "{rounded.touch}"
    width: "84px"
    height: "56px"
  button-start:
    textColor: "{colors.mission-cream}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0.6em 1.2em"
  start-title:
    textColor: "{colors.neon-magenta}"
    typography: "{typography.display}"
---

# Design System: Neon District

## Overview

**Creative North Star: "The Night Shift Dashboard"**

The page is a windscreen at night. A full-window 3D city is rendered with tone mapping and a bloom pass, so every lit thing bleeds: tower windows, lamp bulbs, tail lights, the beam that marks the next job. The interface is a handful of monospace readouts laid straight onto that picture with no panels behind them. Each readout is a light tint on near-black with a soft coloured glow, so the HUD reads as more light sources in the scene.

Density is an arcade dashboard. Money and tapes top left, the job and its clock top centre, wanted level top right, a minimap bottom left, speed with two thin bars bottom right, one line of key hints along the bottom. Two things interrupt it: a centred toast for events, and a bordered garage panel that pauses the game. The title screen is one very large gradient word over a magenta haze.

The page uses one face throughout, the device's own monospace, and sets hierarchy with size and colour only. Readouts change value in place; the only transition in the interface is the toast fading. This look is specific to this page: glow, gradient-filled text and bloom are its native materials and are not shared with the rest of the collection.

**Key Characteristics:**
- Light on dark only: near-black violet ground, saturated light tints for every readout.
- Every HUD element glows. Text carries a coloured shadow, the minimap a magenta halo, the scene a bloom pass.
- One monospace stack for everything, tracked 0.08em. No webfont is loaded.
- Readouts sit directly on the picture. Only the minimap, the garage panel and the touch buttons have a fill, all the same translucent night colour.
- Borders are 1px hairlines in a neon colour. Corners are square except the minimap and the touch buttons.
- Colour in the world names things: the five neon constants light the towers and cars and colour the job beam.

## Colors

Two palettes share the page and do not use the same values. The scene has five neon constants and a violet night. The HUD has its own lighter tints of the same hues, written as short hex.

### Primary
- **Neon Magenta** (`neon-magenta`): the scene's first neon constant. Tower windows, ramp edges and ramp glow, the rooftop beacon on tall towers, the drop-off beam, the drop-off dot on the minimap, the lower stop of the sun, the title gradient's middle stop and the title's glow, and the haze behind the title screen (at 40% alpha).
- **HUD Magenta** (`hud-magenta`): the interface's glow and line colour. The text shadow under every readout, the minimap border (53% alpha) and halo (40% alpha), and the garage panel border. A purer magenta than the scene's.

### Secondary
- **Neon Cyan** (`neon-cyan`): second neon constant. Tower windows, car bodies, the courier pick-up beam and its dot on the minimap (a sprint's pick-up dot is amber, a fare's green and a hot car's violet, matching their beams).
- **HUD Cyan** (`hud-cyan`): the speed figure, the nitro bar border (53% alpha), garage and record headings, touch button text and border, and the focus ring.
- **Start Cyan** (`start-cyan`): the tagline and the link on the title screen. One step lighter than HUD Cyan and used nowhere else.
- **Nitro Blue** (`nitro-blue`): the fill of the nitro bar, and the same value as the nitro flame behind the car.

### Tertiary
- **Neon Amber** (`neon-amber`): third neon constant. Tower windows, car bodies and the street-sprint beam.
- **Neon Violet** (`neon-violet`): fourth neon constant. Tower windows and car bodies only.
- **Neon Green** (`neon-green`): fifth neon constant. Tower windows, car bodies, the fare beam, the waiting fare, the collectable tapes and their dots on the minimap.
- **Cash Mint** (`cash-mint`): money. The cash readout, the tape count, prices in the garage and the rank name in the record.
- **Cash Glow** (`cash-glow`): the green shadow under the cash readout, the one readout that replaces the magenta glow with its own.
- **Heat Gold** (`heat-gold`): the wanted-level stars and the number keys in the garage.
- **Mission Cream** (`mission-cream`): the job text at top centre and the start button's text and border.
- **HUD Pink** (`hud-pink`): the KM/H unit, the damage bar border (53% alpha) and the notes column in the garage.
- **Drift Pink** (`drift-pink`): the live drift score under the clock.
- **Damage Pink** (`damage-pink`): the fill of the car's health bar.
- **Title Indigo** (`title-indigo`): the bottom stop of the title gradient.
- **Horizon Magenta**, **Horizon Orange**, **Sun Yellow**, **Sun Orange** (`horizon-magenta`, `horizon-orange`, `sun-yellow`, `sun-orange`): the painted sky. A thin band of magenta then orange at the horizon line, and a sun that runs yellow to orange to Neon Magenta, cut by six indigo stripes that thicken downwards.

### Neutral
- **Night Base** (`night-base`): the page background behind the canvas and the outer colour of the title-screen haze (93% alpha).
- **Panel Night** (`panel-night`): the one fill colour of the interface, always translucent: minimap 80%, garage panel 95%, touch buttons 60%.
- **Fog Violet** (`fog-violet`): the exponential fog (density 0.0042, rising to 0.0077 in rain) and the sky below the horizon, so the city dissolves into the sky's own colour.
- **Sky Zenith** and **Sky Indigo** (`sky-zenith`, `sky-indigo`): the top of the sky gradient and its middle; Sky Indigo also cuts the stripes in the sun.
- **Asphalt** (`asphalt`): the road surface, speckled, with pink lamp pools, yellow centre dashes (#ffc93d) and white crosswalks painted into it.
- **Tower Wall** (`tower-wall`): the unlit body of every tower. Roofs, lamp poles and antennas are darker (#100e1c); pavement slabs are #2b2740.
- **Map Block** (`map-block`): city blocks on the minimap.
- **HUD White** (`hud-white`): the clock, the toast, item names in the garage, the player arrow on the minimap. At 67% alpha the hint line, at 60% the garage's closing line, at 53% other cars on the minimap.

### Named Rules
**The Lit From Within Rule.** Nothing in the interface is a dark mark on a light ground. Every readout is a light tint on the night and carries a glow: `0 0 8px` HUD Magenta plus a `0 0 2px` black edge on all HUD text, green on the cash figure.

**The Beam Names The Job Rule.** In the world, the job beam's colour is the job: cyan for a package to collect, amber for a street sprint, green for a fare, violet for a hot car to take (the beam stands on the car itself), magenta for any drop-off. The job text names the same colour in words.

**The Own World Rule.** Glow, gradient-filled text, bloom and this palette belong to this page. They are its native materials here and are carried to no other page in the collection.

## Typography

**Display Font:** the device monospace (`ui-monospace`, then Menlo, then `monospace`), bold italic
**Body Font:** the same stack
**Label/Mono Font:** the same stack

**Character:** One terminal face does every job, tracked wide so short strings read as instrument labels. No font file is loaded, so the exact face, its width and its italic depend on the device.

### Hierarchy
- **Display** (bold, clamp(40px, 9vw, 120px), italic, 0.12em): the game's name on the title screen, filled with a vertical gradient from white through Neon Magenta (at 55%) to Title Indigo and given a 22px magenta drop shadow. Once per page.
- **Speed** (400, 44px): the speed figure, right-aligned.
- **Timer** (400, 30px): the job clock and the toast.
- **Heat** (400, 28px): the wanted-level stars.
- **Cash** (400, 26px): the money readout.
- **Drift** (400, 20px): the live drift score.
- **Panel** (400, 15px): the job text and the garage panel. The panel's headings have no size set and fall to the browser default for a second-level heading (1.5em, bold), tracked 0.2em.
- **Body** (400, 14px, line-height 1.3): the page default; the title screen's tagline and link, which are not tracked, and its button, which is bold and tracked 0.08em.
- **Label** (400, 13px): the tape count, the KM/H unit and the record rows; 700 on the touch buttons.
- **Hint** (400, 12px): the line of key hints.

The four large readouts are not on one step: cash is 26px, heat 28px, the clock and toast 30px. No rule separates them.

Case is written into the strings, not applied by CSS. The usual pattern is capitals for a state or a name and lowercase for the instruction that follows it, joined by a middle dot (`STREET SPRINT · start at the amber beam`). The title screen is lowercase apart from the title. Two toasts join with a dash where every other string uses the middle dot.

### Named Rules
**The One Face Rule.** Every string on the page is set in the same monospace stack. Hierarchy comes from size and colour; weight changes only for the title, the panel headings, the number keys and the touch buttons.

## Layout

The canvas fills the window and the page never scrolls. Every interface element is fixed to a corner or a centre line and ignores the pointer, except the garage panel, the touch controls and the title screen.

- **Top left:** cash at 16px from the top and 20px from the left, the tape count below it at 50px.
- **Top centre:** job text, then the clock, then the drift score, stacked and centred.
- **Top right:** wanted level, 16px from the top and 24px from the right.
- **Bottom left:** the minimap, 20px from both edges.
- **Bottom centre:** the hint line, 20px up.
- **Bottom right:** speed, its unit, then the nitro and damage bars, 20px up and 24px in.
- **Centre:** the toast at 32% from the top; the garage panel dead centre.

The edge offsets are not one value: 16px at the top, 20px at the left and bottom, 24px at the right, and 18px for the touch buttons.

**On a touch device** (`pointer: coarse`) the hint line is hidden. The left half of the window, lower 60%, becomes an invisible steering zone. Four buttons stack up the right edge, 70px apart from 96px above the bottom: NITRO, BRAKE, F, GARAGE. Speed moves in to 120px from the right to clear them. The minimap moves to the top left at 56px down and shrinks to 120px. The garage panel drops its minimum width and takes the window width less 32px.

There is no width breakpoint; the only switch is pointer type.

## Elevation & Depth

Depth is light, not shadow. There are no dark drop shadows anywhere. In the scene, depth comes from the fog, which thickens with distance and with rain, and from bloom (strength 0.75, radius 0.7, threshold 0.72) over ACES tone mapping at exposure 1.35, which makes emissive surfaces spill. Towers are dark boxes whose only colour is an emissive window pattern in one of the five neons or a warm white (#fff1c9). A violet hemisphere light and a faint pink moon keep unlit faces readable.

In the interface, the same idea is done in CSS: a glow under every readout, a halo round the minimap, a drop shadow on the title. The garage panel has a border and a nearly opaque fill and no halo.

### Shadow Vocabulary
- **Readout glow** (`text-shadow: 0 0 8px #f0f, 0 0 2px #000`): all HUD text. The black part is a thin edge that keeps glyphs legible over bright windows.
- **Cash glow** (`text-shadow: 0 0 10px #0f8`): the cash figure only.
- **Map halo** (`box-shadow: 0 0 18px #f0f6`): the minimap.
- **Title glow** (`filter: drop-shadow(0 0 22px #ff2d95)`): the title.

### Named Rules
**The Glow Not Shadow Rule.** Every shadow on the page is a zero-offset coloured blur. Nothing casts a dark or offset shadow.

## Shapes

Rectangles with 1px neon hairlines. The garage panel, the two bars and the start button are square. The minimap is the one rounded panel (8px) and the touch buttons are rounder still (14px) with a heavier 2px border. There is no radius scale; these are three separate values. The only drawn shapes in the interface are on the minimap: square blocks, 3px squares for cars, a 5px-radius dot for the target and a white triangle for the player.

In the scene, everything is a box, a cone or a cylinder: towers, cars, lamp posts, trees, tent-shaped ramps with magenta edge lines.

## Components

### Readouts
Bare text on the scene, no box. Each has one colour and the shared glow.
- **Cash:** Cash Mint, 26px, green glow. A dollar sign and a whole number.
- **Tapes:** Cash Mint, 13px, magenta glow: `TAPES 0/24`.
- **Job:** Mission Cream, 15px, centred. Under it the clock in white at 30px with one decimal, and the drift score in Drift Pink at 20px when a drift is worth showing.
- **Wanted level:** Heat Gold, 28px, one star character per level; empty when there is none.
- **Speed:** HUD Cyan, 44px, right-aligned, with `KM/H` under it in HUD Pink at 13px.

### Bars
Two bars under the speed, 150px by 6px, square, each a 1px outline at 53% alpha with a solid fill that changes width. Nitro: cyan outline, Nitro Blue fill, 6px below the unit. Damage: pink outline, Damage Pink fill, 4px below the nitro bar.

### Minimap
A 180px square canvas, Panel Night at 80%, 1px magenta border at 53% alpha, 8px corners, magenta halo. It scrolls under the player. Blocks are Map Block, other cars are 3px squares in white at 53% alpha, police are red (#ff3050), uncollected tapes are Neon Green, the job target is a dot pinned to the edge when out of range (Neon Cyan while collecting, Neon Magenta while delivering), and the player is a white triangle that turns with the car.

### Toast
One centred line at 32% from the top, white, 30px, with the shared glow. It appears at once, holds 2.2 seconds and fades over 0.4 seconds. Used for every event: job won or lost, drift and air-time bonuses, rank, rain, police.

### Hint Line
One line of keys at the bottom centre, white at 67% alpha, 12px. Hidden on touch devices.

### Garage and Record Panel
The only panel. Centred, Panel Night at 95%, 1px HUD Magenta border, square, 22px by 30px padding, at least 430px wide, 15px text with the shared glow. It pauses the game.
- **Heading:** `GARAGE` in HUD Cyan, tracked 0.2em.
- **Rows:** one line each, 9px apart: the number key in Heat Gold bold, the item name in white with its level as filled and empty squares, a note in HUD Pink that takes the spare width, and the price in Cash Mint at the right. The whole row is clickable and has no hover or focus state.
- **Closing line:** white at 60% alpha, 16px below the rows, with the cash balance.
- **Record:** a second cyan heading 18px lower, then two 13px rows that are not clickable: the rank name in Cash Mint, the next rank in pink, and a line of career figures.

### Touch Controls
Four buttons on the right edge, 84px by 56px, 14px corners, 2px HUD Cyan border, Panel Night at 60%, cyan 13px bold labels. No pressed state is styled.

### Title Screen
A full-window layer over the running scene: a radial haze from Neon Magenta (40% alpha) at 50% 70% to Night Base (93% alpha) at 60%. Centred on it: the gradient title, a one-line tagline in Start Cyan, and the start button.
- **Start button:** no fill, 1px Mission Cream border, cream bold text tracked 0.08em, square, padding 0.6em 1.2em. No hover state.
- **Link:** Start Cyan, underlined.
- **Focus:** a 2px HUD Cyan outline offset 4px, on the button and the link.

## Do's and Don'ts

### Do:
- **Do** keep every interface colour a light tint on the night ground, with a zero-offset glow.
- **Do** set every string in the one monospace stack, tracked 0.08em in the HUD, and let size and colour carry the hierarchy.
- **Do** put readouts straight on the scene. Fill only what must stay readable over anything: the minimap, the garage panel, the touch buttons, all in Panel Night.
- **Do** draw borders as 1px neon hairlines; 2px only on the touch buttons.
- **Do** colour the job beam by the job and name that colour in the job text.
- **Do** let the scene's light come from emissive surfaces and bloom, with fog in the sky's own violet.
- **Do** keep money in Cash Mint wherever it appears.

### Don't:
- **Don't** carry this page's glow, gradient text, bloom or palette to any other page in the collection, or bring the hall's colours and faces here.
- **Don't** use a dark or offset shadow. Every shadow here is a coloured blur.
- **Don't** put a dark mark on a light ground anywhere in the interface.
- **Don't** add a second typeface.
- **Don't** box the readouts or add panels beyond the garage.
- **Don't** add transitions or movement to the readouts. They change value in place; only the toast fades.

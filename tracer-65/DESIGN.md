---
name: Tracer 65
description: A concept keyboard shown as a component data book, with a live line drawing and a force curve the visitor traces.
colors:
  safety-orange: "oklch(0.74 0.185 52)"
  drafting-ink: "oklch(0.2 0.025 60)"
  datasheet-page: "oklch(0.985 0.003 90)"
  plotting-pen: "oklch(0.45 0.2 262)"
typography:
  display:
    fontFamily: "Sofia Sans Extra Condensed, sans-serif"
    fontSize: "clamp(4.5rem, 15vw, 10rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "0"
  headline:
    fontFamily: "Sofia Sans Extra Condensed, sans-serif"
    fontSize: "clamp(2.75rem, 7vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "0"
  title:
    fontFamily: "Sofia Sans Extra Condensed, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1
  lead:
    fontFamily: "Sofia Sans, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.35
  body:
    fontFamily: "Sofia Sans, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "Sofia Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Sofia Sans, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.2
  data:
    fontFamily: "Martian Mono, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.3
    fontFeature: "tnum"
  data-small:
    fontFamily: "Martian Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: "0"
  balloon: "50%"
spacing:
  pad: "clamp(1.25rem, 4vw, 3.5rem)"
  sheet: "clamp(1.25rem, 3.5vw, 3rem)"
  block: "clamp(1.5rem, 4vw, 2.5rem)"
  col: "8.5rem"
components:
  button-cover:
    backgroundColor: "{colors.drafting-ink}"
    textColor: "{colors.safety-orange}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.2rem 0.6rem"
  button-cover-hover:
    backgroundColor: "{colors.safety-orange}"
    textColor: "{colors.drafting-ink}"
  button-press:
    backgroundColor: "{colors.drafting-ink}"
    textColor: "{colors.datasheet-page}"
    rounded: "{rounded.none}"
    padding: "1.1rem 1.6rem 0.95rem"
  button-press-hover:
    backgroundColor: "{colors.datasheet-page}"
    textColor: "{colors.drafting-ink}"
  button-press-active:
    backgroundColor: "{colors.plotting-pen}"
    textColor: "{colors.datasheet-page}"
  sheet:
    backgroundColor: "{colors.datasheet-page}"
    textColor: "{colors.drafting-ink}"
    rounded: "{rounded.none}"
    padding: "{spacing.sheet}"
    width: "76rem"
  callout:
    textColor: "{colors.drafting-ink}"
    typography: "{typography.title}"
    width: "13.6rem"
  table-row:
    textColor: "{colors.drafting-ink}"
    typography: "{typography.body}"
    padding: "0.7rem 1rem 0.7rem 0"
  titleblock-cell:
    textColor: "{colors.drafting-ink}"
    typography: "{typography.label}"
    padding: "0.6rem 0.8rem 0.7rem"
---

# Design System: Tracer 65

## Overview

**Creative North Star: "The Component Data Book"**

The page is the kind of book a parts maker prints for engineers: a loud single-colour cover, a general-arrangement drawing, white datasheet pages with a measured curve and a specification table, and a drawing title block at the back. The cover and the exploded view sit directly on safety orange. The keyboard is drawn live in black line with hidden lines removed; faces exist only to hide the lines behind them, so nothing is lit, shaded or textured.

Density follows the book. The cover is one title, one sentence, one action and a drawing. The exploded view gives the drawing the whole screen and pushes text to a narrow left column and a ruled margin of numbered callouts. The datasheet pages are denser: ruled tables, a plotted grid, monospace figures. There are four colours in total and each has one job.

Motion is mechanical. Layers separate on the vertical axis only, top layer first, driven by scroll position. Keys travel straight down. The pen moves at the speed of the press. State changes use one ease-out curve over 0.2 to 0.3 seconds.

**Key Characteristics:**
- Four colours: orange ground, ink line, white page, one blue pen.
- Two line weights everywhere: heavy (3px) for outlines and section rules, fine (1.5px) for detail and row rules.
- Condensed capitals for titles, a plain grotesque for reading, monospace only for figures.
- Square boxes with ink borders. No shadows, gradients or shading.
- Every table, readout and callout snaps to one 8.5rem column.

## Colors

One saturated ground, one ink, one paper, one measuring colour. All four are authored in OKLCH and that is the normative form.

### Primary
- **Safety Orange** (`safety-orange`): the ground of the cover, the exploded view and the title block. Also the fill of every drawn part, which is how hidden lines disappear. It is the text colour of the cover button and of selected text on orange.

### Secondary
- **Plotting Pen Blue** (`plotting-pen`): live measurement only. The traced force curve, the pen dot, the three readout values, the closed contact in the cross-section, and the hold button while it is being held. Text selection inside a sheet also uses it.

### Neutral
- **Drafting Ink** (`drafting-ink`): all text, all line work, all borders and rules, the fill of both buttons, the focus ring. A warm near-black, never pure black.
- **Datasheet Page** (`datasheet-page`): the background of the inset sheets, and the one part of the drawing left unfilled with orange: the space bar, because it is the key under test.

### Named Rules
**The One Pen Rule.** Blue appears only where a value is being measured or has just been measured. Static figures in the specification table are ink. If nothing on screen is live, nothing is blue.

**The Faces Hide Lines Rule.** A filled surface in the drawing takes the colour of the ground behind it (orange, or page white for the key under test). Fill is occlusion, never tone.

## Typography

**Display Font:** Sofia Sans Extra Condensed 800 (with sans-serif)
**Body Font:** Sofia Sans, variable 100 to 900 (with sans-serif)
**Label/Mono Font:** Martian Mono 400 (with monospace)

**Character:** A data book cover shouts its part number in tall condensed capitals and then gets out of the way. The reading face is an unremarkable grotesque from the same family; the monospace is a separate, slightly wide engineering face so figures read as instrument output.

### Hierarchy
- **Display** (800, clamp(4.5rem, 15vw, 10rem), 0.86, uppercase): the product name on the cover, underlined with a heavy rule the width of the text. One per page.
- **Headline** (800, clamp(2.75rem, 7vw, 4.5rem), 0.86, uppercase): section titles on the cover field and at the top of each sheet. Balanced wrapping.
- **Title** (800, 1.5rem, 1, uppercase): callout names and button labels. The hold button uses the same face at 2rem.
- **Lead** (400, 1.25rem, 1.35 to 1.4): the cover sentence, the scrolling asides and the opening paragraph of each sheet.
- **Body** (400, 1.125rem, 1.5): running text and table descriptions. Paragraphs cap at 60ch; cover and layer text caps far narrower (15ch to 34ch) to stay clear of the drawing.
- **Caption** (400, 0.875rem, 1.4): figure captions and the hint under the hold button. Caps at 52ch. The concept note under the cover button is 0.9375rem.
- **Label** (700, 0.875rem, 1.2, sentence case): table row headers, readout names and title block field names.
- **Data** (Martian Mono 400, 0.9375rem, 1.3, tabular figures): right-aligned figures in the specification table; 1rem in the live readout; 0.875rem in the title block.
- **Data small** (Martian Mono 400, 0.75rem): callout specs and the dimension label on the drawing.

### Named Rules
**The Figures Only Rule.** Martian Mono is used for numbers with units and for values an instrument would print. Sentences, labels and navigation are never set in it.

**The Capitals Are Titles Rule.** Uppercase belongs to the condensed face. Labels and field names in Sofia Sans stay sentence case at weight 700.

## Layout

Two spatial models share the page.

**The cover field.** A sticky stage holds the drawing at full viewport height while text steps scroll over it, each step one viewport tall. Text holds the left edge inside the page padding (`spacing.pad`); the drawing sits low and right on the cover, then shifts left when exploded so the callouts can take a right-hand margin. Callouts are placed in one evenly ruled column and leader lines run from each layer's corner to its callout. A single overall dimension (322 mm) is shown on the assembled board and removed once the layers begin to move.

**The datasheet pages.** Each sheet is a white box centred at up to 76rem, padded by `spacing.sheet`, sitting on orange with `spacing.pad` around it. Inside, blocks are separated by `spacing.block`, and each major block opens with a heavy ink rule. The cross-section and the plot share a 5:9 grid aligned to their bottoms. Tables, the three-value readout and callouts are all sized from one column unit (`spacing.col`, 8.5rem): the table header column is one unit, the readout is three, a callout is 1.6.

**The title block** closes the page: a four-column ruled box the same width as the sheets, with full-width rows for the title and credits.

**At 760px and below** the stage is pinned to the lower 54svh under a heavy ink rule and the text scrolls through the 46svh band above it. Callouts become a two-by-three legend under the drawing with no leaders, and the numbered balloons alternate corners. The bench and the rig stack to one column, the title block goes to two columns, plot text is enlarged, and the drawing's pen weights drop (heavy 1.5, fine 0.8).

## Elevation & Depth

The system is flat. There are no shadows, no blurs, no gradients and no tonal layering. Depth is conveyed three ways: the isometric drawing itself, ink borders that set a white sheet into the orange ground, and occlusion, where a nearer face or a block of text covers the lines behind it.

### Named Rules
**The Occlusion Rule.** Text placed over the drawing carries a patch of the ground colour behind it (the layer heading and its paragraph, the dimension label), so it hides the lines like any other face.

## Shapes

Every interface box is square: buttons, sheets, table rules, title block cells (radius 0). Boxes are defined by ink borders at the two line weights, heavy for the outer edge and section rules, fine for inner divisions and rows. The only circles are drafting devices: the numbered balloon on a callout and at the end of its leader, the pen dot, and the contact point in the cross-section. Radii on the keyboard's tray and plates are part geometry, not interface styling. Cut material in a cross-section is shown with 45 degree line hatching at the fine weight.

## Components

### Buttons
- **Shape:** square, heavy ink border (3px), condensed uppercase label.
- **Cover action:** ink fill with orange text (0.7rem 1.2rem 0.6rem). Hover inverts to orange fill with ink text and keeps the border.
- **Hold button:** the same button on a sheet, larger (2rem label, 1.1rem 1.6rem 0.95rem), ink fill with page text. Hover inverts to page fill with ink text. While held it drops 4px and turns pen blue, fill and border, because it is the instrument taking the reading.
- **Focus:** a heavy ink outline offset 4px, on every interactive element.
- **Motion:** colour 0.2s and transform 0.1s on the shared ease-out curve.

### Cards / Containers
- **Sheet:** page-white background, heavy ink border, square corners, no shadow. It is the only container on the page and it is never nested.
- **Internal padding:** `spacing.sheet`; blocks inside separated by `spacing.block`.

### Navigation
- A single row on the cover: the collection name at the left, section links at the right, Sofia Sans 700 with no underline. Hover draws a fine rule under the link. Links inside text keep a fine underline offset by 0.2em.

### Numbered Callout
The signature of the exploded view. A fine-ruled circle holding a mono number, a condensed uppercase name, and one mono spec line, hung from a heavy vertical ink rule. A fine leader runs from the callout to a matching numbered balloon on the part. Callouts and leaders fade in together once the layers are apart.

### Force Curve Bench
A plot on a faint ink grid with heavy axes. The reference curve is a dotted ink ghost. The press stroke is a solid pen-blue line (3.5), the return stroke a dashed one (2), and a blue dot marks the pen. Beside it, a line-drawn cross-section moves with the press and fills its contact blue when closed. Below, under a heavy rule, the hold button sits beside a three-column readout: bold label above, mono value in blue with its unit in ink.

### Specification Table
Three columns under a heavy top rule, each row closed by a fine rule: a bold label one column unit wide, a plain description, and a right-aligned mono figure that never wraps.

### Title Block
A drafting title block as the footer: heavy outer border, fine inner rules, each cell a bold field name over its value. Values that are figures are mono.

## Do's and Don'ts

### Do:
- **Do** keep to the four colours and give blue only to live measurement.
- **Do** draw every border and rule in ink at one of two weights: 3px heavy or 1.5px fine.
- **Do** set titles in Sofia Sans Extra Condensed 800, uppercase, line-height 0.86, letter-spacing 0.
- **Do** set numbers with units in Martian Mono with tabular figures, right-aligned in tables.
- **Do** size table label columns, readouts and callouts from the 8.5rem column.
- **Do** move parts on one axis only, staggered from the top layer down, and tie the motion to the visitor's scroll or press.
- **Do** say on the page that figures and the curve are authored for a concept, wherever they appear.

### Don't:
- **Don't** shade, light, texture or gradient the drawing. Fill is only for hiding lines.
- **Don't** add shadows or blur to any surface. A sheet is set into the page by its border.
- **Don't** round interface boxes. Circles are for balloons, the pen dot and the contact.
- **Don't** set sentences, labels or navigation in the monospace face.
- **Don't** put one sheet inside another, or place a white sheet over the live drawing.
- **Don't** use blue for links, decoration or static figures.

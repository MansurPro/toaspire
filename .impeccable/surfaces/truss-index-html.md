---
version: 1
slug: "truss-index-html"
primary_target: "truss/index.html"
related_targets: []
---

# Truss (truss/index.html)

Scope: a toy: a pin-jointed bridge truss and a load to walk across it; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cobalt ground, cream line, a yellow playing piece (the load).
Content: an eight-metre bridge of fifteen straight bars pinned into seven triangles (four of deck, three of top, eight slanting), its nine pins, a fixed support at the left and one on rollers at the right; an eight-kilonewton load standing on a roadway that rests on the deck pins; a bar being pulled drawn as one line, a bar being pushed as two, an idle bar dashed; the hardest pull and the hardest push named on their bars with their forces, and each support's share under it; a readout of the hardest pull, the hardest push and the supports' shares; a status line.
Action: walk the load across (drag it, or a range in tenths of a metre); tap a bar to read its force (or focus the drawing and use the left and right arrow keys to choose a bar).
States: load near a support; load in the middle; load over a support (every bar idle); a bar chosen.
Constraints: static files, a plain 2D canvas, no libraries. Forces come from balancing every joint, solved by elimination. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A truss turns a load into nothing but pulls and pushes: because the bars are pinned, none can be bent, and the whole bridge is a set of ropes and props. The page draws each bar as what it is doing (one line for a rope, two for a prop) and lets the visitor walk the load, so the top is seen always pushed, the deck always pulled, and the four middle slanting bars changing jobs as the load goes by. It refuses the coloured stress map.

OWN-WORLD: The hub's cobalt wall, bars and pins in cream, the load in yellow. Nothing else.

STORY: The visitor drags the load from one end to the other and the four middle slanting bars flip between single and double in pairs as it passes; the supports' shares slide from eight and nought to nought and eight; they tap the bar that works hardest and read its force.

FIRST VIEWPORT: The bridge with the load a third of the way across. Short title placard top left, readout top centre, a rail with the Load range and a status line.

FORM: every bar drawn as what it is doing, under a walking load, candidate 5 of 7 on the surface list (dealt lead; the roll dealt 5, 1, 6); seed:fa908921f2045bdb. Candidates in order: 1 one triangle and one load, 2 a bridge to build bar by bar, 3 a bar to remove and a collapse, 4 forces as arrows at every joint, 5 every bar drawn as what it is doing, under a walking load, 6 three truss patterns compared, 7 a cut through the bridge and the three forces it exposes. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: walking the load. Motion grammar: nothing moves but what the hand moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

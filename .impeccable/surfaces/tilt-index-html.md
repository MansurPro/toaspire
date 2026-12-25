---
version: 1
slug: "tilt-index-html"
primary_target: "tilt/index.html"
related_targets: []
---

# Tilt (tilt/index.html)

Scope: a ball-in-a-maze tilting board; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), using its Instrument Walls layout and Instrument Drawing language. Wall: tomato ground, ink. The ball is cream: the single pigment on the wall, so it is never lost against ink walls or ink holes.
Content: an endless run of numbered boards. Each is a maze generated from its number and the window's proportions, with holes to skirt and a ringed target to reach. A clock, a count of drops, and the best time for that board.
Action: tilt the board (pointer, arrow keys or W A S D, or the phone's own tilt) to roll the ball to the target.
States: rolling, dropped down a hole (ball returns to the start), board cleared (next board follows), phone tilt not yet allowed, no WebGL.
Constraints: static files, three.js from a CDN, own physics (a circle against wall segments). No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The wall is the board: the maze is cut to the window's own proportions and fills it, and the whole wall tips under your hand. It refuses the wooden toy rendered on a table.

OWN-WORLD: The hub's tomato wall; maze walls, holes and target as flat ink solids; one cream ball with an ink band that shows it rolling. No wood, no lighting, no shadows.

STORY: The visitor tips the wall, the ball runs, skirts a hole, reaches the rings, and the next board is larger.

FIRST VIEWPORT: The maze fills the wall between a short title placard (top left) with the readout beside it (top centre: board, time, drops) and a small rail (bottom) with Restart and, on phones, Use phone tilt. The cream ball sits in the top-left cell, the target rings in the far cell.

FORM: the page is the board, candidate 5 of 7 on the surface list (dealt lead; the roll dealt 5, 1, 7); seed:ca086399372c8303. Candidates in order: 1 framed board with a score column, 2 flat top-down plan, 3 slab in perspective on a ground, 4 board beside a ladder of levels, 5 the page is the board, 6 a strip of boards side by side, 7 a small board held in a drawn hand. Constraint kept from the system: the Instrument Walls layout recorded in DESIGN.md. Signature interaction: the entire wall tips toward the pointer. Motion grammar: the board tips, the ball rolls; a dropped ball shrinks into the hole; with reduced motion the wall stays level and only the ball moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

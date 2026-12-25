---
version: 1
slug: "pinball-index-html"
primary_target: "pinball/index.html"
related_targets: []
---

# Pinball (pinball/index.html)

Scope: a pinball table; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), using its Instrument Walls layout and Instrument Drawing language. Wall: cobalt ground, cream ink. One playing piece in one pigment: a yellow ball with an ink band (the Playing Piece Rule, here on a wall where cream is already the ink).
Content: one table: two flippers, three bumpers, two slingshots, three rollover lanes at the top, a plunger lane. Three balls a game. Score, ball count, multiplier, best score.
Action: hold and release the plunger to launch; flip with the left and right keys or by pressing the left or right half of the table; keep the ball alive and light all three lanes to raise the multiplier.
States: ball waiting on the plunger, in play, ball saved (drained within a few seconds of launch), ball lost, game over, no WebGL.
Constraints: static files, three.js from a CDN, own physics (a circle against segments, circles and two turning flippers, in small steps). No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A pinball table drawn as a flat cream plan on a cobalt wall, under a backglass where the score is the biggest thing on the page. It refuses the chrome-and-LED arcade render.

OWN-WORLD: The hub's cobalt wall with every wall, post, bumper and flipper a flat cream solid seen in parallel projection; lit lanes fill in, unlit ones are rings; one yellow ball. No lighting, no glow, no gradients.

STORY: The visitor pulls the plunger, the ball rounds the top arc, rattles the bumpers, comes down to the flippers, and the score on the backglass climbs.

FIRST VIEWPORT: The whole table with the ball waiting in the plunger lane, and the backglass: the name, a large score of 0, the ball count and multiplier, and one line saying how to launch and flip. A rail with New game.

FORM: backglass-led, candidate 6 of 7 on the surface list (dealt lead; the roll dealt 6, 4, 5); seed:e04cb21cb32af178. Candidates in order: 1 table centred with a score column, 2 table cropped to fill the wall, 3 table seen steeply from the player's end, 4 the table as a flat plan, 5 the page's own chips as the bumpers, 6 backglass-led with the score as the headline, 7 two tables side by side. From candidate 4 it keeps the plan-like parallel projection. Constraint kept from the system: the Instrument Walls layout recorded in DESIGN.md, with the title placard and the readout merged into the backglass. Signature interaction: the flippers. Motion grammar: the ball, the flippers and the plunger move; a struck bumper swells and a kicking slingshot fattens for a tenth of a second; the gate appears when it shuts and a bar climbs beside the lane as the plunger is pulled. Nothing else moves, and none of it is decoration, so reduced motion changes nothing.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

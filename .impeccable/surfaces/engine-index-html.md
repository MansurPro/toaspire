---
version: 1
slug: "engine-index-html"
primary_target: "engine/index.html"
related_targets: []
---

# Engine (engine/index.html)

Scope: a toy: one steam cylinder cut open, with its slide valve and its indicator card; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: tomato ground, ink line, a cream playing piece (the indicator card).
Content: a cylinder in section with its piston, rod, crosshead and guides, connecting rod, crank and flywheel; over the cylinder the steam chest with the valve's seat, two ports with passages slanting to the cylinder's ends, the exhaust port between them and the slide valve working over all three; the eccentric on the shaft and its rod to the valve; steam shown as hatching, close at boiler pressure and wider as it expands; directly under the cylinder the indicator card: pressure at the left-hand end against the piston's place, a closed loop with a dot at the present moment and a dotted line up to the piston; turns a minute, where the steam is cut off, which way it runs.
Action: set the speed; set the cut-off (the valve's lap); run astern; with the speed at nothing, bar it round by hand with a button or the left and right keys.
States: standing, running ahead, running astern; at the left end: steam on, cut off and expanding, open to exhaust, cushioning; early and late cut-off (a thin card and a fat one); reduced motion (a quarter of the pace).
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The whole cleverness of a steam engine is in when its valve opens and shuts, and the indicator card is that timing drawn by the steam itself. The page puts the card's foot directly under the cylinder so that the piston, the valve and the pressure can be read off one vertical line. It refuses the puffing locomotive: nothing here but one cylinder and what happens in it.

OWN-WORLD: The hub's tomato wall; iron in ink line, the piston and crank filled; steam as ink hatching; the card in cream. Nothing else.

STORY: The visitor watches the valve slide and the hatching come and go on either side of the piston; shuts the regulator and bars the engine round a notch at a time, watching the dot go round the card; brings the cut-off earlier and sees the card's top shorten and its curve lengthen.

FIRST VIEWPORT: The cylinder and chest at the left running under steam, the flywheel turning at the right, the card being traced beneath the cylinder. Short title placard top left, readout top centre (turns a minute, cut-off, ahead or astern), a rail with the Speed and Cut off ranges, Astern, Bar it round (when standing) and a status line.

FORM: the cylinder and its card one above the other, the card's foot directly under the piston, candidate 7 of 7 on the surface list (dealt lead; the roll dealt 7, 3, 1); seed:bcd5da07bb2773d5. Candidates in order: 1 a steam cylinder cut open, piston and slide valve working, 2 the valve gear and its eccentric, 3 the indicator card drawn as it runs, 4 a beam engine, 5 a regulator and reverser to drive, 6 a governor's balls, 7 the cylinder and its card one above the other, the card's foot directly under the piston. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: barring the engine round by hand with the regulator shut. Motion grammar: the engine turns at the regulator's pace; the dot goes round the card; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

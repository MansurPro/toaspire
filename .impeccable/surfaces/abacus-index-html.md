---
version: 1
slug: "abacus-index-html"
primary_target: "abacus/index.html"
related_targets: []
---

# Abacus (abacus/index.html)

Scope: a small game: add a bill of six numbers on a soroban against the clock; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cream ground, cobalt ink.
Content: a soroban of five rods in its frame: a beam, one bead above it on each rod and four below; a bead that counts (pushed against the beam) filled, one that does not outlined; unit points on the beam; under each rod the figure it shows; the number to add now, which of the six it is, the time, the best.
Action: press a bead to push it to the beam or away, taking its neighbours with it; or with the keyboard choose a rod and set it by arrows or a figure key. Start the bill; when the frame reads the running total the next number is called.
States: free play before a bill, a number called, the frame at the running total (next number), the bill added (time and best), start again (asks twice).
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: An abacus does not calculate; it holds a number while the hand does the adding, and carrying is a movement of the fingers. The page gives the visitor a frame, calls numbers at them, and waits until the beads are right. It refuses the calculator with beads for a display.

OWN-WORLD: The hub's cream wall; frame, beam, rods and beads ruled in cobalt; the beads that count filled in cobalt. Nothing else.

STORY: The visitor pushes beads about and reads the figures under the rods; starts the bill and sets 43; is told to add 32 and finds it easy; is told to add 444 and has to clear a rod and push one bead on the next, which is carrying; finishes the bill and wants a better time.

FIRST VIEWPORT: The empty soroban with a figure under each rod. Short title placard top left, readout top centre (the number to add, which of six, time, best), a rail with Start the bill and a status line that calls the numbers.

FORM: a race against the clock of sums, candidate 4 of 7 on the surface list (dealt lead; the roll dealt 4, 2, 7); seed:ce06dfa0d5908f51. Candidates in order: 1 a soroban with a sum to work, 2 a counting frame of ten beads to a wire, 3 rods labelled with their places, 4 a race against the clock of sums, 5 one rod shown large with its rule of five and ones, 6 a shop tally with prices, 7 two abacuses, yours and a clerk's. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: pushing a bead to the beam and seeing it fill. Motion grammar: a bead slides to where it is pushed; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

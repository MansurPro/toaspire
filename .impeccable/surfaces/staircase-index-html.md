---
version: 1
slug: "staircase-index-html"
primary_target: "staircase/index.html"
related_targets: []
---

# Staircase (staircase/index.html)

Scope: a small game: pass six boats through a staircase of two canal locks; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: yellow ground, ink, a cobalt playing piece (the boat).
Content: a canal in side elevation climbing two steps: bottom pound, bottom chamber, top chamber, top pound; three gates, each with a paddle; the water in each part, hatched; the boat; boats passed, time, lockfuls of water spent, best time.
Action: over each gate, two buttons: open or shut the gate, draw or drop its paddle. A gate moves only with level water on both sides. Start the shift; start again asks twice.
States: before the shift, a boat waiting below or above, a chamber filling or emptying, a gate refusing (with the difference in centimetres), a boat in a gateway, the bottom chamber flooded over its gates, the top chamber drained to its sill, all six through.
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: In a staircase the top lock empties into the bottom one, so the two must be set before a boat goes either way: bottom empty, top full. The page lets the visitor find that out with real water: levels that only run downhill, gates that will not move against a head, and a towpath that floods. It refuses the valve-puzzle with arbitrary rules.

OWN-WORLD: The hub's yellow wall; bed, walls, gates, paddles and hatched water in ink; one cobalt boat. Nothing else.

STORY: The visitor lets the first boat into the bottom chamber, lets the top chamber down into it and watches the two meet at one level, takes her through and up; then meets a boat coming down with the bottom chamber still full, lets the top into it anyway, floods the towpath, and learns to set the staircase first.

FIRST VIEWPORT: The whole staircase in section with the bottom chamber empty and the top one full, and gate and paddle buttons standing over each of the three gates. Short title placard top left, readout top centre (boat, time, lockfuls, best), a rail with Start the shift and a status line.

FORM: a staircase lock, candidate 7 of 7 on the surface list (dealt lead; the roll dealt 7, 5, 4); seed:b00ed886d5e50c42. Candidates in order: 1 a side elevation of one lock, 2 a plan from above with mitre gates, 3 a flight of three separate locks, 4 the paddle gear close up, 5 a queue of boats both ways with a water budget, 6 a cut-away with culverts, 7 a staircase lock. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: drawing the middle paddle and watching one chamber fall as the other rises to meet it. Motion grammar: water levels move as the flow has them; the boat goes when a gate is open before her; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
version: 1
slug: "signal-index-html"
primary_target: "signal/index.html"
related_targets: []
---

# Signal Box (signal/index.html)

Scope: a small game: set the points on a track diagram so that each lettered wagon runs into the siding with its letter; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form and the Instrument Drawing language. Wall: tomato ground, ink, a cream playing piece (the wagons).
Content: one line coming in, three sets of points, four sidings lettered A to D, each ending in a buffer stop; wagons arriving one after another, each carrying a letter; how each set of points lies; wagons sorted, faults left, the best shift.
Action: draw the route with a finger or the pointer across the diagram (each set of points falls the way the stroke passes it), or press a siding's letter; later wagons arrive closer together and faster.
States: before the shift, wagons running, a wagon home, a wagon in the wrong siding, shift over after three faults, no WebGL.
Constraints: static files, three.js from a CDN. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The game is a signalman's diagram you draw on: the line that is set is ruled solid, the line that is not stops short of its points, and a stroke of the finger across the fan lays the road. It refuses the top-down toy train set.

OWN-WORLD: The hub's tomato wall; the diagram ruled in ink with the unset roads broken at the points; siding letters as round buttons; cream wagons carrying their letters. Nothing else.

STORY: The visitor sets a road for the first wagon with one stroke, finds the second wagon already past the first points when they change them, and learns to change each set of points only after the wagon ahead has cleared it and before the next arrives.

FIRST VIEWPORT: The whole fan from the incoming line to the four buffer stops, with one road set solid and a wagon waiting at the entrance. Short title placard top left, readout top centre (sorted, faults left, best), a rail with Start the shift and a status line.

FORM: a diagram where routes are drawn by dragging, candidate 6 of 7 on the surface list (dealt lead; the roll dealt 6, 1, 5); seed:715bd307566e3abe. Candidates in order: 1 a diagram with each set of points as its own button, 2 a model railway seen from above at an angle, 3 a lever frame under its diagram, 4 a single line with passing loops and a timetable, 5 a fan of sidings with wagons sorted by weight, 6 a diagram where routes are drawn by dragging, 7 a control desk of lamps only. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: the stroke that lays a road. Motion grammar: only the wagons move, at one steady speed for the whole fan; points change at once.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

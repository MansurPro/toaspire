---
version: 1
slug: "ferry-index-html"
primary_target: "ferry/index.html"
related_targets: []
---

# Ferry (ferry/index.html)

Scope: a small game: work a ferry back and forth across a river for a two-minute shift; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form and the Instrument Drawing language. Wall: cobalt ground, cream ink, a yellow playing piece (the boat).
Content: a reach of river seen from above, running fastest in midstream; a jetty to leave and a jetty to reach on the far bank; a weir at the downstream end; the boat with three arrows on it (the engine's push, the current, and where the boat actually goes); the count of crossings, the time left, the best shift.
Action: steer and throttle the boat (hold the pointer on the water, or arrow keys), land at the ringed jetty, cross again; the current strengthens with every crossing.
States: moored before the shift, under way, swept over the weir (put back at the last jetty), shift over, no WebGL.
Constraints: static files, three.js from a CDN. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The game is played on a navigator's diagram: the boat carries its own triangle of arrows, so every moment shows why pointing straight at the jetty lands you downstream of it. It refuses the scenic boat game with a painted river.

OWN-WORLD: The hub's cobalt wall; banks, jetties, weir, flow marks and arrows ruled in cream; one yellow boat. Nothing else.

STORY: The visitor points at the far jetty, is carried past it, sees the dashed arrow lying downstream of where the bow points, learns to aim upstream until the dashed arrow lies on the jetty, and then races the clock as the current stiffens.

FIRST VIEWPORT: The reach with the boat moored at the near jetty, the far jetty ringed, flow marks showing the fast middle. Short title placard top left, readout top centre (crossings, time left, best), a rail with Cast off and a status line.

FORM: plan view with the triangle of arrows drawn on the boat, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 1, 5); seed:feeb40829a6c96cc. Candidates in order: 1 plan view of the whole reach, 2 a chase view from behind the boat, 3 plan view with the triangle of arrows on the boat, 4 plan beside a cross-section of the current, 5 a long side-scrolling river, 6 plan that keeps every past crossing's track, 7 a compass-first instrument panel. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: holding a course upstream of the target. Motion grammar: the water's marks drift with the current; the boat moves only as steered and carried.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

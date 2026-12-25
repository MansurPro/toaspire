---
version: 1
slug: "wells-index-html"
primary_target: "wells/index.html"
related_targets: []
---

# Wells (wells/index.html)

Scope: a toy: the map that nearest-neighbour makes (a Voronoi diagram), and what happens when each centre drifts to the middle of its own region; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: tomato ground, ink line, cream playing pieces (the wells).
Content: a rectangular common, sixteen by ten; two to twelve wells on it as cream discs; the parish of each well outlined, with a dot at its middle; under a mouse, a line from the pointer to its nearest well (every spot belongs to its nearest well, so every boundary is straight and lies half way between two wells); a readout of the number of wells and the largest and smallest parish as shares of the common; a status line.
Action: drag any well (or focus the common: arrow keys move a well, shift for bigger steps, space chooses the next); a Wells range for how many; Let them drift moves every well toward the middle of its own parish until nothing moves, and Hold stops it.
States: the opening scatter; a well dragged; very unequal parishes; drifting; settled (every well in the middle of its parish); two wells; twelve wells; reduced motion (the wells are shown settled at once).
Constraints: static files, a plain 2D canvas, no libraries. Each parish is found by cutting the common with the half-way line to every other well. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Nobody draws these boundaries: they are what is left when everyone goes to the nearest well. The page lets the visitor move the wells and watch straight boundaries swing, each always half way between two of them, and then lets the wells drift to the middles of their own parishes, which usually brings the shares closer without anyone dividing anything. It refuses the coloured mosaic: outlines only, on one ground.

OWN-WORLD: The hub's tomato wall, boundaries in ink, wells in cream. Nothing else.

STORY: The visitor drags one well and sees only its neighbours' boundaries move; crowds three wells into a corner and reads the largest parish at several times the smallest; presses Let them drift and watches the wells spread until the shares are nearly alike; adds wells and does it again.

FIRST VIEWPORT: The common with six wells and their parishes. Short title placard top left, readout top centre, a rail with Let them drift, the Wells range and a status line.

FORM: wells to drag, and a drift that evens the parishes, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 7, 6); seed:1e58f8b8bd36dc16. Candidates in order: 1 the map alone with points to drag, 2 a pointer that shows its nearest well and the distance, 3 wells to drag, and a drift that evens the parishes, 4 the half-way lines drawn in full before they are cut, 5 circles growing until they meet, 6 a giraffe's coat, 7 the triangles that join neighbouring wells. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: dragging a well. Motion grammar: nothing moves but what the hand moves, and the wells drifting when let go.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

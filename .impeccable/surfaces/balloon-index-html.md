---
version: 1
slug: "balloon-index-html"
primary_target: "balloon/index.html"
related_targets: []
---

# Balloon (balloon/index.html)

Scope: a small game: fly a hot-air balloon to a cross on a field using only the burner; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form and the Instrument Drawing language. Wall: cream ground, cobalt ink, a tomato playing piece (the balloon's envelope).
Content: a square field seen from the south and above with no perspective; the launch, the cross and its ring; north; the balloon, its shadow and its track over the ground; a tower of five layers of air rising from the shadow, each with an arrow for that layer's wind, the balloon's own layer drawn heavier; flight number, fuel, metres from the cross, best total.
Action: hold the burner (the button, anywhere on the sky, or the space bar) to climb, let go to sink; land as near the cross as possible. Three flights, each with new winds and a new cross.
States: on the ground before the first burn, climbing, sinking, out of gas, landed (with the distance), carried out of the field, three flights done (total and best), no WebGL.
Constraints: static files, three.js from a CDN. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A balloon cannot be steered, only raised and lowered, and it goes where the air at its height is going. The page draws the wind as a tower of arrows that travels with the balloon, so choosing a height is visibly choosing a direction. It refuses the arcade balloon that tilts left and right.

OWN-WORLD: The hub's cream wall; field, tower, arrows, track and basket ruled in cobalt; one tomato envelope. Nothing else.

STORY: The visitor burns, climbs through a layer going the wrong way into one going towards the cross, overshoots because hot air answers late, sinks back, and learns to read two layers ahead and come down through the last one onto the ring.

FIRST VIEWPORT: The field with its cross, the balloon on its launch with the five-arrow tower standing over it. Short title placard top left, readout top centre (flight, fuel, metres off, best), a rail with the burner and a status line.

FORM: a wind tower diagram, an arrow for each layer with the balloon rising through it, candidate 4 of 7 on the surface list (dealt lead; the roll dealt 4, 6, 1); seed:4749e19b0e5aa2a9. Candidates in order: 1 a balloon over fields in 3D from behind, 2 a side elevation of altitude against distance, 3 a map from above with an altitude dial, 4 a wind tower diagram, 5 a race of two balloons, 6 dropping a marker on a target, 7 a night glow. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: holding the burner and watching which arrow the balloon rises into. Motion grammar: the balloon rises, sinks and drifts as the air has it; the tower goes with it; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

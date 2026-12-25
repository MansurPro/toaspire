---
version: 1
slug: "tack-index-html"
primary_target: "tack/index.html"
related_targets: []
---

# Tack (tack/index.html)

Scope: a small game: beating a sailing boat upwind to a buoy against the clock; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cream ground, cobalt line, a tomato playing piece (the boat).
Content: seen from above, a channel between two ruled banks with the wind blowing straight down it (three dashed arrows, named); a buoy six lengths upwind with a dashed ring showing how near counts; the boat as a tomato hull with a ruled sail that lies half way between her heading and the wind (dashed and streaming when it flaps); her track ruled behind her; a readout of the time, her speed as a share of her best, how much of it gains upwind, and the best time kept; a status line naming the point of sail and what it does.
Action: Cast off, Hold, Sail on; steer with the Helm range (the heading asked for, up to 120 degrees either side of the wind's eye, in fives; under way she swings round to it at a fixed rate, so a tack costs way) or the left and right arrow keys from anywhere; Back to the start (asks twice mid-run).
States: in the wind's eye (sail flaps, way lost); close-hauled (gaining); reaching (fast, no gain); running (the wrong way); on a bank; at the buoy (time, turns, best).
Constraints: static files, a plain 2D canvas, no libraries. Speed on each heading comes from a table (nothing inside 38 degrees of the wind, best with the wind abeam); the boat gathers and loses way gradually. The game moves under reduced motion too, since the movement is the game. The best time is kept in localStorage. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A sailing boat cannot go where the wind comes from, and gets there anyway. The page gives the visitor the helm and a buoy dead upwind, so they find the dead zone by stalling in it, find that forty-five degrees off gains ground, and find that the only way up is to turn through the wind and gain on the other side. It refuses the diagram of the points of sail: the track on the water draws it.

OWN-WORLD: The hub's cream wall, banks, wind and track in cobalt, the boat in tomato. Nothing else.

STORY: The visitor points at the buoy and the boat sits flapping; bears away and she moves off toward one bank; turns through the wind before the bank and heads for the other; three or four legs later rounds the buoy in sixteen seconds and tries to beat it.

FIRST VIEWPORT: The channel, the buoy at the top, the boat at the bottom, head to wind and pointed at the buoy. Short title placard top left, readout top centre, a rail with Cast off, the Helm range, Back to the start and a status line.

FORM: the helm in the visitor's hand and a buoy dead upwind, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 6, 1); seed:f0e2b955fa4dae55. Candidates in order: 1 the points of sail as a dial, 2 a sail and the forces on it, 3 the helm in the visitor's hand and a buoy dead upwind, 4 two boats on different tacks raced, 5 a shifting wind, 6 the speed table drawn as a curve, 7 a course round three marks. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: putting the helm over through the wind. Motion grammar: the boat sails and leaves her track; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

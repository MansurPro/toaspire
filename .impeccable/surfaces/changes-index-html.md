---
version: 1
slug: "changes-index-html"
primary_target: "changes/index.html"
related_targets: []
---

# Changes (changes/index.html)

Scope: a toy with a game inside it: six church bells rung in changes, heard and drawn; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: ink ground, yellow ink.
Content: a tower in section: six bells hanging from a frame, numbered, the treble smallest; a rope from each through the floor; under the floor the ropes drawn down through every row rung, crossing where bells change places; the row being rung with a dot for each blow struck; the method's name, the row number and the row in figures; for a visitor ringing a bell, how many blows were struck true.
Action: press Ring to hear a method (plain hunt, Plain Bob, Cambridge) from rounds back to rounds; choose a bell of your own and strike it in its place with the space bar or a tap; mute.
States: standing in rounds, ringing rounds, ringing the method, the visitor's bell silent until pulled, a pull early or late, the bells come round, stood early, sound unavailable or muted, reduced motion (no swing, rows step).
Constraints: static files, a plain 2D canvas and WebAudio, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Change ringing is not a tune but a braid: each row swaps neighbours, and a bell's whole part is the path its rope takes through the rows. The page hangs the ropes from the bells and lets them cross as the bells do, so the method is seen being made while it is heard. It refuses the piano-roll and the number grid.

OWN-WORLD: The hub's ink wall; frame, bells, floor and ropes ruled in yellow; the visitor's own bell filled and its rope ruled double. Nothing else.

STORY: The visitor presses Ring, hears rounds run down the scale, watches the ropes begin to cross in plain hunt and come back straight, tries Plain Bob and sees one rope dodge, then takes bell 2 and finds that ringing means knowing which place you are in, not which note you are.

FIRST VIEWPORT: Six bells on their frame with ropes falling straight through the floor. Short title placard top left, readout top centre (method, row, figures), a rail with Ring, Mute, method chips, bell chips and a status line.

FORM: a tower cross-section with ropes, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 2, 5); seed:ad2fa83d962057b8. Candidates in order: 1 the line diagram growing row by row, 2 six bell wheels seen from above, 3 a tower cross-section with ropes, 4 a grid of figures scrolling, 5 ring one bell yourself in the right place, 6 a braid of six strands, 7 a circle of ringers. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: pressing Ring and watching the straight ropes begin to cross. Motion grammar: each bell swings as it strikes; the rows move down from the floor at the pace of the ringing; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

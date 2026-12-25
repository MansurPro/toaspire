---
version: 1
slug: "doors-index-html"
primary_target: "doors/index.html"
related_targets: []
---

# Doors (doors/index.html)

Scope: a game: the three-door prize puzzle, played for real with a running tally; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form, with no canvas: the doors are buttons in the page. Wall: tomato ground, ink line, a cream playing piece (the prize).
Content: three doors in a row (or ten in two rows), numbered; a closed door solid; an opened door its dashed frame, with the prize shown as a cream disc if it is there; the door the visitor holds wearing a second ring; a readout of the visitor's two tallies (kept, swapped) and, apart from them, the page's own hundreds; each number of doors keeps its own; a status line.
Action: choose a door; the host opens every other door but one, all empty; tap your own door to keep it or the other closed door to swap; Deal again; Play a hundred each way (offered once one game has been played by hand) has the page play a hundred kept and a hundred swapped; Doors chips (3 or 10). In the host phase the two shut doors say Keep and Swap.
States: choosing; host has opened; won or lost by keeping or swapping; tallies too thin to say; tallies thick enough to compare; ten doors.
Constraints: static files, no canvas, no libraries. The host knows where the prize is and never opens it or the visitor's door. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Nearly everyone is sure the swap makes no odds, and no argument shifts them as fast as a tally does. The page deals the game honestly, lets the visitor play it by hand, and then lets them play two hundred at a press, so the two rates sit side by side: a third and two thirds. Ten doors makes the reason plain to the eye: one door you chose blind, and one the host pointedly left shut. It refuses the proof by tree diagram.

OWN-WORLD: The hub's tomato wall, doors in ink, the prize in cream. Nothing else.

STORY: The visitor chooses a door, sees an empty one opened, keeps theirs on principle and loses; plays a few more; presses Play a hundred each way and reads 31 of 100 against 68 of 100; switches to ten doors, watches the host throw open eight, and sees why.

FIRST VIEWPORT: Three closed doors. Short title placard top left, readout top centre, a rail with Deal again, Play a hundred each way, the Doors chips and a status line.

FORM: the game by hand with a tally, a hundred at a press, and ten doors, candidate 7 of 7 on the surface list (dealt lead; the roll dealt 7, 3, 1); seed:7cd9371119600004. Candidates in order: 1 the game alone, 2 a tree of the nine cases, 3 a simulation only, 4 two players side by side, one keeping and one swapping, 5 a hundred doors, 6 a host who opens at random, 7 the game by hand with a tally, a hundred at a press, and ten doors. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: keep or swap. Motion grammar: nothing moves; doors change state.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

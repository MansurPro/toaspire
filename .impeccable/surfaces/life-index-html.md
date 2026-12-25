---
version: 1
slug: "life-index-html"
primary_target: "life/index.html"
related_targets: []
---

# Life (life/index.html)

Scope: a toy: a cellular automaton with the birth-on-three, survive-on-two-or-three rule, and a page that names what a pattern is doing; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cream ground, cobalt line; no playing piece.
Content: a ruled board of squares filling the wall between placard and rail (it wraps at its edges); a live square filled, an empty one marked by a dot; a readout of the generation, the number alive, and how many were born and died in the last step; a status line that states the rule at the start and afterwards says what the pattern is doing: nothing left, still, repeating every so many steps, walking (the same shape every so many steps, so far over), or still changing.
Action: tap or drag on the board to bring squares to life or clear them; Step for one generation; Run and Hold; lay down a starting pattern (Block, Three in a row, Glider, The R, Nothing).
States: empty board; a pattern at generation nought; still; blinking; walking; busy; died out; running; reduced motion (Run takes ten steps and stands).
Constraints: static files, a plain 2D canvas, no libraries. Seven generations a second. The board's size follows the window and keeps what was alive. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: One rule about neighbours, applied to every square at once, is enough to make things that sit, things that blink and things that walk, and nobody can tell which a pattern will be except by running it. The page hands over the board and the step, and does the one thing a visitor cannot easily do by eye: it watches the shape and says when it has come round again, and how far it has moved. It refuses the gallery of famous patterns: four small starts, and the rest is the visitor's.

OWN-WORLD: The hub's cream wall, squares and board in cobalt. Nothing else.

STORY: The visitor steps a glider four times and is told it is the same shape one square on; lays down three in a row and sees them blink; lays down five squares and watches them boil for hundreds of steps; paints their own and finds out what it does.

FIRST VIEWPORT: The board with a glider in the middle. Short title placard top left, readout top centre, a rail with Run, Step, the five lay-down buttons and a status line.

FORM: the board with a watcher that names what the pattern is doing, candidate 4 of 7 on the surface list (dealt lead; the roll dealt 4, 6, 2); seed:ff10959e281a5976. Candidates in order: 1 the board alone, 2 a catalogue of named patterns, 3 one square's neighbours counted aloud, 4 the board with a watcher that names what the pattern is doing, 5 a population graph, 6 rules to change, 7 a one-dimensional rule drawn row by row. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: Step. Motion grammar: the board changes a generation at a time; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
version: 1
slug: "parity-index-html"
primary_target: "parity/index.html"
related_targets: []
---

# Parity (parity/index.html)

Scope: a game: a seven-bit code that finds and mends one spoiled bit, shown as three overlapping circles; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: ink ground, cream line, a yellow playing piece (the spoiled bit, once found).
Content: three overlapping circles A, B and C; seven bits, one in each of the seven regions (a one filled, a nought a ring; the three outer check bits dashed); beside each circle its count of ones and whether that is odd or even; an odd circle's label is inverted; a readout of messages mended in a row and the best run; a status line.
Action: before sending, tap any of the four inner bits to set the message (the check bits follow); Send it (the page spoils one of the seven at random); then tap the bit believed spoiled; Show me gives it away and ends the run; A new message starts again.
States: setting the message; sent with one bit spoiled; a wrong guess (explained by which circles that bit lies in); mended; shown.
Constraints: static files, a plain 2D canvas for the circles with HTML buttons for the bits, no libraries. The best run is kept in localStorage. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Three bits that say nothing new are enough to find and mend any one mistake in seven, and the reason can be seen: seven places are the seven ways of being inside some of three circles, so the set of circles that turn odd names exactly one place. The page lets the visitor send a message, has it spoiled, and leaves them to read the circles. It refuses the table of binary positions: the picture is the proof.

OWN-WORLD: The hub's ink wall, circles and bits in cream, the mended bit in yellow. Nothing else.

STORY: The visitor sets four bits and sees the outer three fall in line; sends it; two circles' labels invert to odd; they tap a bit in only one of them and are told why that cannot be it; they tap the place shared by just those two and it turns yellow, mended.

FIRST VIEWPORT: The three circles with a message set and every circle even. Short title placard top left, readout top centre, a rail with Send it and a status line.

FORM: the code as three circles with the spoiled bit to find, candidate 6 of 7 on the surface list (dealt lead; the roll dealt 6, 1, 3); seed:6c983af12a11b20e. Candidates in order: 1 a row of seven lamps with numbered positions, 2 one parity bit that only detects, 3 a message sent down a noisy line as text, 4 a grid with row and column checks, 5 the table of syndromes, 6 the code as three circles with the spoiled bit to find, 7 two spoiled bits and what goes wrong. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: tapping the bit that puts the circles right. Motion grammar: nothing moves; bits and rings change state.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

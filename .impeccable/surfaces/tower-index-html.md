---
version: 1
slug: "tower-index-html"
primary_target: "tower/index.html"
related_targets: []
---

# Tower (tower/index.html)

Scope: a puzzle: the three-peg tower, and the rule that solves it without planning; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form, with no canvas: the pegs are buttons in the page. Wall: ink ground, cream line, a yellow playing piece (the smallest disc).
Content: three pegs on a base, three to six discs stacked largest at the bottom, the smallest in yellow; a readout of moves made, the least it can take (one less than two to the number of discs) and the visitor's fewest for that count; a status line.
Action: tap a peg to lift its top disc and another peg to put it on (a larger on a smaller is refused and said); or play by rule with three buttons: Small disc Left and Right, then The only other move (the status line says where keeping the drill up leads: the right peg, the middle, or round in a ring); Discs chips (3 to 6); Start again (asks twice mid-game, as does changing the count).
States: the stack on the left; a disc lifted; an illegal drop refused; the tower on the right peg (in the least moves or not); the tower on the middle peg (the small disc went round the wrong way for that count); the only other move unavailable.
Constraints: static files, no canvas, no libraries. The fewest moves for each count is kept in localStorage. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The tower looks like a puzzle of foresight and is a two-beat drill: the small disc one peg round, then the only other move there is, over and over. The page gives the puzzle by hand and the drill as buttons, so the visitor can press their way through and see the stack walk across, then find that the way round depends on whether the count is odd or even. It refuses the animated solution: nothing moves unless pressed.

OWN-WORLD: The hub's ink wall, pegs and discs in cream, the smallest disc in yellow. Nothing else.

STORY: The visitor moves discs by hand and gets tangled; tries Small disc right, then The only other move, and keeps alternating: with four discs the tower arrives on the right peg in fifteen; with five the same drill lands it on the middle peg, and the page says the small disc must go the other way.

FIRST VIEWPORT: Four discs on the left peg. Short title placard top left, readout top centre, a rail with Start again, the Discs chips, the three rule buttons and a status line.

FORM: the puzzle by hand with the two-beat rule on buttons, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 4, 5); seed:63b91fc157e492bc. Candidates in order: 1 the puzzle alone with a move counter, 2 a solver that plays itself, 3 the puzzle by hand with the two-beat rule on buttons, 4 the moves written as binary counting, 5 a graph of all positions, 6 discs dragged with the pointer, 7 four pegs. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: Small disc, then the only other move. Motion grammar: a lifted disc rises clear of its rod and a moved disc travels to its place; nothing moves unless pressed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

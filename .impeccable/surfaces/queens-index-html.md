---
version: 1
slug: "queens-index-html"
primary_target: "queens/index.html"
related_targets: []
---

# Queens (queens/index.html)

Scope: a puzzle: eight queens on a chessboard, none able to take another; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form, with no canvas: the squares are buttons in the page. Wall: ink ground, cream line, yellow playing pieces (the queens).
Content: a chessboard of sixty-four squares in the wall's two enamels; a queen as a yellow disc; a dot on every square some queen covers, so the safe squares stand clear; a readout of queens down, safe squares left, and ways found out of ninety-two; a status line that says why a square is refused, when a start cannot be finished, and what a finished board is.
Action: tap a safe square to set a queen down; tap a queen to take it up; arrow keys walk the board; Clear the board (asks twice with four to seven queens down).
States: empty board; some queens down; a covered square tapped (named with the queen that covers it); a row or column left with no queen and no safe square (told, as a start that cannot be finished); no safe square left; eight down (a new way, or one found before).
Constraints: static files, no canvas, no libraries. The ways found are kept in localStorage. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The puzzle feels like bad luck and is arithmetic: each queen covers its row, its column and two slanting lines, so the board closes in faster than it looks, and a start is often lost four queens before the visitor finds out. The page shows the covered squares as they are covered and says when a row or column has been shut out, so the visitor learns to read the board rather than hope. It refuses to solve it for them.

OWN-WORLD: The hub's ink wall, the board in cream and ink, the queens in yellow. Nothing else.

STORY: The visitor sets down four queens and the board is nearly all dots; sets a fifth and is told a row has no safe square left; takes queens up and tries again; at last stands eight and is told this is one of ninety-two; clears the board to look for another.

FIRST VIEWPORT: The empty board. Short title placard top left, readout top centre, a rail with Clear the board and a status line.

FORM: the board that shows what is covered and counts the ways found, candidate 4 of 7 on the surface list (dealt lead; the roll dealt 4, 6, 5); seed:1648d7882cdd956d. Candidates in order: 1 the board alone, 2 a solver stepping through its tries, 3 all ninety-two shown as small boards, 4 the board that shows what is covered and counts the ways found, 5 boards of other sizes, 6 a queen's lines drawn as rays, 7 the twelve families and their turnings. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: setting a queen down. Motion grammar: nothing moves; squares change state.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

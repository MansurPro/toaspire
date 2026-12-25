---
version: 1
slug: "nim-index-html"
primary_target: "nim/index.html"
related_targets: []
---

# Nim (nim/index.html)

Scope: a game: Nim against the page, and the sum that wins it; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form, with no canvas: the matches are buttons in the page. Wall: cobalt ground, cream line, yellow playing pieces (the match heads).
Content: rows of matches (three, five and seven; or one, three, five and seven); taken matches left as outlines, the page's latest take dashed; when Sums is on, each row written as fours, twos and ones in three columns of dots, and under them whether each column is odd or even; a readout of matches left, wins in a row and the best run; a status line.
Action: tap a match to take it and all those to its right in its row; the page then takes its turn after a pause; Start again (asks twice mid-game); chips for the rows and for who goes first; a Sums toggle.
States: your turn; the page choosing; you won; the page won; sums on or off; the even start (one, three, five, seven) where going first loses to perfect play.
Constraints: static files, no canvas, no libraries. Last match wins. The page plays perfectly: it hands over even columns whenever it can. The best run is kept in localStorage. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Nim looks like a game of nerve and is a game of one sum. The page lets the visitor lose to a perfect player first, then offers the sum: write each row as fours, twos and ones, and hand over columns that are all even. It refuses the tutorial: the sum stays off until asked for.

OWN-WORLD: The hub's cobalt wall, matches in cream with yellow heads, outlines where matches were. Nothing else.

STORY: The visitor takes a few matches, the page answers, and the last match goes to the page; they turn on Sums and see three columns marked odd and even; they find the move that makes all three even and win; they try one, three, five and seven, lose going first, and work out to let the page begin.

FIRST VIEWPORT: Three rows of matches in the middle of the wall. Short title placard top left, readout top centre, a rail with Start again, the Rows and First chips, the Sums toggle and a status line.

FORM: the game played against a perfect page, with the sum on a switch, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 6, 1); seed:da574a5518376bd4. Candidates in order: 1 one row, take one to three, 2 two visitors on one screen, 3 the game played against a perfect page, with the sum on a switch, 4 the sum always shown, 5 a tree of positions, 6 heaps as stacked coins, 7 the misère game. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: tapping a match takes it and all to its right. Motion grammar: matches lift under the pointer to show what would go; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
version: 1
slug: "sieve-index-html"
primary_target: "sieve/index.html"
related_targets: []
---

# Sieve (sieve/index.html)

Scope: a number puzzle: the sieve of Eratosthenes worked by hand; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form, with no canvas: the numbers are buttons in the page. Wall: tomato ground, ink line; no playing piece.
Content: the numbers 1 to 100, ten to a row; a standing number boxed; a struck number left readable with a line through it and no box; the numbers tapped shown inverted; 1 in a dashed box; a readout of how many stand, how many are still to strike, taps made and the fewest taps kept; a status line that says what each tap struck, or why it struck nothing.
Action: tap a number to strike every larger multiple of it; arrow keys walk the board; Wipe starts again (asks twice mid-board).
States: the full board; part sifted; a wasted tap (nothing new); a tap on a struck number (told its factors); only primes standing; done in four (the fewest); reduced motion (strikes appear at once).
Constraints: static files, no canvas, no libraries. The fewest taps is kept in localStorage. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Finding the primes to a hundred looks like ninety-nine questions and is four strokes: strike the multiples of 2, 3, 5 and 7 and nothing that is not prime survives, because any such number up to 100 has a factor no bigger than 10. The page gives the visitor the board and the stroke, counts what is still standing that should not be, and lets them find how few taps it takes. It refuses to colour the primes in advance.

OWN-WORLD: The hub's tomato wall, numbers boxed in ink, the tapped ones inverted. Nothing else.

STORY: The visitor taps 2 and half the board is struck in a run; taps 4 and is told nothing new fell; works on through 3, 5 and 7 and the count of non-primes reaches nothing; reads why four was enough; wipes and does it in four.

FIRST VIEWPORT: The hundred numbers, all standing. Short title placard top left, readout top centre, a rail with Wipe and a status line.

FORM: the board sifted by the visitor's own taps, with a count of what should not be standing, candidate 5 of 7 on the surface list (dealt lead; the roll dealt 5, 1, 4); seed:1e8f46499b2237d1. Candidates in order: 1 the sieve run automatically, 2 a number line with hops, 3 a spiral of numbers, 4 factor trees, 5 the board sifted by the visitor's own taps, with a count of what should not be standing, 6 primes as a staircase, 7 a board that grows to a thousand. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: one tap strikes a whole family. Motion grammar: a strike runs up the board multiple by multiple; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

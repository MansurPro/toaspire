---
version: 1
slug: "balance-index-html"
primary_target: "balance/index.html"
related_targets: []
---

# Balance (balance/index.html)

Scope: a small logic game: the false coin found with a balance in three weighings; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cream ground, cobalt line, a tomato playing piece (the false coin, shown only at the end).
Content: a beam balance (post and foot, beam on a knife edge, pointer and its mark, two pans each on two cords); twelve or nine numbered coins as round buttons laid over the drawing, in a tray or on the pans; the weighings so far as a numbered list; which weighing this is, the run of right answers, the best run.
Action: drag coins onto the pans and back (or press a coin to move it along, or use the left, right and down keys on it); weigh; name the false coin (press it, then say heavier or lighter); choose nine coins or twelve; another set.
States: pans empty, loaded unevenly (weighing refused), weighed (left down, right down, level; the beam stays tipped only while the pans hold what was weighed), weighings used up, naming (the accused coin ringed), right or wrong (the false coin shown in tomato), a run of right answers.
Constraints: static files, a plain 2D canvas with buttons over it, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The twelve-coin puzzle is usually told as a riddle with a trick answer. Here it is a balance on a bench and a dozen coins to pick up, so the visitor finds out what a weighing can tell them by doing one, and learns that a level beam is as much news as a tipped one. It refuses the solution: nothing is ever suggested.

OWN-WORLD: The hub's cream wall; balance, coins and figures in cobalt; the false coin, once told, in tomato. Nothing else.

STORY: The visitor puts four coins on each pan and weighs: level. So it is one of the four left in the tray. They put three of those against three known good ones, and so on; at the end they ring a coin, say lighter, and are told.

FIRST VIEWPORT: The balance with empty pans and the coins in their tray beneath. Short title placard top left, readout top centre (which weighing, the run, the best), a rail with Weigh, the Coins chips, Name the false coin, the list of weighings and a status line.

FORM: the pans loaded by hand, coin by coin, candidate 4 of 7 on the surface list (dealt lead; the roll dealt 4, 5, 6); seed:d8d7f013cdac831c. Candidates in order: 1 twelve coins and a balance, three weighings, 2 a beam balance drawn large and tilting, 3 a ledger of weighings to reason from, 4 the pans loaded by hand, coin by coin, 5 nine coins and two weighings to warm up, 6 naming the coin and whether it is heavy or light, 7 a grocer's scale with weights. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: dragging a coin onto a pan. Motion grammar: the beam swings to its answer and the coins ride with it; a coin let go slides to its place; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

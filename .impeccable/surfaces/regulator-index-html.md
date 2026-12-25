---
version: 1
slug: "regulator-index-html"
primary_target: "regulator/index.html"
related_targets: []
---

# Regulator (regulator/index.html)

Scope: a small game: set a pendulum clock right in as few days as possible; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: ink ground, yellow ink.
Content: two dials side by side, the true time and your clock; under your clock its pendulum, the bob, and the nut the bob sits on; a chart of the clock's error after each day that has passed, fast above the line of true time and slow below, on a scale that gives the last second as much room as the first minutes, with the goal of one second ruled either side; the day number, the last error read, the best.
Action: let a day pass; turn the nut under the bob up or down by twelfths of a turn; start another clock.
States: a clock not yet read, a day passing (both dials run round twice), an error read fast or slow, the nut turned, within a second a day (done), another clock, reduced motion (the day passes at once and the pendulum hangs still).
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A pendulum clock is regulated by reckoning, not fiddling: read one day's error against the true time, know what a turn of the nut is worth, and turn it that much. The page puts the true dial beside the visitor's and charts each day's error, so a reckoned turn lands on the line and a guessed one walks towards it. It refuses the slider that shows its answer as it moves.

OWN-WORLD: The hub's ink wall; dials, hands, pendulum, nut and chart in yellow. Nothing else.

STORY: The visitor lets a day pass and finds the clock two minutes slow; nudges the nut and loses another day finding it still a minute out; then works out from those two readings what a turn is worth, turns the nut that much, and the next mark sits between the dashed lines.

FIRST VIEWPORT: The two dials both at twelve, the pendulum swinging under the visitor's, and the empty chart with its line and dashed goal. Short title placard top left, readout top centre (day, last error, best), a rail with Let a day pass, the Nut range field and a status line.

FORM: two dials side by side, yours and the true, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 4, 2); seed:18a2f5ee460dfc6b. Candidates in order: 1 the anchor and wheel close up, 2 the whole clock with pendulum and dial, 3 two dials side by side, 4 a rate chart over days, 5 the rating nut and its thread close up, 6 a ledger of days and errors, 7 the pendulum alone with its length marked. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: letting a day pass and watching the two dials come to rest apart. Motion grammar: the pendulum swings at its own period; a passing day turns both dials; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
version: 1
slug: "shuffle-index-html"
primary_target: "shuffle/index.html"
related_targets: []
---

# Shuffle (shuffle/index.html)

Scope: a toy: how riffle shuffles mix a pack of cards, seen as a plot; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cream ground, cobalt line, a tomato playing piece (the first card, to follow).
Content: a square plot with two ruled axes, named along themselves (place in the pack across, which card up); fifty-two dots, one a card, each joined by a ruled line to the next in number while that one lies further down the pack (so a rising run is a line); one card (the twenty-seventh) larger and in tomato; a readout of riffles made, rising runs in the pack now, and the count a mixed pack has (about 26); a status line that says what the number of runs means at each stage.
Action: Riffle (an honest riffle: a fair cut, cards falling from either hand as likely as that hand has cards); A perfect riffle (cut exactly in half and alternate); New pack (asks twice once a few riffles have been made).
States: a new pack (one straight line); one to four riffles (visible stripes, at most doubling); mixed (about as many runs as chance); perfect riffles only (exact stripes, counting down to eight); back in order after eight perfect riffles.
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A riffle does not scramble a pack: it lays two rising runs together, and so can only double the number of runs there are. A thrown pack has about twenty-six, so four riffles cannot do it; about seven can. Drawn as a plot, this is seen at a glance: one line, two, four, eight, then a cloud. And the same move done perfectly eight times is no shuffle at all. It refuses the picture of playing cards: fifty-two dots say more.

OWN-WORLD: The hub's cream wall, axes and dots in cobalt, the first card in tomato. Nothing else.

STORY: The visitor presses Riffle and the line splits in two; again, four; again, eight stripes still plain; by seven or eight the page says the pack is about as mixed as chance; they open a new pack and press A perfect riffle eight times, and the straight line comes back.

FIRST VIEWPORT: The plot with one straight rising line of dots. Short title placard top left, readout top centre, a rail with Riffle, A perfect riffle, New pack and a status line.

FORM: the pack as a plot of place against card, riffled a press at a time, candidate 7 of 7 on the surface list (dealt lead; the roll dealt 7, 1, 5); seed:4feb29d76701f19f. Candidates in order: 1 a fan of drawn cards, 2 two hands and falling cards animated, 3 a graph of mixedness against riffles, 4 one card followed through the pack, 5 perfect riffles alone and their cycle, 6 other shuffles compared, 7 the pack as a plot of place against card, riffled a press at a time. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: Riffle. Motion grammar: nothing moves; the dots stand in their new places at each press.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

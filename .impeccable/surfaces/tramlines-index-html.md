---
version: 1
slug: "tramlines-index-html"
primary_target: "tramlines/index.html"
related_targets: ["tramlines/net.js"]
---

# Tramlines (tramlines/index.html)

Scope: a transit-building game against the clock; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: tomato ground, aubergine line; the four lines take the hall's other enamels.
Content: a town made from its number, a river, stops of three kinds opening one after another, up to four lines with their trams, people waiting; a readout of day and hour, people carried, rail left and best; a status line.
Action: drag from stop to stop to lay a line, back to take it up; add a tram; pause; double time; next town.
States: before the first line (the clock waits); running; stopped; a stop over full (its ring grows); over, with a best kept for each town.
Constraints: static files, a plain 2D canvas, no libraries; net.js holds the town with no drawing in it. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A network is easy at noon. What tests it is that the whole town turns round twice a day, so the lines must work both ways with the same rail. It refuses the realistic city: this is the map, and the map runs.
FIRST VIEWPORT: three stops and a river, and one sentence saying how to join them.
Signature interaction: drawing a line on from its end as a new stop opens.

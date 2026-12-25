---
version: 1
slug: "sundial-index-html"
primary_target: "sundial/index.html"
related_targets: []
---

# Sundial (sundial/index.html)

Scope: a sundial for any place, date and hour; one of the collection's projects, and a companion to the Orrery. Mode: Operate.
World: inherits the hub's system (root DESIGN.md), using its Instrument Walls layout and Instrument Drawing language. Wall: yellow ground, ink (the entrance wall's pair, here for the sun). No pigment.
Task: read the time by the sun where you are; see why it differs from the clock; move through the day and the year; try another latitude.
Content: a horizontal dial whose hour lines are worked out for the chosen latitude; a gnomon aimed at the celestial pole; its shadow for the chosen moment, from the sun's real position (declination and equation of time from the standard low-precision formulas); the path the shadow's tip takes that day; sun time against clock time with the difference split into its causes; sunrise, sunset and the sun's height at noon.
States: now and following the clock, another moment, sun up but too low for a shadow, sun below the horizon, a day without sunset at the dial's highest latitude, place taken from the device (only if the visitor asks), no WebGL.
Constraints: static files, three.js from a CDN; hour numerals and the north mark are page elements. The page never asks for a location unless the visitor presses the button for it; until then it assumes the middle of their time zone and says so. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: The wall is the dial: its hour lines run to the edges of the page and one long shadow tells the time, with a sentence underneath that explains why your clock disagrees. It refuses the garden-ornament render with a brass plate and grass.

OWN-WORLD: The hub's yellow wall ruled in ink: hour lines to the edge of the wall with their numbers at its margin, the gnomon as an outlined triangle, its shadow the one solid ink shape on the wall, the day's path of the shadow's tip dashed. No bevels, no sky, no textures.

STORY: The visitor sees the shadow lying between two hour lines, reads that the sun is nineteen minutes behind their clock and why, drags the day along to watch the shadow sweep, then slides the latitude and watches every hour line swing.

FIRST VIEWPORT: Hour lines radiating across the whole wall from the foot of the gnomon, numbered at the margin; the shadow for this moment. A short title placard top left, the readout top centre (sun time and clock time), and a rail with Date, Now, Latitude, Longitude and Use my place, whose status line says the difference and its causes.

FORM: the wall is the dial, candidate 7 of 7 on the surface list (dealt lead; the roll dealt 7, 5, 2); seed:328e1dc557fbb809. Candidates in order: 1 a dial centred with a time rail, 2 a dial beside an almanac column, 3 a dial over a strip of the day from sunrise to sunset, 4 a globe with the terminator, 5 two clocks compared as the headline, 6 a vertical dial on a wall, 7 the page itself as the dial plate. From candidate 5 it keeps sun time against clock time as the readout and the sentence; from 2 three almanac figures. Constraint kept from the system: the Instrument Walls layout recorded in DESIGN.md, in its short-chrome form. Signature interaction: drag sideways and the shadow sweeps the wall through the day. Motion grammar: the shadow moves only with time, the hour lines only with latitude; nothing is decorative, so reduced motion changes nothing.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
version: 1
slug: "orrery-index-html"
primary_target: "orrery/index.html"
related_targets: []
---

# Orrery (orrery/index.html)

Scope: where the planets are on any date, and what that means for the sky from Earth; one of the collection's projects. Mode: Operate.
World: inherits the hub's system (root DESIGN.md), using its Instrument Walls layout and Instrument Drawing language. Wall: ink ground, yellow ink (the night wall of the hub's closing section). No pigment.
Task: read today's arrangement; move through time; find which planets are in the evening sky, the morning sky, up all night or lost in the Sun's glare.
Content: the eight planets' orbits and positions computed from JPL's approximate orbital elements (valid 1800 to 2050); a strip that unrolls the sky from Earth (the Sun in the middle, before sunrise to its left, after sunset to its right); for each planet its angle from the Sun, its distance from Earth and the light time.
States: today, another date, time running, inner planets or all eight, a planet picked, date out of range, no WebGL.
Constraints: static files, three.js from a CDN for the orbit drawing, planets and strip as HTML so they can be read and focused. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: An orrery whose second half is the answer people actually want: a strip that unrolls tonight's sky, tied planet for planet to the plan above it. It refuses the glossy textured-planet screensaver.

OWN-WORLD: The hub's ink wall ruled in yellow: orbits as ink ellipses seen from above at a tilt, planets as flat ink discs with their names, Earth drawn as a thick ring (the second ring is kept for the planet you pick), Uranus and Neptune as outline discs because they need optical aid, a dashed sight line from Earth to the Sun and to the picked planet, the sky strip as a ruled band. No textures, no glow, no star field.

STORY: The visitor sees where everything is today, reads off that Jupiter is up after sunset, drags time forward and watches the strip rearrange.

FIRST VIEWPORT: The inner planets on their orbits around the Sun, today, with names. Title placard top left, the date in the readout top centre. Along the bottom: the strip "From Earth" with the Sun in the middle and each planet placed by its angle from the Sun, and under it a rail with Date, Today, Run time and All eight planets, whose status line says in a sentence what is up tonight.

FORM: the sky strip under the plan, candidate 6 of 7 on the surface list (dealt lead; the roll dealt 6, 3, 4); seed:99777772bec295b0. Candidates in order: 1 plan view with a date rail, 2 plan beside an almanac table, 3 a long date strip you scrub, 4 one planet at a time, 5 a side elevation of the orbits' tilts, 6 the sky from Earth unrolled as a strip under the plan, 7 the almanac table alone. From candidate 3 it keeps the scrub: dragging sideways on the plan moves time. Constraint kept from the system: the Instrument Walls layout recorded in DESIGN.md. Signature interaction: drag the plan sideways and the strip rearranges. Motion grammar: planets move only when time moves; the view eases between inner and all; with reduced motion the view cuts and Run time steps once a second.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

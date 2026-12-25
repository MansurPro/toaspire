---
version: 1
slug: "sextant-index-html"
primary_target: "sextant/index.html"
related_targets: []
---

# Sextant (sextant/index.html)

Scope: a small game: a star sight at dusk to find a ship's latitude; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cobalt ground, cream line, a yellow playing piece (the star).
Content: the round field of the telescope with the sea horizon and, once it shows, Polaris; the sextant as a sixth of a circle graduated to 120 with five figures, a tick where dead reckoning set the arm, and the arm with its reading pinned on it; the state of the light, the arm's reading in degrees and minutes, the best kept; the worked sum at the end (sight, the correction for where Polaris stands, the latitude, the ship's true latitude, miles out).
Action: set the arm (coarse) and the drum (fine) to bring the star down onto the horizon; take the sight; another evening.
States: ready (the dusk waits for a first touch), too light for the star, star and horizon both, horizon going, sight taken (worked and scored), horizon lost (no sight); star out of the field above or below; reduced motion (no swell).
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A star sight is a race with the light: the star cannot be seen until the sky is dark enough, and the horizon cannot be seen once it is. The page gives the visitor the few minutes with both and one job, to set a point of light on a line. It refuses the planetarium: one star, one horizon, one number.

OWN-WORLD: The hub's cobalt wall as the dusk; field, horizon, arc and arm in cream; one yellow star. Nothing else.

STORY: The visitor touches the arm and the dusk begins; nothing shows; then a faint point, off the horizon; they bring it down with the arm, nudge it with the drum as the horizon lifts and falls with the swell and begins to break up, and take the sight; the page works the latitude and says how many miles out they were.

FIRST VIEWPORT: The telescope's field with a sharp horizon and no star, the sextant beside it with the arm where dead reckoning set it. Short title placard top left, readout top centre (the light, the arm's reading, the best), a rail with Take the sight, the Arm and Drum ranges and a status line.

FORM: a star sight at dusk, candidate 5 of 7 on the surface list (dealt lead; the roll dealt 5, 3, 2); seed:95b19175f393cab1. Candidates in order: 1 the telescope's field with the sun to bring down, 2 the arc and arm to read, 3 a noon sight followed to its peak, 4 the worked sum on a chart-table slip, 5 a star sight at dusk, 6 the horizon alone with a rocking ship, 7 a chart with the latitude line drawn. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: the drum, a few minutes of arc at a time, with the horizon going. Motion grammar: the horizon lifts and falls with the swell and breaks up as the light goes; the star grows from a point; nothing else moves but the arm.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

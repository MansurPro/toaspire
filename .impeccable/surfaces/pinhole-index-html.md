---
version: 1
slug: "pinhole-index-html"
primary_target: "pinhole/index.html"
related_targets: []
---

# Pinhole (pinhole/index.html)

Scope: a toy: a pinhole camera whose hole and depth can be changed; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: tomato ground, ink; no third colour.
Content: a loupe on the camera's back, taking in the whole picture of a test card whatever the depth (a letter F and four groups of four bars, each finer than the last by the square root of two) upside down and turned about, every edge of it pushed out by half of one point's spot; a diagram of the box with the card far off (a break mark), the hole drawn twenty times too wide, a pencil of light from the top of the card and a dashed one from its foot, each spreading to a bracketed spot on the back; the hole's width, the spot's width, the exposure in full sun.
Action: change the width of the hole (0.1 to 3 mm, by ratio) and the depth of the box (50 to 300 mm).
States: hole wide (bright, smeared), hole near the best (as sharp as the box gets), hole too narrow (the light spreads, dim); shallow and deep boxes (small and large pictures).
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A pinhole picture cannot be made sharp by making the hole smaller for ever: past a certain size the light itself spreads. The page shows the picture close up, so the visitor finds the turning point with their own eyes, by narrowing the hole until the bars are at their best and then watching them go again. It refuses the photograph: the picture is flat ink, only where light falls.

OWN-WORLD: The hub's tomato wall; loupe, picture, box and pencils of light in ink. Nothing else.

STORY: The visitor starts with a fat smear in which only the F can be made out; narrows the hole and the coarse bars separate, then the middle ones; keeps going and they close up again while the exposure runs to minutes; comes back to the best and sees that even there the finest bars will not part.

FIRST VIEWPORT: The loupe at the left with a smeared picture in it, the box diagram at the right with wide pencils of light. Short title placard top left, readout top centre (hole, spot, exposure), a rail with the Hole and Depth ranges and a status line.

FORM: the picture on the back seen through a loupe, softening both ways, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 2, 1); seed:7021c918250f8285. Candidates in order: 1 the ray diagram of the box, 2 the hole against the exposure time, 3 the picture on the back seen through a loupe, softening both ways, 4 a darkened room with the street on its wall, 5 building the box from card, 6 an eclipse through leaves, 7 a pinhole photograph coming up in the tray. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: the Hole range, with the bars parting and closing. Motion grammar: nothing moves but what the ranges move.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

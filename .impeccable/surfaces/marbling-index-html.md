---
version: 1
slug: "marbling-index-html"
primary_target: "marbling/index.html"
related_targets: []
---

# Marbling (marbling/index.html)

Scope: a paper-marbling tray; one of the collection's projects. Mode: Operate.
World: inherits the hub's system (root DESIGN.md), using its Instrument Walls layout: full-viewport drawing, title placard, control rail sized to its contents, readout chip, status line. Wall: cream ground, cobalt ink. The other three enamels and cream appear only as pigment, in the tray and on the five ink swatches.
Task: drop inks, pull them with a stylus or a five-tine comb, undo, start a new sheet, save it as a picture.
States: fresh patterned sheet, empty bath, a drop spreading, the sheet "set" (older moves baked, undo no longer reaches them), no WebGL 2.
Constraints: static files, raw WebGL 2, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: A marbling tray where nothing is simulated: every pixel undoes the list of drops and strokes to find where its ink came from, so edges stay razor sharp. It refuses the smoky fluid demo.

OWN-WORLD: The hub's cream wall with cobalt ink for every control; flat pigment in the hall's own four enamels on the sheet; no gradients, no glow, no blur.

STORY: The visitor sees a combed sheet, drops their own ink, drags a comb through it, and saves the print.

FIRST VIEWPORT: The patterned sheet fills the wall edge to edge; title placard top left; readout top centre counting moves; a rail along the bottom with five inks, Comb, Undo, New pattern, Clear and Save print.

FORM: gesture-led tray, candidate 7 of 7 on the surface list (dealt lead): no tool modes, a press drops ink and a drag pulls it, with one Comb switch; seed:6439d5a308f75ca5. Constraint kept from the system: the Instrument Walls layout recorded in DESIGN.md (full-viewport drawing, title placard, rail sized to its contents, readout, status line). Signature interaction: press and hold to feed a drop that pushes every other ink aside; drag to feather them. Motion grammar: a drop spreads and settles; nothing else moves unless the hand moves it.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

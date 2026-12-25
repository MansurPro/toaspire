---
version: 1
slug: "semaphore-index-html"
primary_target: "semaphore/index.html"
related_targets: []
---

# Semaphore (semaphore/index.html)

Scope: a small game: read a four-word message sent in flag semaphore, a letter at a time; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: tomato ground, ink.
Content: two signallers facing the visitor across a gap, each a line figure with a flag in each hand (a square halved on the slant, one half filled): the far one sending, the visitor's own showing the last letter answered; the message read so far as a strip of small figures with their letters; the key, carried on the twenty-six answer buttons as a small figure over each letter, grouped in the alphabet's families (and able to be put away); letters read, time, wrong answers, best.
Action: answer each letter by key or with the block of letter buttons; start; put the key away or bring it back.
States: before the message, a letter being sent, a right answer (next letter), a wrong answer (the visitor's figure shows what they answered, and five seconds are lost), the flags dropped between words, the message read.
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Semaphore is an alphabet of two arms and eight places, and it is read the way it is sent: a letter at a time, answered back. The page stands the visitor's own signaller opposite the sender, so a wrong answer is seen as a wrong shape beside the right one. It refuses the flash-card quiz.

OWN-WORLD: The hub's tomato wall; figures, flags, ground lines and letters in ink. Nothing else.

STORY: The visitor looks from the sender to the key and finds H, then E; answers Q for a V and sees their own figure standing differently from the sender's; by the third word they stop looking at the key for the letters that are one arm down.

FIRST VIEWPORT: Two signallers with their flags down, and beneath them the answer buttons, each carrying its letter's figure. Short title placard top left, readout top centre (letters, time, wrong, best), a rail with Start, the Key toggle, a status line and the block of letter buttons.

FORM: two signallers across a gap, you answer, candidate 3 of 7 on the surface list (dealt lead; the roll dealt 3, 7, 5); seed:4fe4d3aa6e019495. Candidates in order: 1 a signaller sending a word to read, 2 a chart of all twenty-six positions, 3 two signallers across a gap, you answer, 4 the clock face of eight positions with letters round it, 5 your own message as a strip of figures, 6 a ship's mast with arms, 7 a speed drill with a tally. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: answering a letter and seeing your own signaller take it up. Motion grammar: arms swing to their places by the shorter way; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

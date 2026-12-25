---
version: 1
slug: "key-index-html"
primary_target: "key/index.html"
related_targets: []
---

# Key (key/index.html)

Scope: a small game: sending words in Morse on a telegraph key; one of the collection's projects. Mode: Experience.
World: inherits the hub's system (root DESIGN.md), Instrument Walls in its short-chrome form. Wall: cobalt ground, cream line; no third colour. Sound by WebAudio.
Content: a paper tape running from an inker, the pen down while the key is held, every mark of the visitor's hand carried away along it; a telegraph key drawn from the side, tipping when pressed; the word to send, its code in dots and dashes (which can be put away), and what the far end has read back; the letter wanted, misreadings, the best time a letter.
Action: hold the Key button or the space bar, short for a dot and long for a dash; choose the pace (8, 12 or 18 words a minute); show or hide the code; sound on or off; skip to another word.
States: ready (the clock waits for the first mark), sending, a letter read right (on to the next), a letter misread (told what it read as and what was wanted), word sent (time, time a letter, how many dots long the dashes ran, best kept for a clean sending); reduced motion (the tape moves only when the key does).
Constraints: static files, a plain 2D canvas, no libraries. No interview took place; the owner asked not to be interrupted.

## Direction contract

THESIS: Morse is a rhythm made by a hand, and the inker's tape is an honest picture of that hand. The page gives the visitor a key and shows them their own sending as marks on paper, long and short and ragged, then tells them what a clerk at the far end would have made of it. It refuses the chart of dots and dashes as the main thing.

OWN-WORLD: The hub's cobalt wall; tape, marks, key and words in cream. Nothing else.

STORY: The visitor holds the key too long and gets a T where they wanted an E; shortens their dots; sends SOS clean; reads that their dashes ran two and a half dots long where three is the rule, and tries again more evenly.

FIRST VIEWPORT: An empty tape across the wall with the pen lifted at its right-hand end, the word to send and its code beneath, the key below. Short title placard top left, readout top centre (the word with the wanted letter underlined, misreadings, the best), a rail with the Key, the Pace chips, Code, Sound, Skip this word and a status line.

FORM: the inker's paper tape running, with the visitor's own marks on it, candidate 5 of 7 on the surface list (dealt lead; the roll dealt 5, 6, 1); seed:4d5412fe82dd8aed. Candidates in order: 1 a telegraph key to press, with a sounder, 2 a word to send, letter by letter, 3 the code shown until it can be put away, 4 a line across country with a station at the far end, 5 the inker's paper tape running, your hand's marks on it, 6 your fist measured: how even your dots and dashes are, 7 receiving instead of sending. Constraint kept from the system: Instrument Walls as recorded in DESIGN.md. Signature interaction: holding the key and watching the mark grow. Motion grammar: the tape runs while there is a mark on it to carry away; the key tips; nothing else moves.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

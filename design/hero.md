# The hero

Chosen on 11 December 2026 from three concepts: the far-left one. The picture is `art/hero/reference.png`.

## Who she is to look at

A young woman, a courier and climber: lean, long-legged, quick and light. A cropped white padded jacket with a big
pointed hood, always up. A thick crimson scarf round her neck with a long tail behind. A fitted dark plum suit,
fingerless gloves, a belt pouch, chunky grey strapped boots. Small pink lights on the gloves, the pouch, the jacket
front and along the boot soles. She carries nothing.

She has no name yet.

What the eye follows in the game, at 40 pixels tall: the white hood, the crimson scarf, the pink soles.

## How she moves

The numbers that decide where she can get to are the kit's, unchanged, so every room the kit proved is still proven:

| | |
|---|---|
| run | 8.3 tiles a second, at full speed the instant the stick moves, a dead stop when it is let go |
| jump | 5.59 tiles high held, 0.94 tapped; letting go cuts the rise at once |
| dash | 5.2 tiles in a quarter of a second, level, once in the air; 0.6 s between dashes |
| wall | push into a wall while falling to catch it; slide at 8; jump to kick away; catching it gives back the dash and the second jump |
| second jump | hangs for 4 ticks, then drives up: 10.68 tiles in all with the first |

What is added on top only forgives. None of it lets her reach further:

- **Late jumps count.** Jump still works for 5 ticks (a tenth of a second) after she runs off an edge, and for 5 after
  she lets go of a wall.
- **Early presses count.** A jump pressed up to 6 ticks before she lands happens on landing; a dash pressed during
  another dash or its cooldown happens as soon as it can, for up to 10 ticks.
- **A press just above the ground is kept for the landing** rather than spent on the second jump, because the ground
  jump is the bigger one.
- **Corners are rounded off.** A head that clips a corner on the way up slides round it (up to 0.3 tile). A dash that
  clips the lip of a ledge (up to 0.35 tile) is lifted onto it.
- **The wall holds her.** Once on a wall she stays without holding toward it, and has to hold away for 3 ticks to let go.

And things that only show. The effects are the Hit Lab prototype's system (aronew/justatest), carried over into
`src/fx/glow.js`: everything luminous is drawn additively on its own layer, blurred at four sizes and added back
for bloom, in her pink and white.

| move | what it throws |
|---|---|
| dash | speed lines, a ring, a flash of light, sparks and dust at the start; a ribbon, embers and pink afterimages along it; a small kick of the view |
| second jump | two flat rings under her boots, a glint, sparks and embers falling away |
| wall kick | a ring on the wall, sparks, dust |
| wall slide | dust and the odd spark from her hand |
| landing | dust by how far she fell; after a long fall a wide ring, sparks, lines along the ground and a shake |
| run, stop, turn | a puff a stride; dust and sparks from a skid |

The view also drops ahead of a long fall, and the scarf tail is a string the game simulates, so it streams, snaps
and settles with what she really does.

`?abil=0` to `?abil=3` sets what she has: nothing, the dash, the wall, the second jump. The look test gives her all.

## Her animations

`tools/hero/motion.cjs` lists them, one card per sheet. `node tools/hero/build-book.cjs` turns that into
`docs/hero-motion-book.html`, the prompts for GPT Sol, and `art/hero/motion.json`, the timing.

| sheet | animations |
|---|---|
| H1 `hero_keys` | key poses, reference only |
| H2 `hero_idle` | idle |
| H3 `hero_run` | run |
| H4 `hero_run_ends` | runStart, runStop, turn |
| H5 `hero_air` | rise, apex, fall, land, hardLand |
| H6 `hero_dash` | dash, dashEnd, dashEndAir |
| H7 `hero_wall` | wallCatch, wallSlide, kick |
| H8 `hero_double` | double |

A finished sheet goes in `art/hero/sol/` under its card's file name; `python3 -I tools/hero/prep.py` cuts it, resizes
her to her standing height (measured on the idle sheet), sets each frame down in its cell, shrinks it 8 times, snaps
it to her colours (`art/hero/palette.json`) and writes `public/hero/`. The game shows each animation from its sheet as soon
as the sheet is there, and the stand-in figure until then. All seven sheets are in (12 December 2026).

Not drawn yet: attacks, getting hurt, resting at a bench, the later abilities.

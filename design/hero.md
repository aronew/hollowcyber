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

## How she fights

Fists and feet, no weapon yet. Attack is C or J; down is S or the down arrow. The numbers are in `src/moves.js`.

| press | move | lands on tick | whole move |
|---|---|---|---|
| attack | jab | 3 | 11 ticks |
| attack again | cross | 3 | 11 |
| attack a third time | spinning back kick, the heavy one | 5 | 17 |
| down + attack on the ground | rising kick; it takes her into the air | 4 | 18 |
| attack in the air | flying side kick | 3 | 13 |
| down + attack in the air | dive kick: hangs 4 ticks, then drives down and forward; a hit bounces her back up and gives back the dash and second jump | | |
| down + dash on the ground | slide: 18 ticks, starting faster than the dash's run-out and ending at run speed; it trips what it meets | | |

- A press is remembered for 6 ticks, so the string comes out by rhythm or by mashing.
- Once a move has hit, or its active part is over, a jump or a dash cuts it short. A miss does not root her.
- A hit holds the whole game still for 3 to 7 ticks, by how heavy it was, and throws arcs, sparks, rings and a kick of
  the view (the Hit Lab effects, in her colours).
- **The slide makes her 0.7 tiles tall.** She fits under a one-tile gap, which the kit's movement proof never
  considered, so a slide could reach somewhere a room's lock meant to keep shut. Rooms need a check for one-tile
  gaps before this ships; set `SLIDE.ht` to her full height to make the slide a move that only looks low.
- There is a training post near where she starts in each room, to hit.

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
| H9 `hero_punch` | jab1, jab2 |
| H10 `hero_spinkick` | kick3 |
| H11 `hero_riser` | riser, airKick |
| H12 `hero_dive_slide` | dive, diveLand, slide |
| H13 `hero_gun` | shoot, charge, blast |
| H14 `hero_gun_run` | gunRun |
| H15 `hero_gun_air` | airShoot, airBlast, wallShoot |
| H16 `hero_sword` | slash1, slash2 (not painted yet) |
| H17 `hero_sword_finish` | slash3 (not painted yet) |
| H18 `hero_sword_air` | airSlash, dashSlash (not painted yet) |
| H19 `hero_grapple` | grapThrow, grapReel, grapHang, fling (not painted yet) |

A finished sheet goes in `art/hero/sol/` under its card's file name; `python3 -I tools/hero/prep.py` cuts it, resizes
her to her standing height (measured on the idle sheet), sets each frame down in its cell, shrinks it 8 times, snaps
it to her colours (`art/hero/palette.json`) and writes `public/hero/`. The game shows each animation from its sheet as soon
as the sheet is there, and the stand-in figure until then. Sheets H2 to H15 are all in.

Not drawn yet: the three sword sheets, the grapple sheet, getting hurt, resting at a bench, the later abilities.

## The gun

An arc pistol that throws bolts of the same pink light as her soles. Shoot is V or F. The numbers are in `src/gun.js`.

| | |
|---|---|
| shot | a tap. One bolt, 34 tiles a second, 15 tiles of reach, on the tick of the press. She can fire again after 8 ticks. |
| blast | keep the button held after a shot; it is full after 28 ticks, and goes when the button is let go. 44 tiles a second, 24 tiles of reach, passes through what it hits. |
| cell | 6 shots. A shot costs 1, a blast 2 more. After 45 ticks without firing it refills one every 12 ticks. Every blow landed with fists or feet puts one back at once. |
| where | standing, running, in the air, sliding (low) and on a wall (away from it). Not during a dash, nor during a punch or kick until it has landed or finished. |
| recoil | the blast shoves her back at 6 tiles a second, fading over 7 ticks. |

The gun never adds reach: the recoil is slower than her run, points away from where she aims and never lifts her,
so the rooms the kit proved passable or locked stay that way. She aims level only; there is no up or down shot yet.

The bolt starts at the tip of the barrel as it is drawn in each pose (`muzzle()` in `src/hero.js`): shoulder height
standing, a little lower running and in the air. Standing shots pass over anything under about 1.3 tiles tall; the
slide shot is the low one.

## The sword

An arc blade: a hilt that throws a blade of her pink light. Sword is E or I. The numbers are `SWORD` in `src/moves.js`.

| | startup / active / recovery (ticks) | |
|---|---|---|
| cut | 3 / 3 / 7 | flat, chest height, 2.6 tiles of reach |
| backhand | 3 / 3 / 7 | rising, covers above her head |
| finisher | 5 / 4 / 12 | a leaping overhead cut that carries her 1.1 tiles; the hardest hit she has |
| air spin | 2 / 7 / 6 | sword in the air: one full turn, cutting 1.7 tiles to both sides |
| dash cut | 1 / 10 / 6 | sword during a dash: the dash cuts through what it passes |

Fists are fast and refill the gun; the sword is slower, reaches about twice as far and hits about twice as hard,
and does not refill the gun. A sword press cuts in on a jab or cross (not on a finisher), and a punch can cut in on
the first two sword cuts the same way. The dash cut leaves the dash exactly as it was (same speed, same 5.2 tiles),
so it adds no reach.

Until H16 to H18 are painted, her punches and kicks stand in under the blade's arcs.

## The grapple

A line of light from her near glove to an anchor drone. Grapple is Q or U. The numbers are in `src/grapple.js`.

| | |
|---|---|
| reach | the nearest anchor within 8.5 tiles that she can see, leaning toward the way she faces and upward. It is marked with brackets. |
| throw | 3 ticks; she hangs still in the air for them. |
| pull | straight at the anchor, from 16 up to 30 tiles a second. A wall in the way, or a dash, lets go. |
| tap | button let go before she arrives (or jump pressed on the way): she is thrown on past the anchor, up at 11 to 15 tiles a second and sideways like a wall kick. |
| hold | button still held as she arrives: she hangs 2.2 tiles under it. Jump springs off with a full jump; letting go drops her; dash leaves sideways. |
| after | her second jump and her air dash come back either way. |

It takes hold of anchors only, never of walls or ceilings. That is on purpose: the kit proves every room passable
and every lock closed with run, jump, dash, wall and second jump, and its search does not know the grapple. So
anchors are placed by hand (`anchors: [[x, y], ...]` in a room's look file), where they open a faster line or a
secret, and never as the only way past a lock, unless the grapple is itself made an ability that locks are built on.
A room with no anchors listed gets a few hung above the floor near the start, for the look test only
(`demoAnchors`).

Until H19 is painted, her jump poses stand in on the line.

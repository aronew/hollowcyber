# R2 paintings: what was asked for

R2 is the Stacks, the first room of Relay Town (`design/locations.md`): container homes stacked in the steel frame
at the foot of the relay mast, on the roof of an older building.

The room's placeholder was rebuilt after its first painting, to be read at a glance: solid ground is plain dark
mass with a lit edge on every floor, floors are flat edges, and the town is the picture behind the air, in Relay
Town's own warm, dry lantern light. `paint/room.webp` is the painting of the earlier placeholder and is due a
repaint from the new sheet.

What is in `paint/`:

- `room.webp`: the whole room in one painting, by hand-off with GPT-6.2 Sol over the whole-room placeholder picture.
  It is the room's scene in the game. It is 1536 x 1024 pixels, 24 to a tile: enough for the pixel look (22 to a
  tile), a little soft in the smooth one (32). `room.json` (from `tools/paint/fit.py`) records where it sits: it
  covers the sheet exactly.

Nothing else is painted, so the layers look (the L key) still shows this room's placeholder shapes.

To repaint: send `guides/upload/room.png` with the prompt below and R12's painting
(`art/rooms/R12/paint/room.webp`) as the second image, save the result as `paint/room.png` (or `.webp`), then run
`python3 tools/paint/fit.py R2` and `python3 tools/paint/apply.py R2`. After a change to the room's look,
regenerate the sheet first (`tools/paint/export-guides.cjs`, then `tools/paint/compose.py`).

## room

The prompt used for `paint/room.webp` is not recorded here; this one describes the same sheet. The whole room on
one sheet (x -1 to 62, y -1 to 41), exactly 3:2.

- Guide: `guides/upload/room.png`; style reference: `art/rooms/R12/paint/room.webp`
- Size asked for: 3:2, as large as the model gives

```text
Image 1 is a flat-colour blockout of a whole level of a 2D side-scrolling game, seen exactly side-on, in the manner of a hand-drawn metroidvania. The large dark areas are solid ground the player cannot enter; the thin pale line along the top of each one is a floor the player walks on. Everything else is open air, and behind the open air is the place itself: a shanty town of shipping containers turned into homes, stacked on each other, with lit windows, awnings, strings of coloured bulbs, water tanks, a zigzag steel staircase in the tall gap on the left and, in the big opening on the right, a lattice relay mast with dishes against a warm dusk sky. Signs read RELAY TOWN, CONCOURSE and MAST.

Repaint it as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the dark solid areas exact: every edge of them must stay precisely where it is, because the player walks on these edges. Do not add to the picture at any side and do not change its shape.

Paint the solid areas as quiet, very dark mass: rough dark steel and concrete in near-black, with only faint texture, no windows, no lights, no signs and no bright detail anywhere on them. Along the top of every solid area keep a thin, clean, bright edge, as if lit from above, so every floor reads at a glance. Do not paint the floors as surfaces going back in depth: each floor is a flat edge.

Paint everything behind the open air as the background: softer, a little hazy and lower in contrast than the solid areas' bright edges, so it sits clearly behind them. This is where all the colour and light of the picture lives.

Look: high-end painterly matte painting for a 2D game. Dry, warm night: no rain, no wet reflections. The signature of this place is lantern light: amber, orange and gold from windows and bulbs, faded container paint in warm rust, ochre, dusty teal and plum, a deep amber-brown dusk sky behind the mast. Keep the sign lettering as it is in the layout. No people, no characters, no UI, no watermark, no black outlines.
```

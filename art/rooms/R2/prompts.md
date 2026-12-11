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
Image 1 is a flat-colour blockout of a whole level of a 2D side-scrolling action game, seen exactly side-on. The large dark areas are solid ground the player cannot enter; the pale line along the top of each one is a floor the player walks on. Everything else is open air, and behind it is the background: a shanty town of stacked shipping containers, a few lit windows, a water tank, a zigzag staircase, strings of bulbs and, in the big opening on the right, a relay mast against a dusk sky. Signs read RELAY TOWN, CONCOURSE and MAST.

Redraw it as finished game art in a SIMPLE, stylised look: chunky hand-made pixel art with big flat shapes, clean silhouettes and cel shading. Use only two or three tones for each surface: a base colour, one shadow, one highlight. No photographic detail, no fine texture, no noise, no grime, no rust streaks, no rain, no reflections, no small clutter. If in doubt, leave it out.

Keep EVERY shape exactly where it is, the same size and the same outline, above all the edges of the dark solid areas, because the player walks on them. Do not add to the picture at any side and do not change its shape.

Solid areas: one flat, very dark colour with a slightly lighter band of simple blocky stonework or plating just under each floor, and a crisp bright line along the top of every floor. Nothing else on them.

Background: clearly behind the solid areas: lower contrast, fewer tones, simple container shapes as flat blocks of colour, only a handful of glowing windows and bulbs. The sky in the right opening is a smooth gradient.

Palette: limited, about sixteen colours. Warm lantern town at dusk: deep plum and brown shadows, rust, ochre and dusty teal containers, glowing amber and gold lights, an orange-to-plum sky. Keep the sign lettering as it is. No people, no characters, no UI, no watermark.
```

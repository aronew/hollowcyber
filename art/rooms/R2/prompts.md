# R2 paintings: what was asked for

R2 is the Stacks, the first room of Relay Town (`design/locations.md`): container homes stacked in the steel frame
at the foot of the relay mast, on the roof of an older building.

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
Image 1 is a flat-colour blockout of a whole level of a 2D side-scrolling cyberpunk game, seen exactly side-on. It is a shanty town of shipping containers turned into homes, stacked five and six high on the flat concrete roof of an older building, under a steel truss roof that runs across the top. Each container is a different faded colour, with a door, lit windows, small awnings, air-conditioning units or its old shipping marks; strings of coloured bulbs hang between them and a painted banner reads RELAY TOWN. Along the bottom runs the lane the town stands on: the edge of the concrete roof, with a railing, water tanks, drums and crates, and a sunken cistern in the middle with a big steel water tank. On the left a gap between two stacks holds a zigzag steel staircase with washing hung across it, climbing to a walkway and a sign reading CONCOURSE. On the right a taller gap is open at the back: through it stand a lattice relay mast with dishes and, far off, the city. Signs read NOODLE, REPAIR and MAST. Through the gaps more container homes show across the lane, further back.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the floors and walls exact: every wall edge, floor edge, ledge, step and opening must stay precisely where it is, because the player walks on these edges. Keep every window, door, sign, pipe and column where it is. Do not add to the picture at any side and do not change its shape. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, very dark overall with deep blue-black shadows and teal undertones. The town is dry under its roof and lit warm from inside: amber and orange windows, small coloured bulbs on the strings, a red neon NOODLE sign and an amber REPAIR sign, with soft light spilling on the corrugated steel. The containers are dented, rust-streaked and patched, their paint faded; tarps and awnings are worn cloth. The concrete roof slab underfoot is stained and cracked. Rain falls only beyond the roof: the mast and the city in the open gap are wet, blue-grey and soft in the rain haze, with red warning lights on the mast. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

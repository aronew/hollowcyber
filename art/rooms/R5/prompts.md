# R5 paintings: what was asked for

R5 is the inside of the Trunk 4 station, the room east of R12 (`design/locations.md`). The whole room is one
building, cut open: there is no sky in it.

What is in `paint/`:

- `room.webp`: the whole room in one painting, by hand-off with GPT-6.2 Sol over the whole-room placeholder picture.
  It is the room's scene in the game. It is 1916 x 821 pixels, 25 to a tile: enough for the pixel look (22 to a
  tile), a little soft in the smooth one (32). `room.json` (from `tools/paint/fit.py`) records where it sits: it
  covers the sheet to within a twentieth of a tile.

Nothing else is painted, so the layers look (the L key) still shows this room's placeholder shapes.

To repaint: send `guides/upload/room.png` with the prompt below and R12's painting
(`art/rooms/R12/paint/room.webp`) as the second image, save the result as `paint/room.png` (or `.webp`), then run
`python3 tools/paint/fit.py R5` and `python3 tools/paint/apply.py R5`. After a change to the room's look,
regenerate the sheet first (`tools/paint/export-guides.cjs`, then `tools/paint/compose.py`).

## room

The prompt used for `paint/room.webp` is not recorded here; this one describes the same sheet. The whole room on
one sheet (x -1 to 76, y -1 to 32), exactly 7:3.

- Guide: `guides/upload/room.png`; style reference: `art/rooms/R12/paint/room.webp`
- Size asked for: 7:3, as large as the model gives

```text
Image 1 is a flat-colour blockout of a whole level of a 2D side-scrolling cyberpunk game, seen exactly side-on. It is the inside of a closed transit station, cut open like a doll's house: every dark-walled space is a hall inside the building and the green steel cladding around them is the building's own outer skin, with ribbon windows, louvres and plates reading TRUNK 4, PLATFORM 4 and UPPER RELAY. On the left a tiled hall holds two long stopped escalators rising to the right, advertising panels and a blue sign reading PLATFORM 4. Along the upper level stands a grey transit train with a blue stripe, stopped at its platform for good, under a red LED ticker. On the right is the ticket hall: two ticket machines, a wall clock, a shuttered gate marked 4, a row of turnstiles and a sign reading CONCOURSE. A lift well with a ladder drops from it to the cable vault along the bottom: a low brown hall on three concrete columns, with rows of grey equipment cabinets, a cable drum on a cart and TRUNK 4 FEED stencilled on the wall. Two shafts climb out through the roof. Along the very bottom is the street deck the station stands on, with a railing.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the floors and walls exact: every wall edge, floor edge, ledge, step and opening must stay precisely where it is, because the player walks on these edges. Keep every window, door, sign, pipe and column where it is. Do not add to the picture at any side and do not change its shape. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, very dark overall with deep blue-black shadows and teal undertones. Everything here is indoors and dry: glazed green tile, worn terrazzo floors, brushed steel, dusty glass. The station is shut and half lit: a few cold white strip lights still on, warm sodium-amber fittings in the vault, coloured light from the advertising panels and ticket machines, red from the ticker, electric-blue from the signs, the rest left in shadow. The train is dark inside but for one lit window. The outer cladding is ribbed dull-green steel, rain-streaked, with most windows dark and a few glowing warm. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

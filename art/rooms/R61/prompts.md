# R61 paintings: what was asked for

R61 is the way into the Driftyard (`design/locations.md`): a scrap tip under a gantry crane, where everything
solid is stacked scrap.

What is in `paint/`:

- `room.webp`: the whole room in one painting, by hand-off with GPT-6.2 Sol over the whole-room placeholder picture.
  It is the room's scene in the game. It is 1448 x 1086 pixels, 26 to a tile: enough for the pixel look (22 to a
  tile), a little soft in the smooth one (32). `room.json` (from `tools/paint/fit.py`) records where it sits: it
  covers the sheet to within a twentieth of a tile.

The painting came back as a wet, rainy night, not the dry haze of the plan and of the prompt below. The game rains
in this room to match the painting.

Nothing else is painted, so the layers look (the L key) still shows this room's placeholder shapes.

To repaint: send `guides/upload/room.png` with the prompt below and R12's painting
(`art/rooms/R12/paint/room.webp`) as the second image, save the result as `paint/room.png` (or `.webp`), then run
`python3 tools/paint/fit.py R61` and `python3 tools/paint/apply.py R61`. After a change to the room's look,
regenerate the sheet first (`tools/paint/export-guides.cjs`, then `tools/paint/compose.py`).

## room

The prompt used for `paint/room.webp` is not recorded here; this one describes the same sheet. The whole room on
one sheet (x -3 to 53, y -1 to 41), exactly 4:3.

- Guide: `guides/upload/room.png`; style reference: `art/rooms/R12/paint/room.webp`
- Size asked for: 4:3, as large as the model gives

```text
Image 1 is a flat-colour blockout of a whole level of a 2D side-scrolling cyberpunk game, seen exactly side-on. It is a scrapyard, and everything solid in it is stacked scrap. Across the top runs the yellow lattice girder of a gantry crane, with a hazard-striped rail under it, a small lit cab and a plate reading DRIFT 02. On the left and the right are walls of crushed-metal bales: strapped cubes of mangled sheet metal in rust red, ochre, grey and faded green, some with a tyre or a car door still showing. In the middle is a stack of dead transit cars laid on each other like logs, grey ones on top, olive and rust-brown ones below, with dark empty windows. Between the stacks two gaps drop from top to bottom, each with a steel ladder; in the left gap a crushed car hangs from the crane's hook on a cable, and in the right gap a round magnet hangs with scrap stuck to it. At the lower right a shed of ribbed sheet iron holds a baling press with a yellow hazard frame, a control cabinet and PRESS 2 stencilled on the wall. Small steel walkways and steps run across the stacks; on them stand a wrecked car, piles of tyres, drums and two work lamps. Along the bottom is packed dirt with bits of scrap trodden into it. Behind the gaps more stacked cars and heaps fade back into the haze.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the floors and walls exact: every wall edge, floor edge, ledge, step and opening must stay precisely where it is, because the player walks on these edges. Keep every window, door, sign, pipe and column where it is. Do not add to the picture at any side and do not change its shape. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, dusk under a flat brown haze: no rain here, the air is dry, dusty and thick, and things fade into ochre-brown haze with distance. Dark overall, with deep brown-black shadows. Rusted, crushed and torn steel, flaking paint, oil stains, dust on every ledge. The light is sodium-amber from the two work lamps and the crane cab, with a dull red warning lamp, and a faint cold glow from the sky in the gaps. The crane girder is chipped yellow paint over rust. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

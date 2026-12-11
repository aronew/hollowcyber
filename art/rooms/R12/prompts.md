# R12 paintings: what was asked for

R12 is a street in the Trunkways under the Trunk 4 viaduct, between an apartment building with a shop arcade and a
transit station (`design/locations.md`). Its structure was first painted as bare concrete slabs; it is now named
buildings, painted in one go.

What is in `paint/`:

- `room.webp`: the whole room in one painting, by hand-off with GPT-6.2 Sol over the whole-room placeholder picture.
  It is the scene of the whole-paintings look, and the structure of the layers look is cut from it. It is 2000
  pixels wide, 23 to a tile: enough for the pixel look (21 to a tile), a little soft in the smooth one (32).
  `room.json` (from `tools/paint/fit.py`) records where it sits: the model added a tile of picture above and below.
- `far`, `mid`, `near`, `props` and `fg`: made with Higgsfield, model `gpt_image_2_6` (GPT Image 2.6), quality high,
  by handing the model the matching flat-colour guide as the first reference image and a finished painting as the
  second (style) reference. 3.25 credits each at the 4k size tier and 2 credits for the 2k prop sheet. Still to be
  repainted in the look of the room painting. Only the foreground pieces of `fg` show in the whole-paintings look.
- `earlier/`: the key frame and the four terrain scenes of the slab version, also by hand-off with GPT-6.2 Sol.
  The tools do not read this folder.

To paint a piece: send its sheet from `guides/upload/` with the prompt below, save the result as `paint/<piece>.png`
(or `.webp`) and run `tools/paint/apply.py`. After a change to the room's look, regenerate the sheets first
(`tools/paint/export-guides.cjs`, then `tools/paint/compose.py`).

The terrain sheets are whole scenes: the city, street wall, signs, props and structure seen through one window of
`guides/terrain_windows.json`, because a structure alone on flat colour gives an image model nothing to build depth
from. They are still pictures from fixed eyes, so that they join: everything out of doors is seen from one point in
the middle of the street, and the inside of each building from in front of that building, in all four sheets. Each
sheet is a piece of the same picture of the room.
`apply.py` uses a terrain painting twice. For the whole-paintings look, when there is no whole-room painting, it
lays the four together into one picture of the room; `terrain_windows.json` says which lies on top, where a building's
painting stops (`clip`, at the building's own corner) and how wide an edge fades into the painting beneath. For the
layers look it cuts the structure out of the painting along the collision grid, together with the air that has a
building's back wall behind it.

## Painting by hand-off

The paintings can also be made outside this repository, from the same sheets. The earlier key frame and terrain
scenes were painted that way with GPT-6.2 Sol, and the key frame is the look every other piece should match.

1. The key frame comes first: one screen of the room with every layer in place. `paint/earlier/keyart.webp` is the
   one in use; `guides/upload/keyart.png` is the sheet for a new one.
2. Paint `room` (or `terrain_0` to `terrain_3`), then `far`, `mid`, `near`, `props` and `fg`, from their sheets with
   the prompts below, each with the key frame attached as the second image. Keep the sheet's shape (width to height); any
   resolution will do, because `apply.py` scales a painting to its sheet. Shapes must stay exactly where they are on
   the sheet, above all the edges of the structure in the terrain sheets: the game cuts along them.
3. Save each result in `paint/` under its sheet's name (`keyart.png`, `far.png`, `terrain_0.png`, ...). A `.png` wins
   over an older `.webp` of the same name.
4. Run `python3 tools/paint/fit.py` if `room` was painted, then `python3 tools/paint/apply.py` to cut everything
   into game layers.

If the joins between terrain pieces show, paint `terrain_0` first, run `python3 tools/paint/compose.py --continue`,
and paint the others from the rebuilt sheets: each then carries the painted structure of its finished neighbours in
the overlap. Set older paintings of the pieces still to do aside first, or theirs go in too.

## keyart

Key art: one composed screen, to agree the look. Used afterwards as the style reference for every other piece.

- Guide: `guides/upload/keyart.png`
- Size asked for: 16:9 at 2k

```text
Repaint this flat-colour blockout as a finished background painting for a 2D side-scrolling cyberpunk game. Keep EVERY shape exactly where it is, the same size, the same outline and the same camera: the road slab along the bottom with the gap in it, the six-wheeled armoured vehicle, the box truck, the guard booth, the two striped barriers with red beacons, the crates, the lamp posts, the cables slung across the street, the long LED sign hanging on two thin rods from above the frame, the sign boards and every building behind. Only replace the flat colours with rich painted materials, texture, grime and lighting.

Look: high-end painterly matte painting, concept art for a game (not a photo, not flat vector art). Night, heavy rain, everything soaked. Very dark overall: deep blue-black shadows with teal undertones. Sodium-amber street lamps are the main light, with warm pools on the road and long vertical reflections in the wet asphalt. Red LED warning light from the hanging sign. One neon accent colour, electric blue, on the signs and trim. Distant towers fade into rain haze with small warm lit windows. Wet poured concrete and riveted steel on the road slab, with streaks, drips, cable trays and maintenance hatches. Soft volumetric light cones in the rain under each lamp.

Keep the sign lettering as it is in the reference, in glowing red LED dots and blue neon. No people, no characters, no extra vehicles or objects beyond the reference, no UI, no watermark, no black outlines.
```

## far

Far skyline (z = 60), carries the sky.

- Guide: `guides/upload/far.png`; style reference: the key art
- Size asked for: 2832x1264

```text
Image 1 is a flat-colour layout of a distant city skyline at night, used as the far parallax layer of a 2D game. Repaint it as a finished painting. Keep every tower exactly where it is, the same width, the same height and the same outline, and keep sky where the layout has sky. Only replace the flat colours with painted detail.

Look: match the style, palette and mood of image 2 (image 2 is the finished look of the game; do not copy its content). High-end painterly matte painting, night. These are FAR towers seen through heavy rain and mist: low contrast, soft, blue-grey, fading into a dark overcast sky, with many tiny warm amber lit windows and a few cold cyan ones, small red aircraft warning lights on the roof masts, and the occasional thin electric-blue neon strip. Dark stormy sky with a faint city glow low down. No falling rain streaks, no people, no vehicles, no foreground objects, no text, no UI, no watermark, no black outlines.
```

## mid

Middle-distance city (z = 28).

- Guide: `guides/upload/mid.png`; style reference: the key art
- Size asked for: 3440x1360

```text
Image 1 is a flat-colour layout of city buildings at middle distance at night, used as a parallax layer in a 2D game. The grey-blue blocks are buildings. The flat dark navy is empty sky that will be cut away later.

Repaint the buildings as a finished painting. Keep every building exactly where it is, the same width, the same height and the same outline, including the small roof boxes and masts. Leave the navy sky areas as plain flat dark navy with nothing in them.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night. Mid-distance towers and blocks seen through rain haze: muted teal-blue concrete and glass, soft and a little lighter than a foreground would be, wet roof edges catching light, many small warm amber lit windows and some cold cyan ones. Where the layout has framed sign boxes on a building face, paint them as glowing signs in the same colour as the layout (amber, red or electric blue) with abstract bars, no readable words. No falling rain streaks, no people, no vehicles, no foreground objects, no UI, no watermark, no black outlines.
```

## near

The street wall (z = 8): building fronts standing on the far pavement, at the same ground level as the road. This
replaced an earlier painting of rooftops, which made the hall read as the top of a building. The guide is padded with
sky on top so its shape is one the model accepts.

- Guide: `guides/upload/near.png`; style reference: the key art
- Size asked for: 3648x1408

```text
Image 1 is a flat-colour layout of a row of building fronts along the far side of a city street at night, seen exactly straight on (flat elevation, no perspective), used as the nearest background parallax layer in a 2D side-scrolling game. The dark grey-blue blocks are buildings standing on the pavement: each has a ground floor with roller shutters, doors with a small lamp above, and lit shop windows under awnings; sign boards and tall blade signs on the fronts; upper floors with rows of small windows; and roof tanks, vents and masts on top. Between some buildings is a narrow alley closed by a low wall with a barred gate. The flat dark navy above and between the buildings is empty sky that will be cut away later. The flat dark strip along the very bottom is below ground.

Repaint the buildings as a finished painting. Keep every building, door, shutter, window, awning, sign, wall, gate, tank, vent and mast exactly where it is, the same size and the same outline. Leave the navy sky areas as plain flat dark navy with nothing in them, and leave the strip along the bottom plain and dark.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, rain-soaked. Old city-block fronts in dark wet concrete, brick and corrugated metal, deep blue-grey with teal undertones, stained and streaked, with drainpipes, cable runs, conduit and air-conditioner boxes. Ground floors are the richest part: ribbed steel roller shutters with grime and faded paint, heavy metal doors, shop windows glowing warm amber (a few cold cyan) with dark mullions and shapes of shelves inside, fabric awnings dark red or dark blue, wet and sagging. Upper windows mostly dark, a few lit warm amber or cold cyan. Parapets and ledges catch a thin wet highlight. Small red warning lights on top of the masts. Each sign is a dark panel with a glowing neon frame and the same word as in the layout, in neon capital letters of the same colour as in the layout (electric blue, red or amber); the tall blade signs read top to bottom. No pavement, no road, no falling rain streaks, no people, no vehicles, no foreground objects, no UI, no watermark, no black outlines.
```

## room

The whole room on one sheet (x -1 to 86, y -2 to 27), exactly 3:1. Painted, it is the room's scene. The prompt used
for `paint/room.webp` is not recorded here; this one describes the same sheet.

- Guide: `guides/upload/room.png`; style reference: `paint/earlier/keyart.webp`
- Size asked for: 3:1, as large as the model gives. After painting run `tools/paint/fit.py`, then `apply.py`.

```text
Image 1 is a flat-colour blockout of a whole level of a 2D side-scrolling cyberpunk game, seen exactly side-on. It is one street at night with the buildings at each end of it. In the middle a raised concrete street deck runs along the bottom, with a railing on its edge and a gap where a shaft drops away; on it stand lamp posts, a guard booth, striped barriers with red beacons, a six-wheeled armoured vehicle, crates and a box truck, with a row of lit shop fronts, neon signs and the towers of the city behind. Over the street a sealed steel railway viaduct, with a plate reading TRUNK 4, stands on four riveted columns; a long red LED sign hangs under it. On the left is a tan concrete apartment building, cut open like a doll's house: a shop front at street level, a shop arcade one floor up and a narrow lightwell with a ladder climbing to the top. On the right is a transit station in green steel cladding with a plate reading CONCOURSE, a grey brick building with stepped roofs below it, and between them the station's stair hall with a long escalator, advertising panels and a sign reading UPPER RELAY.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the buildings and the floors exact: every wall edge, floor edge, ledge and opening must stay precisely where it is, because the player walks on these edges. Keep every window, door, shutter, sign, pipe and column where it is. Do not add to the picture at any side and do not change its shape. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything out of doors soaked, very dark overall with deep blue-black shadows and teal undertones. Sodium-amber lamps are the main light, with warm pools and long reflections on the wet deck; red light from the LED sign; electric-blue neon on the signs. Weathered concrete, wet brick, rain-streaked riveted steel. The insides of the buildings are dry and lit warm. The city behind sits further back and softer, fading into rain haze. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

The four sheets below are the same picture in pieces, at more pixels to a tile. Paint them instead of (or as well as)
the whole room when a part needs more detail: a terrain painting of its own wins over the whole-room one for the
layers look, and with no whole-room painting the four are laid together into the scene.

## terrain_0

The street (x 21 to 64, y -1 to 17): from the deck up to just under the viaduct.

- Guide: `guides/upload/terrain_0.png`; style reference: `paint/earlier/keyart.webp`
- Size asked for: 2752x1152

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. It is a street at night under an elevated railway. The street is a raised concrete deck along the bottom, with a railing and a cable trunk on its edge and a gap in it where a shaft drops away. Four riveted steel columns stand on the street and run up out of the top of the frame: they hold up the railway viaduct overhead. On the left edge is the corner of an apartment building in tan concrete with a shop arcade one floor up. On the right edge is a loading dock with a yellow-and-black hazard edge and, above it, the open stair hall of a transit station clad in green steel, with an escalator. Behind the street stand lamp posts, a guard booth, two striped barriers with red beacons, a six-wheeled armoured vehicle, crates and a box truck; behind those a row of building fronts with lit shop windows, shutters and neon signs; behind those the towers of the city. A long red LED sign hangs across the upper right on two thin rods that run up out of the frame.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the buildings and the floors exact: every wall edge, floor edge, ledge and opening must stay precisely where it is, with nothing added that crosses or hides an edge, because the player walks on these edges and the game cuts along them. Keep every window, door, shutter, sign, pipe and column where it is. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything out of doors soaked, very dark overall with deep blue-black shadows and teal undertones. The street deck is wet poured concrete with a steel kerb catching the light; the columns are riveted painted steel, rain-streaked, with hazard stripes at the foot. Sodium-amber street lamps are the main light, pooling warm on the road and the kerb; red light from the LED sign; electric-blue neon on the signs. The city behind sits further back and softer than the street, so the picture has clear depth: columns and deck in front, the street and building fronts behind, towers fading into rain haze behind those. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## terrain_1

The viaduct (x 21 to 64, y 8 to 26). The game uses the part above y = 17.

- Guide: `guides/upload/terrain_1.png`; style reference: `paint/earlier/keyart.webp`
- Size asked for: 2752x1152

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. It looks up from a street at a sealed railway viaduct that spans it: a long riveted steel box girder across the top of the picture, lower on the left with a row of louvres and four small amber lights under it, and stepped up higher on the right. A band of small windows runs along it, a few of them lit, and a plate on it reads TRUNK 4. Four steel columns with flared heads hold it up. On the left edge is the corner of a tan concrete apartment building; on the right edge a transit station in green steel cladding. A long red LED sign hangs from the high part on two thin rods. In the open space under the viaduct are the upper floors of the building fronts across the street, with neon signs, and the towers of the city behind them.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the buildings and the floors exact: every wall edge, floor edge, ledge and opening must stay precisely where it is, with nothing added that crosses or hides an edge, because the player walks on these edges and the game cuts along them. Keep every window, door, shutter, sign, pipe and column where it is. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything out of doors soaked, very dark overall with deep blue-black shadows and teal undertones. The viaduct is heavy riveted steel plate, painted long ago and now rust-streaked, with water running off its lower edge; its underside is dark, with girders, lit from below by the warm amber street light and by its own small amber fittings. Its face is lit only by cold blue ambient light, darker toward the top. The city behind sits further back and softer, fading into rain haze. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## terrain_2

The left building (x -1 to 24, y -1 to 26). The game uses the part left of x = 22.

- Guide: `guides/upload/terrain_2.png`; style reference: `paint/earlier/keyart.webp`
- Size asked for: 1600x1728

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. It is the front of an apartment building, cut open like a doll's house where the player can go inside. The tan areas are its solid outer wall: rows of windows with sills and air-conditioning units, storey lines, a drainpipe and, at street level, a shop front with a red awning, a door, two roller shutters and a blue neon sign reading RELAY. One floor up a shop arcade runs through the building: an indoor passage with a darker purple-grey back wall, stepped floors, roller shutters, a lit shop window, two vending machines and strip lights under its ceiling. Above the arcade a narrow lightwell climbs to the top of the picture: a shaft open to the sky with a dark brown back wall, small windows, pipes, sagging cables and a caged ladder, and small ledges sticking out from its sides. A lamp post stands on the arcade floor under the lightwell. Along the bottom is the street deck with its railing. On the right edge the street begins: the end of a steel viaduct at the top, a ladder down to the street, and the city behind.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the buildings and the floors exact: every wall edge, floor edge, ledge and opening must stay precisely where it is, with nothing added that crosses or hides an edge, because the player walks on these edges and the game cuts along them. Keep every window, door, shutter, sign, pipe and column where it is. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything out of doors soaked, very dark overall with deep blue-black shadows and teal undertones. The building is weathered concrete and render, stained under every sill, with rust runs below the air-conditioning units. Most windows are dark; the few lit ones glow warm amber. The arcade is dry and indoors: worn tile, steel shutters, warm light from the shop window and the vending machines, strip lights overhead. Rain falls down the lightwell, whose walls are wet and grimy, with cold blue light from above and a warm amber pool under the lamp post. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## terrain_3

The right building (x 61 to 86, y -1 to 26). The game uses the part right of x = 63.

- Guide: `guides/upload/terrain_3.png`; style reference: `paint/earlier/keyart.webp`
- Size asked for: 1600x1728

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. It is a transit station and the building beside it, cut open where the player can go inside. Upper left, the green steel-clad mass is the station block: bands of small windows, a louvre and a plate reading CONCOURSE; its underside steps up to the right. Lower right is a grey-blue brick building with rows of windows and, at street level, a roller shutter, a door and a lit shop window; its roof steps up to the right in terraces. Between the two is the station's stair hall: an indoor space with a dark green tiled back wall, a long escalator running up to the right, three lit advertising panels, strip lights under the ceiling and a blue sign reading UPPER RELAY. At the bottom left is a loading dock with a yellow-and-black edge, and beside it a narrow shaft dropping away, with a ladder and a red sign reading EXCHANGE. A lamp post stands on the lowest terrace. The left edge of the picture is where the street ends: a steel column, the end of the viaduct at the top, and the city behind.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the buildings and the floors exact: every wall edge, floor edge, ledge and opening must stay precisely where it is, with nothing added that crosses or hides an edge, because the player walks on these edges and the game cuts along them. Keep every window, door, shutter, sign, pipe and column where it is. The stepped stripes beside a wall or a floor are its top, its underside or its side seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything out of doors soaked, very dark overall with deep blue-black shadows and teal undertones. The station block is ribbed steel cladding, dull green, rain-streaked; the building below it is dark wet brick with stone sills. Most windows are dark; the few lit ones glow warm amber or cold white. The stair hall is dry and indoors: glazed tile, a steel escalator, coloured light from the advertising panels, strip lights overhead, a warm amber pool under the lamp post. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## props

Prop sheet (vehicles, booth, lamp posts, crates, barrier), transparent background.

- Guide: `guides/upload/props.png`; style reference: the key art
- Size asked for: 16:9 at 2k, transparent background, PNG

```text
Image 1 is a sheet of flat-colour blockout shapes for game props, each seen exactly side-on: three street lamp posts of different heights, a guard booth with a lit window and a blue neon roof trim, a box truck, a six-wheeled armoured personnel carrier with a small turret, a stack of crates, and a concrete road barrier with amber hazard stripes.

Repaint each one as a finished painted game sprite. Keep every object exactly where it is on the sheet, the same size and the same silhouette. The background must be fully transparent.

Look: match the style, palette and lighting of image 2 (the finished look of the game; do not copy its content). Painterly, night, rain-soaked surfaces: dark blue-grey metal with worn paint, grime and rust, wet highlights along the top edges, warm sodium-amber rim light from above. Small glowing lights where the blockout shows them: amber lamp heads, amber and red vehicle lights, pale cyan lit windows, electric-blue stripe and trim. No ground, no cast shadows, no falling rain streaks, no light cones, no text, no people, no extra objects, no watermark, no black outlines.
```

## fg

Foreground sheet (pole, girder, cable loom, mast, fan unit, railing, cabinet, barrier, pipe run, pipe bundle), transparent background.

- Guide: `guides/upload/fg.png`; style reference: the key art
- Size asked for: 2880x2160, transparent background, PNG

```text
Image 1 is a sheet of flat-colour blockout shapes for foreground props in a 2D side-scrolling game, each seen exactly side-on: a tall utility pole with two crossarms, insulators, a transformer can and a junction box; a long riveted steel plate girder with web openings; a hanging loom of cables with a small junction box; a lattice signal mast with two dead signal heads; a boxy fan unit on feet; a short railing panel with mesh; an electrical cabinet on a plinth; a jersey road barrier with amber hazard stripes; a low pipe run on supports with a valve handle; and a tall bundle of three vertical pipes with brackets and a valve wheel.

Repaint each one as a finished painted game sprite. Keep every object exactly where it is on the sheet, the same size and the same silhouette, with nothing added between them. The background must be fully transparent.

Look: match the style and palette of image 2 (the finished look of the game; do not copy its content). Painterly, night, rain-soaked industrial hardware: dark blue-grey painted steel and galvanised metal with chipped paint, grime, rust streaks, rivets, bolts, weld seams, cable ties, warning labels too small to read, and water beading and dripping off the lower edges. These objects stand close to the camera with the light behind them, so their faces are dim and evenly lit in cool blue-grey, with a thin wet highlight along the top edges and a faint warm sodium-amber rim on one side. Keep enough mid-tone detail that the materials read clearly. No glowing lights except one tiny pale cyan indicator on the cabinet. No ground, no cast shadows, no falling rain streaks, no light cones, no readable text, no people, no extra objects, no watermark, no black outlines.
```

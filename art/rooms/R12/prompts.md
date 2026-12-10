# R12 paintings: what was asked for

The paintings in `paint/` come from two rounds.

- `keyart` and `terrain_0` to `terrain_3` were painted by hand-off with GPT-6.2 Sol, from the full-scene sheets in
  `guides/upload/` (see "Painting by hand-off"). They set the look every other piece should match.
- `far`, `mid`, `near`, `props` and `fg` are older: made with Higgsfield, model `gpt_image_2_6` (GPT Image 2.6),
  quality high, by handing the model the matching flat-colour guide as the first reference image and a finished
  painting as the second (style) reference. That round was ten paintings, 3.25 credits each at the 4k size tier and 2
  credits each for the two 16:9 2k pieces (key art and prop sheet); the near layer was painted twice (rooftops first,
  then the street wall kept here), so eleven generations in all. Its key art and terrain have since been replaced.
  These five are still to be repainted in the new look. The whole-paintings look uses only the foreground pieces of
`fg` from this round; the layers look uses all five.

To repaint a piece: regenerate its guide (`tools/paint/export-guides.cjs`, then `tools/paint/compose.py`), send the
guide and the prompt below, save the result as `paint/<piece>.png` (or `.webp`) and run `tools/paint/apply.py`.

The terrain sheets are whole scenes. Each `terrain_<n>.png` used to be the bare structure on flat navy, which gave an
image model nothing to build depth from. It is now the full scene seen through that window: city, street wall, signs,
props and structure together, like the key frame. `apply.py` uses a terrain painting twice. For the whole-paintings
look (the game's default) it lays the four paintings together, whole, into one picture of the room; where two
overlap, `guides/terrain_windows.json` says which lies on top and how wide its edge fades into the other. For the
layers look it cuts only the structure out of the painting, along the collision grid, and the rest is not used. The
terrain prompts below were written for these sheets. The prompts actually used for the terrain paintings in `paint/`
are not recorded here.

## Painting by hand-off

The paintings can also be made outside this repository, from the same sheets. The key frame and the four terrain
scenes were painted that way with GPT-6.2 Sol, and the key frame is the look every other piece should match.

1. Paint `guides/upload/keyart.png` first: one screen of the room with every layer in place.
2. Paint `far`, `mid`, `near`, `terrain_0` to `terrain_3`, `props` and `fg` from their sheets with the prompts below,
   each with the finished key frame attached as the second image. Keep the sheet's shape (width to height); any
   resolution will do, because `apply.py` scales a painting to its sheet. Shapes must stay exactly where they are on
   the sheet, above all the edges of the structure in the terrain sheets: the game cuts along them.
3. Save each result in `paint/` under its sheet's name (`keyart.png`, `far.png`, `terrain_0.png`, ...). A `.png` wins
   over an older `.webp` of the same name.
4. Run `python3 tools/paint/apply.py` to cut everything into game layers.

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

## terrain_0

The street (x 20 to 62, y -1 to 17): the hall from the road up, with no deck in the frame.

- Guide: `guides/upload/terrain_0.png`; style reference: the key art
- Size asked for: 2688x1152

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. It is a street at night. The large pale grey slabs with panel lines are the solid structure the player stands on: the road slab along the bottom with a gap in it where a shaft drops away, a thick pier coming down in the top left corner with a ledge below it on the left edge, and stepped blocks rising on the right edge. Behind the road stand lamp posts, a guard booth, two striped barriers with red beacons, a six-wheeled armoured vehicle, crates and a box truck; behind those a row of building fronts with lit shop windows, shutters and neon signs; behind those the towers of the city. A long red LED sign hangs across the upper right on two thin rods that run up out of the frame.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the solid structure exact: every edge of the large pale grey slabs must stay precisely where it is, with nothing added that crosses or hides an edge, because the game cuts the structure out of this picture along those edges. The stepped stripes beside a slab are its top, its underside or its side wall seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything soaked, very dark overall with deep blue-black shadows and teal undertones. The structure is wet poured concrete in large cast panels with riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces; the top edge of every floor is a wet steel kerb catching light, and undersides are dark with girders. Sodium-amber street lamps are the main light, pooling warm on the road and the kerb; red light from the LED sign; electric-blue neon on the signs. The city behind sits further back and softer than the structure, so the picture has clear depth: structure in front, street and building fronts behind it, towers fading into rain haze behind those. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## terrain_1

Under the deck (x 20 to 62, y 8 to 26). The game uses the part above y = 17: the deck itself.

- Guide: `guides/upload/terrain_1.png`; style reference: the key art
- Size asked for: 2688x1152

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. It looks up from a street at the underside of a heavy deck that spans it. The large pale grey mass across the top is the solid structure: the deck, lower on the left with four small amber light fittings under it and stepped up higher on the right, with a thick pier coming down at each end. A long red LED sign hangs from the high part on two thin rods. In the open space under the deck are the upper floors of the building fronts across the street, with neon signs, and the towers of the city behind them.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the solid structure exact: every edge of the large pale grey slabs must stay precisely where it is, with nothing added that crosses or hides an edge, because the game cuts the structure out of this picture along those edges. The stepped stripes beside a slab are its top, its underside or its side wall seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything soaked, very dark overall with deep blue-black shadows and teal undertones. The structure is wet poured concrete in large cast panels with riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces; the top edge of every floor is a wet steel kerb catching light, and undersides are dark with girders. The underside of the deck is lit from below by the warm amber street light and by its own small amber fittings, the face of the deck above only by cold blue ambient light, darker toward the top. The city behind sits further back and softer than the structure, so the picture has clear depth: structure in front, street and building fronts behind it, towers fading into rain haze behind those. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## terrain_2

Left part of the room (x -1 to 24, y -1 to 26). The game uses the part left of x = 20.

- Guide: `guides/upload/terrain_2.png`; style reference: the key art
- Size asked for: 1600x1728

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. The large pale grey areas with panel lines are solid structure: thick walls with a tall vertical shaft cut through the middle, small ledges inside the shaft, a platform with a lamp post below the shaft, steps down on both sides of it, and a low chamber in the bottom left. Through the shaft and the openings you see the building fronts across the street with lit windows and neon signs, and the towers of the city behind them. The right edge of the picture is where the street begins.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the solid structure exact: every edge of the large pale grey slabs must stay precisely where it is, with nothing added that crosses or hides an edge, because the game cuts the structure out of this picture along those edges. The stepped stripes beside a slab are its top, its underside or its side wall seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything soaked, very dark overall with deep blue-black shadows and teal undertones. The structure is wet poured concrete in large cast panels with riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces; the top edge of every floor is a wet steel kerb catching light, and undersides are dark with girders. Cold blue ambient light falls down the shaft from above; the lamp post on the platform gives a warm amber pool; a few small warm amber lights along the kerbs. The city behind sits further back and softer than the structure, so the picture has clear depth: structure in front, street and building fronts behind it, towers fading into rain haze behind those. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
```

## terrain_3

Right part of the room (x 58 to 86, y -1 to 26). The game uses the part right of x = 62.

- Guide: `guides/upload/terrain_3.png`; style reference: the key art
- Size asked for: 1792x1728

```text
Image 1 is a flat-colour blockout of one part of a level in a 2D side-scrolling cyberpunk game, seen exactly side-on. The large pale grey areas with panel lines are solid structure: a heavy mass above with a stepped underside, a staircase of ledges climbing up to the right with a lamp post on one of them, thick walls below, and a narrow shaft dropping away at the bottom. Through the openings you see building fronts with lit windows and the towers of the city behind them. The left edge of the picture is where the street ends: the end of a long red LED sign, a blue neon sign and lit shop fronts.

Repaint the whole picture as one finished painting. Keep EVERY shape exactly where it is, the same size and the same outline. Most of all keep the solid structure exact: every edge of the large pale grey slabs must stay precisely where it is, with nothing added that crosses or hides an edge, because the game cuts the structure out of this picture along those edges. The stepped stripes beside a slab are its top, its underside or its side wall seen going back in depth: paint them as that surface, not as stairs.

Look: match the style, palette and mood of image 2 (the finished look of the game; do not copy its content). High-end painterly matte painting, night, heavy rain, everything soaked, very dark overall with deep blue-black shadows and teal undertones. The structure is wet poured concrete in large cast panels with riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces; the top edge of every floor is a wet steel kerb catching light, and undersides are dark with girders. The lamp post on the ledge gives a warm amber pool; cold blue ambient light elsewhere; a few small warm amber lights along the kerbs. Below street level the openings show only dark ground. The city behind sits further back and softer than the structure, so the picture has clear depth: structure in front, street and building fronts behind it, towers fading into rain haze behind those. Keep the sign lettering as it is in the layout. No people, no characters, no extra vehicles or objects, no UI, no watermark, no black outlines.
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

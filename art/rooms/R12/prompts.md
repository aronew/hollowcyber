# R12 paintings: what was asked for

Every painting in `paint/` was made by handing an image model the matching flat-colour guide from `guides/upload/`
as the first reference image and, for all but the key art, a finished painting as the second (style) reference.
Made with Higgsfield, model `gpt_image_2_6` (GPT Image 2.6), quality high. Ten paintings, 3.25 credits each at the
4k size tier and 2 credits each for the two 16:9 2k pieces (key art and prop sheet). The near layer was painted
twice (rooftops first, then the street wall kept here), so eleven generations in all.

To repaint a piece: regenerate its guide (`tools/paint/compose.py`), send the guide and the prompt below, save the
result as `paint/<piece>.png` (or `.webp`) and run `tools/paint/apply.py`.

## Painting by hand-off

The paintings can also be made outside this repository, from the same sheets. The key frame was repainted that way
with GPT-6.2 Sol, and that frame is the look every other piece should match.

1. Paint `guides/upload/keyart.png` first: one screen of the room with every layer in place.
2. Paint `far`, `mid`, `near`, `terrain_0`, `props` and `fg` from their sheets with the prompts below, each with the
   finished key frame attached as the second image. Keep the sheet's shape (width to height); any resolution will do,
   because `apply.py` scales a painting to its sheet. Shapes must stay exactly where they are on the sheet.
3. Save each result in `paint/` under its sheet's name (`keyart.png`, `far.png`, ...). A `.png` wins over an older
   `.webp` of the same name.
4. Run `python3 tools/paint/compose.py`. It rebuilds the sheets for `terrain_1` to `terrain_3`, which carry a strip of
   the painted neighbour so the joins match. Set the old `terrain_1` to `terrain_3` paintings aside first, or their
   pixels go into those strips. Paint the three.
5. Run `python3 tools/paint/apply.py` to cut everything into game layers.

## keyart

Key art: one composed screen, to agree the look. Used afterwards as the style reference for every other piece.

- Guide: `guides/upload/keyart.png`
- Size asked for: 16:9 at 2k

```text
Repaint this flat-colour blockout as a finished background painting for a 2D side-scrolling cyberpunk game. Keep EVERY shape exactly where it is, the same size, the same outline and the same camera: the elevated road deck along the bottom, the heavy concrete deck across the top, the six-wheeled armoured vehicle, the box truck, the guard booth, the two striped barriers with red beacons, the crates, the lamp posts, the railing, the hanging LED sign, the billboards and every building behind. Only replace the flat colours with rich painted materials, texture, grime and lighting.

Look: high-end painterly matte painting, concept art for a game (not a photo, not flat vector art). Night, heavy rain, everything soaked. Very dark overall: deep blue-black shadows with teal undertones. Sodium-amber street lamps are the main light, with warm pools on the road and long vertical reflections in the wet asphalt. Red LED warning light from the hanging sign. One neon accent colour, electric blue, on the signs and trim. Distant towers fade into rain haze with small warm lit windows. Wet poured concrete and riveted steel on the decks, with streaks, drips, cable trays and maintenance hatches. Soft volumetric light cones in the rain under each lamp.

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

Structure, hall section (x 20 to 62, y -1 to 17).

- Guide: `guides/upload/terrain_0.png`; style reference: the key art
- Size asked for: 2688x1152

```text
Image 1 is a flat-colour layout of the structure of an elevated transit deck, seen exactly side-on, used as the solid collision layer of a 2D platformer. The grey shapes are solid structure: a heavy deck across the top, a road slab along the bottom with a gap in it, a wall mass on the left and stepped blocks on the right. The flat dark navy areas are empty air.

Repaint only the grey structure as a finished painting. Keep every edge of every grey shape exactly where it is. Leave the dark navy air areas as plain flat dark navy with nothing in them.

Materials: wet poured concrete in large cast panels, riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces, worn hazard paint at a few edges. The top edge of every floor is a wet steel kerb catching light. Undersides are dark with girders. Lit dimly by warm sodium-amber light from the hall and cold blue ambient light. Very dark overall, deep blue-black with teal undertones. Match the style and palette of image 2 (the finished look of the game; do not copy its content). Painterly matte painting, not a photo. No falling rain streaks, no lamps, no signs, no text, no people, no vehicles, nothing added in the air areas, no UI, no watermark, no black outlines.
```

## terrain_1

Structure above the hall. The guide already holds the painted hall section in the overlap, so the model continues it.

- Guide: `guides/upload/terrain_1.png`; style reference: the key art
- Size asked for: 2688x1152

```text
Image 1 is the structure of an elevated transit deck, seen exactly side-on, used as the solid collision layer of a 2D platformer. The lower part of it is already a finished painting: dark wet riveted steel and concrete panels with vents, pipes, hatches, rust and small amber lights along the bottom kerb. The upper part is still a flat grey layout with panel lines and small vent marks. The flat dark navy area at the bottom is empty air.

Finish the picture: paint the flat grey upper part as the same wall continuing upward, in exactly the same style, materials, colours, scale of detail and darkness as the finished lower part, so the two join with no visible seam. Keep the finished lower part as it is. Keep the outline of the structure exactly where it is. Leave the dark navy air area as plain flat dark navy with nothing in it.

Materials: wet poured concrete in large cast panels, riveted steel beams, recessed vents and maintenance hatches, cable trays and vertical pipes, drain stains, rust streaks and water running down the face. Lit dimly by cold blue ambient light from above, getting slightly darker toward the top. Very dark overall, deep blue-black with teal undertones. Match the palette of image 2 (the finished look of the game; do not copy its content). Painterly matte painting, not a photo. No falling rain streaks, no lamps, no signs, no text, no windows, no people, no vehicles, nothing added in the air area, no UI, no watermark, no black outlines.
```

## terrain_2

Structure, left part of the room, continuing the painted strip on its right edge.

- Guide: `guides/upload/terrain_2.png`; style reference: the terrain_0 painting
- Size asked for: 1600x1728

```text
Image 1 is the structure of an elevated transit complex, seen exactly side-on, used as the solid collision layer of a 2D platformer. A narrow strip down the right edge is already a finished painting: dark wet riveted steel and concrete panels with vents, hatches and rust. Everything else that is solid is still a flat grey layout with panel lines and small vent marks: thick walls, a tall vertical shaft with small ledges, and stepped floors below. The flat dark navy areas are empty air.

Finish the picture: paint all the flat grey structure in exactly the same style, materials, colours, scale of detail and darkness as the finished strip on the right and as image 2 (image 2 is the neighbouring section, already finished; match it, do not copy its layout), so that the new painting joins the finished strip with no visible seam. Keep the finished strip as it is. Keep every edge of every solid shape exactly where it is. Leave the dark navy air areas as plain flat dark navy with nothing in them.

Materials: wet poured concrete in large cast panels, riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces. The top edge of every floor and ledge is a wet steel kerb catching light, with a few small warm amber lights along it. Undersides are dark with girders. Very dark overall, deep blue-black with teal undertones, cold blue ambient light. Painterly matte painting, not a photo. No falling rain streaks, no lamps on posts, no signs, no text, no windows, no people, no vehicles, nothing added in the air areas, no UI, no watermark, no black outlines.
```

## terrain_3

Structure, right part of the room, continuing the painted strip on its left edge.

- Guide: `guides/upload/terrain_3.png`; style reference: the terrain_0 painting
- Size asked for: 1792x1728

```text
Image 1 is the structure of an elevated transit complex, seen exactly side-on, used as the solid collision layer of a 2D platformer. A narrow strip down the left edge is already a finished painting: dark wet riveted steel and concrete panels with vents, hatches and rust. Everything else that is solid is still a flat grey layout with panel lines and small vent marks: a heavy mass above with a stepped underside, and a staircase of ledges climbing up to the right with thick walls below. The flat dark navy areas are empty air.

Finish the picture: paint all the flat grey structure in exactly the same style, materials, colours, scale of detail and darkness as the finished strip on the left and as image 2 (image 2 is the neighbouring section, already finished; match it, do not copy its layout), so that the new painting joins the finished strip with no visible seam. Keep the finished strip as it is. Keep every edge of every solid shape exactly where it is. Leave the dark navy air areas as plain flat dark navy with nothing in them.

Materials: wet poured concrete in large cast panels, riveted steel edge beams, recessed vents and maintenance hatches, cable trays and pipes, drain stains, rust streaks and water running down the faces. The top edge of every floor and ledge is a wet steel kerb catching light, with a few small warm amber lights along it. Undersides are dark with girders. Very dark overall, deep blue-black with teal undertones, cold blue ambient light. Painterly matte painting, not a photo. No falling rain streaks, no lamps on posts, no signs, no text, no windows, no people, no vehicles, nothing added in the air areas, no UI, no watermark, no black outlines.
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

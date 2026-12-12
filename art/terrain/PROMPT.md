# The terrain tileset prompt

Attach `template_dualgrid_16.png` as image 1. Save the result as `art/terrain/sol/terrain_<name>.png`.
One sheet works for every place, because the game fills the shape with each place's own ground colour.
Two or three sheets made with the same prompt give the game variants to mix.

```
Use case: stylized-concept. Asset type: 16-tile terrain TILESET for a 2D side-scrolling metroidvania (dual-grid / corner tiles).

Image 1 (template) is the EXACT LAYOUT to paint over: a 4x4 grid of square tiles, 1024x1024 px, each tile 256x256 px. In the template, near-black is solid ground and white is open air. Keep every tile in its place and keep which quarters of each tile are ground and which are air exactly as the template shows. Only the boundary line between ground and air changes.

THE LOOK: A SILHOUETTE WITH A LITTLE MASONRY
- Three flat colours only. Ground: #0b0d12. Masonry detail: #1c212b. Air: pure white #ffffff.
- The ground is read by its outline against the air. From a distance each tile is simply a dark shape.
- Masonry detail is sparse and quiet: here and there a single brick, a short course of two or three bricks, a rounded stone or a cracked slab, drawn as flat #1c212b shapes with thin #0b0d12 gaps between them. It covers no more than a fifth of the ground in any tile.
- Put the detail near the boundary with the air, within about 70 px of it, where a wall's facing would show. Deep inside the ground stays plain #0b0d12. Leave long stretches of edge with no detail at all, so it never forms a regular pattern or a continuous border.
- Bricks and stones are different sizes, a little crooked, some chipped. A few may stick out past the boundary as part of the uneven outline.
- Keep all detail at least 16 px away from every tile border, so nothing is cut in half where tiles meet.
- No light: no highlights, no rim light, no bright top edge, no shading, no gradients, no texture, no moss or grass colour, no shadows in the air. The detail colour is the only thing lighter than the ground, and only slightly.

THE OUTLINE: UNEVEN, NEVER RULED
- Replace every straight boundary in the template with a hand-cut, irregular edge: small lumps, bites, chips, sagging bulges and worn steps of different sizes. No two stretches of edge look alike and nothing repeats at a regular spacing.
- CORNERS: <CORNER LINE, see below>. The limits below are for the straight stretches; at a corner the boundary may cut across by up to 50 px where the corner is the lip of a floor the character walks on, and up to 90 px at every other corner (inner corners, and the corners under ledges and ceilings).
- Tops (ground below, air above) are what the character walks on: keep them gently uneven, within 12 px above or below the template line.
- Sides and undersides (walls and ceilings) are rougher: they may wander up to 30 px either side of the template line, and undersides may have a few short hanging lumps and stubs, up to 45 px, like roots or broken concrete.
- The shapes are chunky and readable. Nothing thinner than 12 px, no loose specks floating in the air, no white holes inside the ground.

THE TILES MUST JOIN (the most important rule)
- Any tile will be placed next to any other tile, so the boundary must reach every tile border at the same place: exactly the midpoint of that border (128 px along it), meeting the border at a right angle.
- For the last 20 px before a tile border, the boundary returns to the exact template line. All the unevenness happens in the middle of each tile, between the borders.
- A tile border that is all ground in the template stays all ground for its full length. A tile border that is all air stays all air.
- The all-ground tile has no air in it (it may hold one or two pieces of masonry near its middle, or none). The all-air tile is completely white.

OUTPUT
- Exactly 1024x1024 px, the same 4x4 grid, no gaps or lines between tiles, no grid lines, frames, labels, numbers, text, logos or watermarks.
- Flat, crisp edges with no blur and no anti-aliased halo.
```

## One sheet per place

To make a sheet for one place, also attach its screenshot from `art/dressing/ref/<place>.jpg` as image 2, save the
result as `terrain_<place>.png`, and add this after the first paragraph of the prompt:

```
Image 2 is a screenshot of the place this ground belongs to: <PLACE NAME>. Use it only to decide the character of the outline: <CHARACTER>. Do not copy anything else from it: not its colours, not its background, not the character or objects in it, and not the square, blocky edge its ground has now. The output is still exactly three flat colours: #0b0d12, #1c212b and #ffffff.
```

Character lines: Intake, Trunkways, Proving Stack: broken concrete and bent steel, hard chips and short stubs.
Relay Town, Driftyard: patched and piled, sagging and lumpy. Fiberwood, Blackout: overgrown, soft bulges with
roots and strands hanging from undersides. Saltworks, Coldsink: crusted, with drips and short stalactites under
every ledge. Chargeworks, Null Core: crystalline, angular facets and sharp chips. Galleria: smooth worn tile with
a few clean breaks. Furnace Rim: slag, melted sagging lumps.

## Corners: paint two sheets and the game mixes them

Every tile joins every other tile, in any sheet, so the game can take each corner from a different sheet. Paint the
same place twice, changing only the corner line:

- **Square sheet** (`terrain_<place>_a.png`): "Corners are close to 90 degrees: crisp, with only a small chip or a
  slightly softened point. Do not round them."
- **Curved sheet** (`terrain_<place>_b.png`): "Corners are smooth, generous curves, as large as the corner limits
  allow, like worn stone or poured concrete."

## If it falls short

- **Lit or textured ground:** "Remove all light, shading and texture. Three flat colours only: #0b0d12 ground, #1c212b masonry detail, #ffffff air. Keep the outline."
- **Too much masonry:** "There is too much brick and stone. Keep only a few scattered pieces near the edges, covering less than a fifth of each tile, with long plain stretches between them."
- **Edges too straight:** "The boundaries are still too straight. Make every edge irregular with lumps, bites and worn corners of different sizes, keeping within the limits given."
- **Tiles do not join:** "The boundary must cross every tile border at exactly its midpoint, at a right angle, and follow the template line for the last 20 px before the border. Redraw the edges near the borders."
- **Layout changed:** "Return to the template layout exactly: the same 16 tiles in the same places, with the same quarters ground and air."

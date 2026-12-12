# The terrain tileset prompt

Attach `template_dualgrid_16.png` as image 1. Save the result as `art/terrain/sol/terrain_<name>.png`.
One sheet works for every place, because the game fills the shape with each place's own ground colour.
Two or three sheets made with the same prompt give the game variants to mix.

```
Use case: stylized-concept. Asset type: 16-tile terrain TILESET for a 2D side-scrolling metroidvania (dual-grid / corner tiles).

Image 1 (template) is the EXACT LAYOUT to paint over: a 4x4 grid of square tiles, 1024x1024 px, each tile 256x256 px. In the template, near-black is solid ground and white is open air. Keep every tile in its place and keep which quarters of each tile are ground and which are air exactly as the template shows. Only the boundary line between ground and air changes.

THE LOOK: A PURE SILHOUETTE
- The ground is one flat colour, #0b0d12, edge to edge. The air is flat pure white, #ffffff. There are exactly two colours in the whole image.
- No light on the ground at all: no highlights, no rim light, no top edge line, no shading, no gradients, no texture, no cracks drawn inside the ground, no bricks, no outlines, no grass colour, no shadows in the air.
- The ground is read only by its outline. The outline is the whole drawing.

THE OUTLINE: UNEVEN, NEVER RULED
- Replace every straight boundary in the template with a hand-cut, irregular edge: small lumps, bites, chips, sagging bulges and worn steps of different sizes. No two stretches of edge look alike and nothing repeats at a regular spacing.
- Every corner is worn: outer corners are rounded off or broken away unevenly, inner corners are filled in a little. No sharp 90-degree corners anywhere.
- Tops (ground below, air above) are what the character walks on: keep them gently uneven, within 12 px above or below the template line.
- Sides and undersides (walls and ceilings) are rougher: they may wander up to 30 px either side of the template line, and undersides may have a few short hanging lumps and stubs, up to 45 px, like roots or broken concrete.
- The shapes are chunky and readable. Nothing thinner than 12 px, no loose specks floating in the air, no holes inside the ground.

THE TILES MUST JOIN (the most important rule)
- Any tile will be placed next to any other tile, so the boundary must reach every tile border at the same place: exactly the midpoint of that border (128 px along it), meeting the border at a right angle.
- For the last 20 px before a tile border, the boundary returns to the exact template line. All the unevenness happens in the middle of each tile, between the borders.
- A tile border that is all ground in the template stays all ground for its full length. A tile border that is all air stays all air.
- The all-ground tile is completely filled. The all-air tile is completely white.

OUTPUT
- Exactly 1024x1024 px, the same 4x4 grid, no gaps or lines between tiles, no grid lines, frames, labels, numbers, text, logos or watermarks.
- Flat, crisp edges with no blur and no anti-aliased halo.
```

## One sheet per place

To make a sheet for one place, also attach its screenshot from `art/dressing/ref/<place>.jpg` as image 2, save the
result as `terrain_<place>.png`, and add this after the first paragraph of the prompt:

```
Image 2 is a screenshot of the place this ground belongs to: <PLACE NAME>. Use it only to decide the character of the outline: <CHARACTER>. Do not copy anything else from it: not its colours, not its background, not the character or objects in it, and not the square, blocky edge its ground has now. The output is still exactly two flat colours, #0b0d12 and #ffffff.
```

Character lines: Intake, Trunkways, Proving Stack: broken concrete and bent steel, hard chips and short stubs.
Relay Town, Driftyard: patched and piled, sagging and lumpy. Fiberwood, Blackout: overgrown, soft bulges with
roots and strands hanging from undersides. Saltworks, Coldsink: crusted, with drips and short stalactites under
every ledge. Chargeworks, Null Core: crystalline, angular facets and sharp chips. Galleria: smooth worn tile with
a few clean breaks. Furnace Rim: slag, melted sagging lumps.

## If it falls short

- **Lit or textured ground:** "Remove all light, shading and texture. Two flat colours only: #0b0d12 ground and #ffffff air. Keep the outline."
- **Edges too straight:** "The boundaries are still too straight. Make every edge irregular with lumps, bites and worn corners of different sizes, keeping within the limits given."
- **Tiles do not join:** "The boundary must cross every tile border at exactly its midpoint, at a right angle, and follow the template line for the last 20 px before the border. Redraw the edges near the borders."
- **Layout changed:** "Return to the template layout exactly: the same 16 tiles in the same places, with the same quarters ground and air."

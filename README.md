# hollowcyber

A 2D interconnected metroidvania in a cyber setting. This repository so far holds the world design, a blockout tile
grid for every room, the whole world walkable in one simple style, and an older one-room look test:

| Path | What it is |
|---|---|
| `design/biomes.md` | the biome plan: 12 biomes and an intro room in 5 ability tiers, and the look of each |
| `design/biomes.json` | the same plan as data, plus the chosen world seed |
| `design/locations.md` | each location as a place: what it is, what is in it, what its rooms are built from, its look |
| `design/overlay.json` | hand-made changes that were laid over the first world (seed 94). The world built as lines needs none, and this file is no longer applied |
| `world/world.json` | the generated world: 141 rooms, their gates, locks, docks and abilities |
| `tools/lines.js` | the world generator: lays each place out as a line of rooms with a heading (see The world) |
| `world/map.svg` | the world map, drawn from `world.json` |
| `world/rooms/` | the tile grid of every room, one file each, proven by the kit's movement search |
| `world/rooms-report.json` | seed, tries, lock geometry and proof result for every room |
| `docs/world-rooms.png` | the map with every room's grid drawn in, 1 pixel per tile |
| `src/` | the game in Phaser 4: the world walk (`scenes/WorldScene.js`, `world/`) and the street look test (`scenes/RoomScene.js`, `look/`, `rooms/`) |
| `public/world/pack.json` | every room packed for the game, written by `node tools/pack-world.js` |
| `public/world/pack-web.json` | the first world (188 big rooms grown in every direction), kept as it was; `?world=web` or the `first world` chip plays it |
| `design/hero.md` | the hero: how she looks, how she moves, her animations |
| `docs/hero-motion-book.html` | the prompts for her animation sheets, built by `tools/hero/build-book.cjs` |
| `design/enemies.md` | the forty enemies: what each does, its size, where it lives, the drawings it needs |
| `art/enemies/concept/` | the enemy concept sheets and one cut-out picture per enemy (`tools/enemy/cut.py`) |
| `art/enemies/sol/` | the painted enemy sheets as they came (20 of 40 so far) |
| `public/enemies/` | those sheets cut, scaled and stood on one ground line for the game, by `tools/enemy/prep.py`, and a stand-in sheet for each enemy not painted yet; `art/enemies/check.png` shows the result |
| `src/enemies.js` | the enemies in the game: one behaviour per type, their shots, and how they hurt her |
| `docs/enemy-motion-book.html` | the prompts for the enemies' animation sheets, built by `tools/enemy/build-book.cjs` from `tools/enemy/roster.cjs` |
| `docs/dressing-book.html` | the prompts for the foliage, chains and props of every place, built by `tools/dressing/build-book.cjs` from `tools/dressing/roster.cjs`; `art/dressing/ref/` holds the screenshot each card attaches |
| `docs/backdrop-book.html` | the prompts for the three greyscale depth layers behind every place (far, middle, near), built by `node tools/backdrop/build-book.mjs` from `tools/backdrop/roster.cjs`; the paintings go in `art/backdrop/sol/` as `back_<place>_<layer>.png` and the game will tint them with a gradient map |
| `docs/wall-book.html` | the prompts for the wall features of enclosed rooms (windows, a breach, an alcove, a pier, fixtures), one sheet of eight for each place, built by `node tools/walls/build-book.mjs` from `tools/walls/roster.cjs`; `art/walls/ref/` holds the screenshot each card attaches and the paintings go in `art/walls/sol/` as `wall_<place>.png` |
| `docs/wall-surface-book.html` | the prompts for the wall surface itself (four panels for each place: sound, broken, serviced, overtaken), built by `node tools/walls/build-surface-book.mjs` from `tools/walls/surface-roster.cjs`; the paintings go in `art/walls/sol/` as `surface_<place>.png` |
| `tools/hero/` | her animation cards, the book builder, and `prep.py`, which turns a painted sheet into game sprites |
| `art/rooms/<room>/` | a room's paint guides, the paintings made over them and the prompts used |
| `public/paint/<room>/` | a room's paintings cut into game layers (written by `tools/paint/apply.py`) |
| `tools/` | the scripts that build and check the world, and `tools/paint/` for the paint pipeline |

![World map](world/map.svg)

## The point of it

`src/game.js`. She starts with fists, sword and gun and nothing else. The world pack already says where the eight
abilities lie (`abilityAt`) and which gates each one opens (`lock` on a gate); the game now keeps to it. A sealed
gate is solid and shows bars in its ability's colour; a one-way gate opens once she has come through from its far
side. Burst gives the dash, slide and grapple, Mag-Grip the wall cling, Thruster the second jump; the Fibre Lantern
widens what she sees in unlit rooms; the other four only open their seals so far. A bench saves the run and is
where she comes back to when she falls, a quarter of her currency lighter. Shops sell plating (+1 health, five
times, rising price). The line at the top of the screen names the next thing to find. In the last room of
the Proving Stack (`core` in the pack), the core takes eight blows; then the run is over and the world stays open. The run is kept in
the browser's local storage, one save for each world. `?free` (or a room in the address, `#R57`) is the old walk-anywhere mode with
everything owned and nothing sealed; the test scripts use it.

## Proving it can be played

The kit proves each room only from gate to gate. It never proved the dead-end rooms (every ability lies in one),
the pits, or where the run begins, and the game as first shipped could not be left from its opening spot. So the
game has a QA bot of its own (`tools/qa`). It plays each room with the game's own hero code (`src/hero.js`), room
rules (`src/room.js`) and exit rule, using only plain inputs: runs, jumps of three lengths steered in the air, a
jump off the lip, dashes, the slide, the second jump, wall kicks. It ignores the grapple and the enemies. It starts
with nothing, takes each ability it can touch, opens what that opens, and goes on until nothing changes.

```bash
node tools/qa/walk.mjs
```

prints the order the abilities fall in, the rooms never reached, everything open by the rules that she cannot get
to (`stuck`) and every place she can get into and not out of (`traps`), and writes `world/qa-report.json`. It exits
1 if any of those is not empty. `node tools/qa/walk.mjs R28 dash` plays one room with some abilities.

```bash
node tools/qa/repair.mjs
```

mends what the bot finds: for each stuck goal or trap it plans thin ledges (or, under low ceilings, opens a few
cells of rock), keeps a change only if the bot then gets further and nothing it could do before is lost, and
writes the result to `world/ledges.json`. `tools/pack-world.js` applies those to the room (only while the room is
the one they were proved on) so the kit's room files stay as generated. Today: 4 ledges in 2 rooms; with them the
bot takes all eight abilities, enters all 141 rooms and reaches the core, with no trap left.

Four things in the game changed with it. The run begins at the far end of the first room from its way out, a few
tiles up, so that she drops in (`startAt` on the room in the pack) instead of in a pit. A gate in the ceiling is taken when her head goes up into it, as the
kit measures it, not when her feet clear the room. A sealed gate in the floor is plugged at the top of its shaft,
so the shaft is not a hole to be lost in. And the Ceramic Coat now does something: acid stops hurting.

To see the bot's route played by the real game in a browser (needs Playwright, and the game served by
`npx vite preview`):

```bash
node tools/qa/route.mjs world/qa-route.json dash
```

```bash
node tools/qa/replay.cjs "http://localhost:4173/?foe=none" world/qa-route.json
```

The first writes the inputs of every tick from the start to an ability with nothing in hand, the second feeds them
to the game. From the start to Burst is 13 rooms in one line and about 100 seconds of input. The game also has a way out of
anything the bot missed: R puts her back on the last safe ground, and `back to bench` above the picture takes her
to the last bench.

## The world

![Twelve of the thirteen places](docs/world-places.jpg)

The page opens on the world: all 141 rooms, drawn from their tile grids in one simple style and joined through
their gates. The style is the one of the approved painting of R2: dark rock outside, a crust of chunky blocks with a
lit rim along every edge, flat haze inside with faint silhouettes, and a little furniture (lamps, brackets, chains,
cables, plates at the gates).

Each of the thirteen places has its own colours, furniture and weather, set in one table (`src/world/biomes.js`),
so one glance says where you are:

| Place | Rooms | Signature | Air | What marks it |
|---|---|---|---|---|
| The Intake | 2 | steel grey | grey, rain | louvre banks, white work lamps |
| Relay Town | 6 | amber | dusty purple, lantern motes | amber lamps and bulbs, brass plates, lit windows |
| Trunkways | 19 | blue | deep blue, rain | truss viaducts, blue tube lights, signals |
| Fiberwood | 15 | green | dark teal, drifting spores | glowing fibre strands, moss on every top, sprouts |
| Saltworks | 13 | bone white | pale grey, falling flakes | salt on every top, icicles, battery racks |
| Driftyard | 5 | tan | brown, blown dust | scrap heaps, hooks and chains, bale walls |
| The Galleria | 17 | hot pink | magenta, rain | neon tubes, kiosks, shopfront floors |
| Coldsink | 9 | cyan | dark cyan, drips | frost, pipes, coolant that lights the room |
| Chargeworks | 13 | yellow | olive, sparks | crystals, capacitor banks |
| Blackout | 14 | violet | near black | dark away from her; unlit rooms are black beyond her light |
| Furnace Rim | 11 | orange | red-brown, embers | glowing vents, molten pools, chimney stacks |
| Null Core | 8 | periwinkle | pale blue, rising motes | clean blocks, monoliths, nothing else |
| Proving Stack | 9 | red | dark crimson, scan lines | hazard stripes, striped posts, steel plate |

Coming into a new place shows its name, tier and the ability that opens it; the corner always names the place and
the room; every gate has a plate naming where it leads, framed in that place's colour; M shows the map.

Walk out through a gate to change room, press down at a door to enter a side room. N steps to the next room, B to
the next place, and the chips at the top jump to a place. `#R57` in the address starts in that room.

**Enemies.** All forty enemies of `design/enemies.md` are in the rooms: one, or one pack, at
each place a room marks for an enemy, drawn from those that live in that place. E1 to E20 have painted sheets.
E21 to E40 have only their concept still, so `tools/enemy/prep.py` makes each a stand-in sheet from it: the eight
frames its card asks for, bent out of the one picture (a stride that opens and shuts, a wave down a tail, a wing
beat, a squash, a lean, a flash), marked `standin` in the manifest. A painted sheet saved under the same name
replaces the stand-in the next time the prep runs. Each type has one behaviour in
`src/enemies.js` (walker, climber, floater, swooper, air shooter, chaser, lunger, ground shooter, ambusher, hopper,
turret, shielded, exploder, splitter, spawner, swarm, lobber, teleporter, bounce target, dormant brute), and every
attack starts with a warning pose. She has five health (the white pips under the gun's): an enemy, a shot or spikes
take one, she cannot be hurt again for 1.3 s, a bench gives them all back, and at none the room starts again from
where she came in. Add `?foe=gutter_maw` (any file name in `public/enemies/`) to the address to fill the rooms with
one kind and look at it. To add a painted sheet: save it as `art/enemies/sol/<name>.png`, run
`python3 -I tools/enemy/prep.py --sheet`, and it appears in the places its card names.

`tools/pack-world.js` keeps a short leash on the builder's rooms as it packs them (the room files stay as built):

- Spikes hanging in mid-air are taken out, and air that no gate reaches is filled with rock. A gate the builder
  walled off from its room gets a way cut through, and a thing it set inside rock (three of the eight abilities,
  in this world) is moved to the nearest standing place.
- Every dead end has a reason. A branch off the way through a room that holds nothing is filled with rock, as
  long as the kit's movement proof still passes on the room afterwards (212 branches, about 21,000 tiles; what was
  decided is kept in `world/trims.json` so packing stays quick). The deepest empty branch in a room is kept and
  ends in a gold cache (a chest past 45 tiles), and a one-gate room with nothing else in it ends in a chest.
- Enemies are laid along the way through the room and into its deep branches, one every 28 to 41 tiles of path, at
  least 8 apart and off the gates, only in rooms the builder made hostile. Each spot is marked with what it is (a
  long run, a perch, a shaft, open air, over a pit) and the game picks a kind from the place's list that suits it:
  chargers on runs, turrets on perches, fliers in the open. Chests, charms and shards get a guard in front of them.
- Grapple points sit only where they do a job: over the middle of a gap of 5 to 13 tiles, or over the lip of a wall
  6 to 11 tiles tall, near the way and at least 12 apart.

Gold caches (three blows), chests (one), loose pickups and what enemies drop add to the count under her health;
shards restore health or the gun (`src/loot.js`). Nothing spends it yet.

`M` turns the map over: first the caves around her as they are carved, with a mark for what each dead end holds
(white a bench, blue someone to talk to or buy from, gold a cache or chest, pink a find), then the whole world as
boxes, then away.

The look follows one rule: what she walks on is a near-black mass with no light on it, read by its outline, the air behind it is a
saturated gradient in the place's own hue, and enemies and shots are the brightest things on screen.
`silhouette()` in `src/world/biomes.js` makes this from each place's colours; `?flat` shows them as written. No
edge of the ground is a ruled line: each side of an edge tile is cut in four pieces that are pushed out or bitten
in by a few pixels, corners are worn round, and lumps hang under ledges (`paintRoom` in `src/world/paint.js`).
Collision stays on the grid, within three pixels of what is drawn.

The ground's edge is painted too. `python3 -I tools/terrain/prep.py` checks that each sheet in `art/terrain/sol/`
(`terrain_<place>_<x>.png`, 16 dual-grid tiles as in `art/terrain/template_dualgrid_16.png`, made with
`art/terrain/PROMPT.md`) joins on every border, and shrinks it to 22 pixels a tile in `public/terrain/`. The game
draws one tile wherever four cells meet and do not agree, taking each from one of the place's sheets by the room's
seed, so square and curved corners mix. Over that the game draws sparse patches of brick courses and stone blocks just
under the surface, a shade above the ground, kept clear of the outline. A place with no sheet of its own uses `common`. `?blocks` shows the edge
cut by code instead, which is also what is drawn when no sheet loads.

Behind the room are three painted backdrop layers for each place (far, middle, near), made with
`docs/backdrop-book.html`. They are painted in flat greys; `python3 -I tools/backdrop/prep.py` shrinks the ones in
`art/backdrop/sol/` to 640×427 in `public/backdrop/`, and `tintBackdrop` in `src/world/paint.js` colours them with
the place's gradient map: each layer sits part of the way from the place's deep colour to its air, sinks into the
mist toward the bottom, and its white marks become lights (opposite the air's colour indoors, beside it outdoors).
The layers slide sideways at different speeds. `?plain` shows the two code-drawn strips instead.

The enemies have a life of their own (`src/enemies.js`). The kinds in `WATCHFUL` go their rounds, up to ten tiles
either side of where they were put (`ROAM`), walking, pausing to look about and turning, and the hoppers hop from
place to place, until they see her, are struck, or she stands next to them; then they start (a hop
and a mark over the head) and their behaviour takes over, and they give up when she has been out of sight and far
away for a few seconds. One that holds a range (the lungers, shooters and lobbers) keeps stepping in and out instead of standing. They
gather and lose speed, turn round over a few frames instead of flipping, bob with each stride, and the heavy ones
kick up dust; the walk cycle keeps time with the ground covered, light ones
stagger when hit, a warning pose shakes and blinks, and a kill holds for a moment and breaks the body into pieces
of its own picture. Every blow throws blood the way it went; drops that land leave a blot on the ground, and in an
enclosed room the wall behind is stained too, building up over a fight. A number shows the damage, and what a kill
is worth comes out as orbs that fly to her.

Not every room looks out on that distance. `enclosed` in `src/world/biomes.js` marks most rooms of the indoor
places (all but the great halls) and the smallest rooms outdoors, and those get a wall close behind the playfield
(`paintWall`: blocks or steel plates in the place's deep colour, with windows and a breach where the distance still
shows). `?open` removes it. The wall's features are painted: `python3 -I tools/walls/prep.py` shrinks the sheets in
`art/walls/sol/` to 22 px a tile into `public/walls/`, and `paintWall` tints each place's eight pieces with the
wall's own colours, cuts their cyan through to the distance and sets them two to a bay between painted piers
(the wrong thing once in a run of 64 tiles). The surface is painted too: the same prep shrinks `surface_<place>.png` (four panels: sound, broken, serviced, overtaken) and `paintWall` hangs one panel in each bay with its edges under the piers and ledges (`?blocks` shows the code-drawn blocks and plates; `?bare` goes back to the code-drawn openings). Mist drifts through each place by the amount in `MIST`, and the camera has a lens:
bloom from the bright pixels and a vignette (`?nolens` turns it off).

The painted dressing goes on top of that outline. `python3 -I tools/dressing/prep.py` shrinks the sheets in
`art/dressing/sol/` eight times into `public/dressing/` (a mask and a lights picture for each place, and
`manifest.json`). `paintRoom` lays ground pieces on flat floor, hanging pieces under flat ceiling with room to
hang, and props on long floors away from gates and from what the room holds; about seven in ten come from the
place's own sheet and the rest from the common one. Each is filled with the ground's own colour, and its painted
lights stay lit. `?bare` shows the rooms without it.

What is not there yet: enemies 21 to 40 are stand-ins made from their concept stills until their sheets are painted, enemies have no sound, the currency buys nothing,
locks are drawn but stand open (the walk is for seeing every room),
and grapple anchors are hung by a rule, not by hand. Everything is drawn by code from the room's seed; a place's
pieces can later be replaced by painted ones, and a hand-painted room can replace its drawn one.

## The look test

The street look test is the older one-room study with depth, rain and paintings. It is at `#street`
(`#street-R5-painted`, or `?room=R2`).

![Room R12 in the look test](docs/look-R12.png)

One room of the Trunkways, to judge the look before any more of the game is built: R12, a street under the Trunk 4
viaduct, between an apartment building with a shop arcade and a transit station.

Every solid block in the room is a named thing. The collision grid only says solid or air, so the room's look file
says what each block is (`parts`: a building front, the street deck, the viaduct, a dock) and what stands behind the
air cut into a building (`interiors`: its back wall, with its own doors, signs and lights). Sky shows only over the
street. No rain falls under a roof. `design/locations.md` gives the same answers for every location.

The room is painted in one go: `art/rooms/R12/paint/room.webp` is one picture of the whole room, painted over the
placeholder sheet `guides/upload/room.png`. (It was first painted as bare concrete slabs, which read as a cave and
not a place; those paintings are set aside in `art/rooms/R12/paint/earlier/`.)

Three more rooms are built and painted the same way. Each has a look file, a whole-room placeholder sheet
(`art/rooms/<room>/guides/upload/room.png`), a prompt for it (`art/rooms/<room>/prompts.md`) and its painting
(`art/rooms/<room>/paint/room.webp`). The N key steps through the rooms. Only R12 has paintings for the layers look;
in the other rooms that look still shows the placeholder shapes.

![The three new rooms in the game](docs/look-new-rooms.jpg)

| Room | Place | What it is | Sheet |
|---|---|---|---|
| R12 | Trunkways | a street under the Trunk 4 viaduct (painted) | 87x29 tiles, 3:1 |
| R5 | Trunkways | the inside of the Trunk 4 station, east of R12: escalator hall, the train that never left, ticket hall, cable vault (painted) | 77x33, 7:3 |
| R2 | Relay Town | the Stacks: container homes under the mast's truss, the mast seen through the yard (painted) | 63x42, 3:2 |
| R61 | Driftyard | the way in: walls of scrap bales and stacked transit cars under a gantry crane, a press shed (painted) | 56x42, 4:3 |

A whole-room sheet is the room and a tile of margin, grown to the nearest shape an image model gives back unchanged
(3:1, 21:9, 2:1, 16:9, 3:2, 4:3, 1:1 and the upright ones). The four paintings came back 1,450 to 2,000 pixels
wide, 23 to 26 to a tile. At that size a room of up to about 2,500 square tiles fits one painting; the big landmark rooms (the Intake's R0,
the mast room R1, the concourse R4) do not, and need a larger picture from the model or more than one sheet.

The game can put a room's paintings on screen in two ways, and the L key swaps between them:

- **Whole paintings** (the default when the room has a scene picture). The painting of the room is the scene. The
  hero, the rain and the foreground stack are drawn over it. Nothing behind the hero slides on its own, because it
  is all one picture; only the foreground still moves at its own speed.
- **Layers** (`#layers`). The city bands, the structure and the props are separate pictures at their own depths:
  collision from the room's tile grid, depth by parallax, rain, a wet road that mirrors the scene, light glow, and a
  stack of foreground layers that runs from full colour beside the hero to a black silhouette nearest the camera.

In the layers look the hall is one street, and every layer stands on it:

- **Behind the hero**, the nearest city layer is a row of building fronts at street level (`STREET_Z` in
  `src/look/backdrop.js`). `src/fx/street.js` draws the ground between them and the hero: pavement, kerb, far lane.
- **In front of the hero**, the same road runs to the bottom of the frame. Road paint (a crossing, lane dashes) is
  placed at its real depth, so it slides with the ground.
- **A drop to the room below** is an open shaft in the hero's lane only. The road carries on behind it and in front
  of it, so nothing nearer the camera stands over a hole.
- **A foreground piece never shows its loose end.** It rises from below the bottom of the frame or hangs (`hang`)
  from above the top. `RoomScene.addProp` checks this against the lowest and highest camera and grows any piece that
  falls short; the browser console lists the pieces it grew. Bulky pieces stay below the hero's feet, and only thin
  ones (poles, pipes) cross the hero.

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints. Move with the arrow keys or A/D, jump with Z or Space, dash with X or Shift, R to
respawn. Push into a wall while falling to slide down it and jump to kick off; jump again in the air for the second
jump. Attack with C or J: three presses are jab, cross and a spin kick; hold down (S) with attack for a rising kick
on the ground or a dive kick in the air, and with dash for a slide. The sword is E or I: three cuts on the ground, a spin in the air, a cut through a dash. Grapple with Q or U: a press pulls her to the marked anchor and throws her past it, holding hangs her from it. Shoot with V or F: a tap fires a bolt, holding on after it charges a blast (`design/hero.md`). Keys 1 to 9 (and the chips at the top right) switch single parts of the look on and off, B steps the accent
colour and weather through the biomes, P swaps between the pixel look and the smooth painted look, L between the
whole paintings and the layers, N steps to the next room that has a look file.

| Address switch | What it does |
|---|---|
| `?room=R5` | another room: any room with a `src/rooms/<room>.look.js` (default R12) |
| `?px=0` | smooth painted look at 960x540 instead of the pixel look at 640x360 |
| `?paint=0` | placeholder shapes only, no paintings |
| `?scene=0` | the layers look: the paintings cut into bands, structure and props, each at its own depth |
| `?biome=<id>` | accent colour and weather of another biome, by its id in `design/biomes.json` |
| `?apron=<0-6>` | layers look: how many tiles of road the camera shows below the room (default 3) |
| `?tile=<16-64>` | pixels per tile in the render buffer |
| `?guide=1` | flat clay colours with no weather or light: the picture a painter works over |
| `?guide=1&view=43x18&cam=42.5,8` | the guide as a still picture: a window of that many tiles centred on `cam`, with everything drawn where a fixed eye sees it and not where the camera does. The room has one eye for everything out of doors and each building has its own for its insides (`eye` and `eyes` in the look file), so any window is a piece of the same picture. How the terrain sheets are drawn |

The room, the look, the scene and the biome can also follow `#`, as in `#R5`, `#painted`, `#layers`, `#galleria`
or, joined in that order, `#R5-painted-layers-galleria`; that is what the N, P, L and B keys write, and it wins over
`?room=`, `?px=`, `?scene=` and `?biome=`. With no biome given a room wears the accent and weather of its own place.

### How a room gets its look

![Shapes, paintings, pixel look](docs/look-stages.jpg)

1. **Shapes.** `src/rooms/<room>.look.js` says what each solid block is (`parts`), what is behind the air inside a
   building (`interiors`), and places simple shapes at set depths over the room's collision grid. It also names the
   room's grid, what stands behind the room (`backdrop`), its weather (`weather`: `rain`, `dry` indoors, `beyond` under a
   roof with rain seen through the openings, `haze`) and the point its still picture is seen from (`eye`). Every
   look file in the folder is a room the game can show. The kinds of block (building fronts, decks, container
   stacks, trusses, scrap bales, stacked cars, crane girders) and the fittings on them are in
   `src/look/structure.js`; the things behind a room (city, shanty, mast, scrapyard) in `src/look/backdrop.js`.
2. **Guides.** With the game running, `node tools/paint/export-guides.cjs` saves every layer and prop as flat colours,
   and `python3 tools/paint/compose.py` packs them into the pictures a painter or an image model works over. The
   structure's sheets (`terrain_<n>.png`) are whole scenes: the game draws the city, street, props and structure
   through each window of `guides/terrain_windows.json`, because a structure alone on flat colour gives a painter
   no depth to work from. They are still pictures from fixed eyes, so every sheet is a piece of one picture of the
   room and the paintings join. `room.png` is that whole picture on one sheet, for painting the room in one go.
   Both tools take the room as an argument (`export-guides.cjs http://localhost:5173 R5`, `compose.py R5`). R12
   has an eye for each building (`eyes`). The other rooms have one eye and a softer rule: the structure's depth and
   the back walls shift sideways by only 0.3 of true perspective (`soft` in the look file), so a wide room's sides
   do not splay and its back walls stay close to where the game draws them. `src/rooms/still.js` gives a look file
   the place on a back wall that shows at a chosen point of the still picture.
3. **Paintings.** Each guide is repainted with every shape kept where it is. `art/rooms/R12/prompts.md` lists the
   prompt, guide, style reference and size for each of R12's paintings, and how to paint them by hand-off. The
   other rooms' `prompts.md` hold one prompt each, for the whole room.
4. **Fit.** An image model does not hand a picture back exactly as it got it: it may add a strip at the top and
   bottom or stretch it a little. `python3 tools/paint/fit.py` matches the edges of the whole-room painting against
   its sheet and writes `paint/room.json`, the part of the room the painting covers.
5. **Layers.** `python3 tools/paint/apply.py` cuts the paintings back into layers with the guides' own outlines, so
   the painted edge of the ground is the edge the hero stands on, and takes one 72-colour palette from all of them.
   From a terrain painting it keeps the structure, cut along the collision grid, and the air that has a building's
   back wall behind it. The whole-room painting becomes the scene (`scene_<n>.webp`) and stands in for any terrain
   painting that is missing. Without one, the terrain paintings are laid together into the scene instead:
   `guides/terrain_windows.json` says which painting lies on top where two overlap, where a painting stops and how
   wide an edge fades into the one beneath
   (`"scene": {"layer": 2, "clip": [-1, -1, 22.125, 26], "feather": {"right": 0.25}}`: a building's painting ends at
   the building's own corner). The palette keeps a share of its colours for the most vivid pixels, so neon stays
   neon.
   `python3 tools/paint/apply.py --preview room.png` saves that picture in one file to look the joins over.
6. **Pixels.** At load the game redraws each layer at its exact size on the 640x360 screen and snaps it to that
   palette, so every layer sits on one pixel grid whatever its depth.

The paint tools need Python 3 with Pillow and numpy, and `export-guides.cjs` needs Playwright.

## The world

![Every room's grid](docs/world-rooms.png)

141 rooms in 13 places and five ability tiers, 13 of them side rooms behind doors.

### A world with a heading

The first world was grown by the kit's `world.js`, which adds each room on a random side of a random room. Its
rooms were caves three screens across and three high (median 75 by 40 tiles, the first one 200 by 80), with gates
on every side, and the way from the start to the first ability turned back on itself over and over. Nothing in a
room said which way was on. That world is kept (`?world=web`); this one is built another way, by `tools/lines.js`,
and it puts the direction into the levels instead of onto the screen: there is no trail, marker or arrow.

- **The places and how they join are set by hand**, in `design/biomes.json`: which place each one hangs from and
  how far along it (`from`, `at`), the way it heads (`heading`), whether it runs down, up or level (`slope`, `steep`),
  how often it turns round (`turn`), how many rooms its run has (`line`), what lies at its end (`end`) and whether
  its rooms are tight or grand (`feel`). The generator only fills that plan in.
- **Each place is a line.** A run of rooms goes one way from the place's mouth to its end: along, and now and then
  down a level, where it may turn round. The ability (or the core) is in the last room. So in any room of a run
  there is one way that is on and one that is back.
- **Rooms are passages.** A run room is 45 to 80 tiles long and 20 to 30 high: two or three screens along, a little
  over one screen high, with the way in at one end and the way on at the other. A room has at most three or four
  ways out. The median room is 55 by 20 tiles, less than half the first world's.
- **Exploring hangs off the line.** 54 rooms are short dead-end branches of one to three rooms, each ending in
  something to find; 12 of them are sealed by an ability found later. Two shortcuts open from their deeper end. A
  rail line runs from a station near the end of every place back to one hall in the hub (R5), sealed until it is
  reached from the station.
- **After the hub the lines are a choice.** Trunkways ends in Burst. Its run passes the sealed mouths of Fiberwood,
  Saltworks, Driftyard and Coldsink on the way, and the sealed gate of the Proving Stack stands in the last room.

Against the numbers the kit measured from a shipped game:

| | This world | Measured |
|---|---|---|
| dead-end rooms | 31% | 31% |
| loops per room | 0.11 | 0.165 |
| rooms within 3 transitions of a dock | 99%, furthest 4 | 90%, never more than 5 |
| places the hub links to | 11, by gate or by rail | 6 or more |
| rooms whose grid passes the kit's movement proof | 140 of 141 (see Room grids) | 96% in the kit's sample run |

| Ability | Gates it opens | Rooms that cannot be reached without it |
|---|---|---|
| Burst | 4 | 118 |
| Mag-Grip | 4 | 83 |
| Thruster | 3 | 44 |
| Phase Shift | 3 | 18 |
| Fibre Lantern | 2 | 4 |
| Rail Shunt | 2 | 4 |
| Pile Driver | 2 | 3 |
| Ceramic Coat | 2 | 1 |

### Room grids

Every room is cut by the kit's room builder and proven by its movement search: each pair of open gates must connect
with the abilities the room's tier is reached with, and each locked gate must need its ability. The grids are
blockouts: the collision the game runs on and the shapes a room's look is built over.

- A room takes its seeds from its own number, so rebuilding one room never changes another. A room the first 40
  seeds do not solve gets more rounds, and after those is built without its lock geometry (the seal stays, as a
  plain gate): R8, R18, R46, R65 and R84 needed more than 40. R11 never passed the kit's proof (it says the way
  back up from its floor gate needs more than the start gives); the game's own bot crosses it every way with
  nothing, and that is the proof that counts here.
- The proof is run with the roof closed. The kit's search treats everything above a room as open air, so once the
  hero can leave through one top gate the search can walk along the roof to any other top gate; in the game a top
  gate leads to the next room. `gen-rooms.js` proves a copy of the room with spikes laid over the roof, and only
  that result counts. It changes one verdict: R87, where the open-roof search walks from an open top gate to a
  locked one, passes.
- The street look test (`#street`) was fitted to four rooms of the first world. Their grids are kept for it in
  `src/rooms/grids/`.
- Lock geometry is the kit's: a spike pit for Burst, a grip shaft for Mag-Grip, a firewall barrier for Phase Shift,
  a grate for the Pile Driver, a pool for the Ceramic Coat. Where a gate's position leaves no room for the real
  thing the kit stands a plain barrier in (`"lockAs": "key"` or `"gate"` on the gate): 9 of the 22 sealed gates,
  which are one Burst gate, two of the four Mag-Grip gates, all three Thruster gates, both Rail Shunt gates and one
  Ceramic Coat gate. Those gates need a hand-made lock before the game ships. A light lock and a sealed rail door
  have no geometry at all.

## Rebuilding the world

The world's layout is generated by `tools/lines.js`. The rooms are cut and proven by the interconnected-metroidvania-kit
skill, which is not part of this repository. The tools look for it under `~/.claude/plugins`; set `METROIDVANIA_KIT` to the skill folder to point
somewhere else. Node 18 or later, no other dependencies.

```bash
node tools/gen-world.js
```

```bash
node tools/progression.js world/world.json
```

```bash
node tools/gen-rooms.js --stale
```

```bash
node tools/map-svg.js
```

```bash
node tools/map-rooms.js
```

```bash
node tools/pack-world.js
```

```bash
node tools/qa/repair.mjs
```

- `gen-world.js` rebuilds `world/world.json` from the plan and the saved seed with `tools/lines.js`. `--search 1200`
  tries seeds 1 to 1200, lists the best, and writes the top one; `--seed N` builds one seed and reports any check it
  fails. A layout is scored on how well it keeps the plan: room counts, the town high, the core low, the hub in
  the middle, every place's mouth where the plan puts it. Any change to the generator changes what a seed gives,
  so search again after one.
- What a dead end holds is decided by rule, not by the kit's dice (`giveReasons` in `gen-world.js`). The longest
  walks in, and the ones behind an ability lock, end in a charm; the middle ones in a health or energy shard; the
  short ones in a chest; a dead end in the dark holds someone to rescue; one four transitions from a save gets a
  dock. Behind doors there is one map seller in each place, at the door nearest the start, a shop in the town, the
  hub and at a dead end that has a door, and people and stashes in turn. `gen-world.js` fails if a dead-end room
  is left with no reason, and names the rooms whose contents changed for `gen-rooms.js --only`.
- `progression.js` plays the world through: it starts with no abilities, crosses every gate the current abilities
  allow, and reports what each new ability opens and how many rooms need it. It fails if a room can never be reached.
- `gen-rooms.js` builds room grids into `world/rooms/`. With no switch it builds rooms that have no file; `--stale`
  also rebuilds rooms whose size, gates or locks changed in the world; `--all` rebuilds everything
  (a minute or two on four cores); `--only R9,R53` rebuilds the rooms named; `--check` builds nothing and lists
  missing, stale and failed rooms; `--prove R12` builds nothing and runs the proof again on a room file changed by
  hand.
- `map-svg.js` redraws the map, and `map-rooms.js` the picture of every room's grid.
- `pack-world.js` packs the rooms for the game, and `qa/repair.mjs` plays the result, mends what it finds and packs
  again (see Proving it can be played).

To compare the rooms with the kit's measured numbers (sizes, floor runs, rises, gaps, platforms, gate sides), run the
kit's own `scripts/check.js` on the `world` folder. The rooms are smaller than the measured ones on purpose (median
50 by 20 tiles with the side rooms counted, against 82 by 50) and nearly all of one passage: 88% of their columns
hold a single way through, against 45% measured, and 96% of rooms have no floating platform, against 50%. Floor
runs, floor steps, gaps, hall lengths (16 tiles against 13) and enemies for each screen (0.24 against 0.27) sit near
the measured columns.

In `world.json`, `biome` on a room is the kit's name for the biome role (the kit's room builder needs it) and `zone`
is this game's biome id. A gate with `secret` is a lock on a dead-end branch, not a biome gate; a gate with `trunk`
is a rail door. `lines` lists each place's run of rooms in order, and `spurs` its branches. In a room file, `grid` is the tile rows from the top down (`#` rock, `.` open, `p` platform,
`^` spikes, `~` pool, `T` barrier, `S` firewall, `D` grate, `B` breakable, `N` rock that cannot be gripped, `C`
collapsing floor), and positions elsewhere count tiles from the bottom left.

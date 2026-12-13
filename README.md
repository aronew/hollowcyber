# hollowcyber

A 2D action game in a cyber setting, played as a run: go down through the levels of a dead data-city, stay alive,
and break the core at the bottom. When her health is gone the run is over, and the next one starts at the top in a
world that is laid out another way. This repository holds the design, the worlds (three so far, each with a tile
grid for every room), the game in Phaser 4, and the paint pipeline for its art.

| Path | What it is |
|---|---|
| `design/biomes.json` | the plan every world is built from: which place lies at which depth, where its lifts go, which tool seals a lift, which tool each level keeps, and the seeds of the worlds |
| `design/biomes.md` | the look, hazards and enemy ideas of each place. Its tier table is the first plan (a world opened by abilities) and no longer holds |
| `design/locations.md` | each location as a place: what it is, what is in it, what its rooms are built from, its look |
| `tools/lines.js` | the world generator: lays each level out as a relay, a run of rooms and a gatehouse (see The descent) |
| `world/world.json` | world 1 as generated: 143 rooms, their gates, lifts, seals and what each holds. World N is in `world/wN/` |
| `world/map.svg` | the map of world 1, drawn from `world.json` |
| `world/rooms/` | the tile grid of every room, one file each, proven by the kit's movement search |
| `world/rooms-report.json` | seed, tries, lock geometry and proof result for every room |
| `world/ledges.json` | what the QA bot added to make every room passable (see Proving it can be played) |
| `docs/world-rooms.png` | the map with every room's grid drawn in, 1 pixel per tile |
| `src/` | the game in Phaser 4: the run and its rules (`game.js`), the world (`scenes/WorldScene.js`, `world/`), the enemies (`enemies.js`) and the older street look test (`scenes/RoomScene.js`, `look/`, `rooms/`) |
| `public/world/pack-<n>.json` | every room of world n packed for the game, written by `node tools/pack-world.js`; `index.json` lists the worlds the game can deal |
| `tools/qa/` | the QA bot: plays every world with the game's own movement code, mends what it cannot pass, and replays a whole run in the real game |
| `design/hero.md` | the hero: how she looks, how she moves, her animations |
| `docs/hero-motion-book.html` | the prompts for her animation sheets, built by `tools/hero/build-book.cjs` |
| `design/enemies.md` | the forty enemies: what each does, its size, where it lives, the drawings it needs |
| `art/enemies/concept/` | the enemy concept sheets and one cut-out picture per enemy (`tools/enemy/cut.py`) |
| `art/enemies/sol/` | the painted enemy sheets as they came (20 of 40 so far) |
| `public/enemies/` | those sheets cut, scaled and stood on one ground line for the game, by `tools/enemy/prep.py`, and a stand-in sheet for each enemy not painted yet; `art/enemies/check.png` shows the result |
| `docs/enemy-motion-book.html` | the prompts for the enemies' animation sheets, built by `tools/enemy/build-book.cjs` from `tools/enemy/roster.cjs` |
| `docs/dressing-book.html` | the prompts for the foliage, chains and props of every place, built by `tools/dressing/build-book.cjs` from `tools/dressing/roster.cjs`; `art/dressing/ref/` holds the screenshot each card attaches |
| `docs/backdrop-book.html` | the prompts for the three greyscale depth layers behind every place (far, middle, near), built by `node tools/backdrop/build-book.mjs` from `tools/backdrop/roster.cjs`; the paintings go in `art/backdrop/sol/` as `back_<place>_<layer>.png` and the game tints them with a gradient map |
| `docs/wall-book.html` | the prompts for the wall features of enclosed rooms (windows, a breach, an alcove, a pier, fixtures), one sheet of eight for each place, built by `node tools/walls/build-book.mjs` from `tools/walls/roster.cjs`; `art/walls/ref/` holds the screenshot each card attaches and the paintings go in `art/walls/sol/` as `wall_<place>.png` |
| `docs/wall-surface-book.html` | the prompts for the wall surface itself (four panels for each place: sound, broken, serviced, overtaken), built by `node tools/walls/build-surface-book.mjs` from `tools/walls/surface-roster.cjs`; the paintings go in `art/walls/sol/` as `surface_<place>.png` |
| `tools/hero/` | her animation cards, the book builder, and `prep.py`, which turns a painted sheet into game sprites |
| `art/rooms/<room>/` | a room's paint guides, the paintings made over them and the prompts used |
| `public/paint/<room>/` | a room's paintings cut into game layers (written by `tools/paint/apply.py`) |
| `tools/` | the scripts that build and check the worlds, and `tools/paint/` for the paint pipeline |

![World map](world/map.svg)

## The run

`src/game.js`. The core at the bottom of the Proving Stack is still running. A run is one attempt to get down to it
and break it.

- **A run starts in the first relay** with her fists, sword and gun, five health and two patches (H or G: a patch
  gives three health back).
- **Each level is a relay, a run of rooms to fight through, and a gatehouse.** A relay is a safe room with a dock
  and a stall. The gatehouse is the level's last room: its warden holds the lifts, and once it is down she takes one
  (press down at it). A level has one to three lifts, each to a different place a level lower, so the way down is a
  choice. Lifts only go down.
- **When her health is gone the run is over.** The credits she carried, the plating she bought, the charge she had
  not banked and where she had got to go with it. The next run starts in the first relay, in a world other than the
  one she just fell in.
- **Charge is what carries over.** Everything she kills spills charge. A dock banks it (and heals her, and refills
  the patches); charge she dies holding is lost, so a relay is worth reaching. The uplinks in the first relay
  spend the bank on things that stay: a third, fourth and fifth patch (30, 60, 100), a sixth and seventh health
  (80, 160), a deeper cut for every blow (60, 120, 200), and escrow, which keeps up to 100, 250 or 500 credits when
  she falls (40, 80, 140).
- **Tools are kept for good.** Eight of the levels keep a tool in a vault off their run, caged until its guard is
  down. A tool taken stays with her run after run, in every world, and it is a key: five of the nineteen lifts and
  one side branch for each tool are sealed until she holds the one they ask for. Burst opens the lift to the Saltworks, the
  Rail Shunt the one to the Driftyard, Mag-Grip the one from Fiberwood to the Coldsink, the Fibre Lantern the lifts
  to the Blackout. Burst, Mag-Grip and the Thruster also give her the dash, the wall cling and the second jump, the
  lantern widens what she sees in unlit rooms and the Ceramic Coat stops acid hurting. The first lift of every level
  asks for nothing, so the core can be reached on the first run; tools open other ways to it, and the secrets.
  A vault whose tool she already has holds a cell of charge instead.
- **Credits are for the run.** Caches, chests, drops and every warden and guard pay credits; the stall in each relay
  sells plating (one more health for this run: 120, 200, 320, 480).
- **The core** is in the last room of the Proving Stack, shielded while its two guards stand. Then it takes ten
  blows. The charge she holds is banked, the next level of overclock opens at its uplink (up to four: each makes
  everything 30% tougher and worth 25% more charge), and the next run begins.
- What she kills stays dead for the rest of the run. The run is saved each time she enters a relay or rests at a
  dock, in the browser's local storage, and picks up there if the page is closed; `erase everything` above the
  picture wipes the run and all that was kept.
- The story is one line for each place, on the card that names it when she arrives.

Nothing on screen points the way. The direction is in the levels: a room is entered at one end and left at the
other, a level runs one way from its relay to its gatehouse, and the map (M) shows only the rooms she has been in
this run.

`?free` (or a room in the address, `#R57`) is the walk-anywhere mode with everything owned, nothing sealed and
nothing saved: N steps to the next room and the chips above the picture jump to a place. `?w=2` picks the world.
The test scripts use both.

## Proving it can be played

The kit proves each room only from gate to gate. It does not prove the dead-end rooms, the pits, or where a run
begins. So the game has a QA bot of its own (`tools/qa`). It plays each room with the game's own hero code
(`src/hero.js`), room rules (`src/room.js`) and exit rule, using only plain inputs: runs, jumps of three lengths
steered in the air, a jump off the lip, dashes, the slide, the second jump, wall kicks. It ignores the grapple and
the enemies. It proves three things about a world:

| Proof | What the bot does | What must hold |
|---|---|---|
| `first` | starts a run with nothing, respects every seal, takes each tool it can touch and goes on until nothing changes | the core is reached, and in the end every room is |
| `bare` | plays every level with no tool at all, the lifts taken as open | every room that is not behind a sealed branch is reached: a run that takes any lift with any tools is never stopped by a jump |
| `all` | plays every room holding every tool | every room is reached |

```bash
node tools/qa/walk.mjs
```

prints the three, with everything open by the rules that she cannot get to (`stuck`) and every place she can get
into and not out of (`traps`), and writes `qa-report.json` beside the world. It exits 1 if anything is wrong.
`node tools/qa/walk.mjs R28 dash` plays one room with some tools.

```bash
node tools/qa/repair.mjs
```

mends what the bot finds: for each stuck goal or trap it plans thin ledges (or, under low ceilings, opens a few
cells of rock; or, at a spike pit too wide to cross, fills the pit in a cell or two from one end), keeps a change
only if the bot then gets further and nothing it could do before is lost, and writes the result to the world's
`ledges.json`. A room it still cannot pass is cut again by the room builder from another seed (`recut.json`). `tools/pack-world.js` applies those to the room (only while the
room is the one they were proved on) so the kit's room files stay as generated. It ends with `PROVEN` or `NOT
PROVEN`; a world that is not proven is not shipped.

Today, for the three worlds that ship:

| World | Seed | `first` | `bare` | `all` | What the bot mended |
|---|---|---|---|---|---|
| 1 | 99 | 143 of 143 rooms, the core, all 8 tools | 130 of 143 (13 behind seals) | 143 of 143 | 10 ledges in 9 rooms |
| 2 | 35 | 143 of 143 rooms, the core, all 8 tools | 129 of 143 (14 behind seals) | 143 of 143 | 4 ledges in 4 rooms |
| 3 | 211 | 143 of 143 rooms, the core, all 8 tools | 132 of 143 (11 behind seals) | 143 of 143 | 11 ledges, 1 cell of rock opened in 11 rooms; R107 cut again |

Nothing is stuck and nothing is a trap in any of them.

To see a whole run played by the real game in a browser (needs Playwright, and the game served by
`npx vite preview`):

```bash
node tools/qa/route.mjs core
```

```bash
node tools/qa/replay.cjs "http://localhost:4173/?foe=none&w=1" world/qa-route.json
```

The first writes the inputs of every tick from the first relay to the core with nothing in hand (`route.mjs dash`
goes to a tool's vault instead), the second feeds them to the game with the enemies switched off and then swings at
the core until the run is won. Between moves the replay sets her on the exact spot of the tile the bot planned from, and fails if a move begins
on any other tile. In each of the three worlds the way down is 39 rooms and a little over four minutes of play
(13,561, 13,034 and 12,512 ticks), every replay ends with the core broken, and she was never set down more than a
tile from where she stood (0.93, 0.83, 0.83). The game also has a way out of anything the bot missed: R puts her back on
the last safe ground.

All three tools take `--world N` (or `HC_WORLD=N` in the environment).

## In the game

![Twelve of the thirteen places](docs/world-places.jpg)

Each world is 143 rooms in twelve levels, drawn from their tile grids in one style and joined through their gates
and lifts. The style is the one of the approved painting of R2: dark rock outside, a crust of chunky blocks with a
lit rim along every edge, flat haze inside with faint silhouettes, and a little furniture (lamps, brackets, chains,
cables, plates at the gates).

Each place has its own colours, furniture and weather, set in one table (`src/world/biomes.js`), so one glance says
where you are. The relays wear the colours of Relay Town.

| Depth | Place | Rooms | Enemies | Tool in its vault | Lifts down to | Signature | What marks it |
|---|---|---|---|---|---|---|---|
| 0 | The Intake | 3 | 7 | | Trunkways | steel grey | louvre banks, white work lamps, rain |
| 1 | Trunkways | 16 | 45 | Burst | Fiberwood, Saltworks (Burst), Driftyard (Rail Shunt) | blue | truss viaducts, blue tube lights, signals |
| 2 | Fiberwood | 13 | 47 | Fibre Lantern | The Galleria, Coldsink (Mag-Grip) | green | glowing fibre strands, moss on every top, spores |
| 2 | Saltworks | 13 | 45 | Mag-Grip | Chargeworks, Coldsink | bone white | salt on every top, icicles, battery racks |
| 2 | Driftyard | 12 | 37 | | Chargeworks, The Galleria | tan | scrap heaps, hooks and chains, bale walls |
| 3 | The Galleria | 13 | 69 | Rail Shunt | Furnace Rim, Blackout (Fibre Lantern) | hot pink | neon tubes, kiosks, shopfront floors |
| 3 | Coldsink | 13 | 43 | Thruster | Blackout, Furnace Rim | cyan | frost, pipes, coolant that lights the room |
| 3 | Chargeworks | 13 | 45 | Pile Driver | Furnace Rim, Blackout (Fibre Lantern) | yellow | crystals, capacitor banks, sparks |
| 4 | Furnace Rim | 13 | 56 | Ceramic Coat | Null Core | orange | glowing vents, molten pools, chimney stacks |
| 4 | Blackout | 13 | 53 | Phase Shift | Null Core | violet | dark away from her; unlit rooms are black beyond her light |
| 5 | Null Core | 10 | 58 | | Proving Stack | periwinkle | clean blocks, monoliths, nothing else |
| 6 | Proving Stack | 11 | 48 | | (the core) | red | hazard stripes, striped posts, steel plate |

The room and enemy counts are world 1's; the other worlds have the same levels, rolled from another seed. A lift
with a tool in brackets is sealed until she holds that tool.

Coming into a level shows its name, its depth and its line of story; the corner always names the place, the room
and what kind of room it is (relay, gatehouse, vault, side room). Every gate has a plate naming where it leads, and
a lift is a cage in the colour of the place it goes to, barred while it will not open. Walk out through a gate to
change room, press down at a door or a lift. M shows the map.

**Enemies.** There is something to fight from the first room on. `tools/pack-world.js` lays enemies along the way
through every room that is not a relay or a side room: the first 9 to 12 tiles in, then one every 8 to 18 tiles
(closer together the deeper the level), in pairs from depth 2 on, at least 5 apart and off the gates. World 1 has
553 of them in its 119 fought rooms (4.6 a room, no room without) and 20 wardens and guards. Each spot is marked
with what it is (a long run, a perch, a shaft, open air, over a pit) and the game picks a kind from the place's
list that suits it: chargers on runs, turrets on perches, fliers in the open. `LEND` in `src/enemies.js` lends a
place a few kinds from its neighbours where its own list is thin (the Intake's own list was one flying swarm, which
left its floors empty). A warden or guard is one of the place's tougher walking kinds at one and a half times the
size and three times the health, with a ring under it and a health bar over it; it does not stagger. Health grows
with depth (an eighth more for each level down) and with overclock.

All forty enemies of `design/enemies.md` are in the game. E1 to E20 have painted sheets.
E21 to E40 have only their concept still, so `tools/enemy/prep.py` makes each a stand-in sheet from it: the eight
frames its card asks for, bent out of the one picture (a stride that opens and shuts, a wave down a tail, a wing
beat, a squash, a lean, a flash), marked `standin` in the manifest. A painted sheet saved under the same name
replaces the stand-in the next time the prep runs. Each type has one behaviour in
`src/enemies.js` (walker, climber, floater, swooper, air shooter, chaser, lunger, ground shooter, ambusher, hopper,
turret, shielded, exploder, splitter, spawner, swarm, lobber, teleporter, bounce target, dormant brute), and every
attack starts with a warning pose. An enemy, a shot or spikes take one health and she cannot be hurt again for
1.3 s. Add `?foe=gutter_maw` (any file name in `public/enemies/`) to the address to fill the rooms with
one kind and look at it, or `?foe=none` to empty them. To add a painted sheet: save it as
`art/enemies/sol/<name>.png`, run `python3 -I tools/enemy/prep.py --sheet`, and it appears in the places its card
names.

`tools/pack-world.js` also keeps a short leash on the builder's rooms as it packs them (the room files stay as
built):

- Spikes hanging in mid-air are taken out, and air that no gate reaches is filled with rock. A gate the builder
  walled off from its room gets a way cut through, and a thing it set inside rock or over a pit is moved to the
  nearest standing place. A tool and the core are stood in the middle of a clear stretch of floor.
- Every dead end has a reason. A branch off the way through a room that holds nothing is filled with rock, as
  long as the kit's movement proof still passes on the room afterwards (what was decided is kept in the world's
  `trims.json` so packing stays quick). The deepest empty branch in a room is kept and ends in a gold cache (a
  chest past 45 tiles), and a one-gate room with nothing else in it ends in a chest.
- A relay is furnished: its dock, its stall, and in the first relay the five uplinks, spread along the floor clear
  of the doors.
- Grapple points sit only where they do a job: over the middle of a gap of 5 to 13 tiles, or over the lip of a wall
  6 to 11 tiles tall, near the way and at least 12 apart.

Gold caches (three blows), chests (one), loose pickups and what enemies drop are credits; shards restore health or
the gun, and a cell is 20 charge (`src/loot.js`).

`M` turns the map over: first the caves around her as they are carved, with a mark for what each dead end holds
(white a dock, blue someone to talk to or buy from, gold a cache or chest, pink a find), then the rooms she has
seen this run as boxes, then away.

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

What is not there yet:

- **Bosses.** A warden, a vault guard and the core's guards are ordinary enemies made big and tough. They hold the
  place a designed boss will take; none has a pattern, an arena or a picture of its own yet.
- **Balance.** The prices, the health and the pacing are first numbers. The bot proves every world can be walked;
  nobody has yet played a run against the enemies from top to bottom, so how hard it is has not been judged.
- **Weapons and builds.** A run changes her by plating only. There is nothing to find that changes how she fights.
- **Story** is one line for each place. Sound: none.
- Three of the eight tools only open what they seal (the Rail Shunt, the Pile Driver, Phase Shift), and two do one
  small thing more (the lantern, the coat).
- Enemies 21 to 40 are stand-ins made from their concept stills until their sheets are painted, and grapple anchors
  are hung by a rule, not by hand.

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

## The descent

![Every room's grid](docs/world-rooms.png)

143 rooms in twelve levels at seven depths, 12 of them side rooms behind doors. The picture is world 1.

The first two worlds of this project were one connected map opened by abilities: finding the next ability was the
whole goal, and a death cost a walk back. The game is now a run, and the world is built for it by `tools/lines.js`.
It puts the direction into the levels instead of onto the screen: there is no trail, marker or arrow.

- **The levels and how they join are set by hand**, in `design/biomes.json`: the depth of each place, the places
  its lifts go down to (`lifts`) and the tool that seals a lift (`needs`), the tool kept in its vault (`tool`), the
  way its run heads (`heading`), whether it runs down, up or level (`slope`, `steep`), how often it turns round
  (`turn`), how many rooms its run has (`line`) and how many hang off it (`branches`), and whether its rooms are
  tight or grand (`feel`). The generator only fills that plan in, from a seed.
- **A level is a line.** A relay, then a run of four to six rooms heading one way and stepping down as it goes;
  the last of them is the gatehouse with the lifts. So in any room of a run there is one way that is on and one that is back.
- **Rooms are passages.** A run room is 45 to 80 tiles long and 20 to 30 high: two or three screens along, a little
  over one screen high, with the way in at one end and the way on at the other, and at most three or four ways out.
  The median room is 55 by 20 tiles.
- **Exploring hangs off the line.** Each level below the Intake has four to seven rooms in short dead-end branches,
  each ending in something: a chest, a shard that mends her or fills the gun, a cell of charge. One branch of a
  level is its vault. Eight branches (one for each tool) are sealed until she holds the tool, and end in a cell.
  Most levels have one side room behind a door.
- **Lifts are doors, not gates.** A lift in a gatehouse and the door she steps out of in the next relay are a
  one-way pair, so no level has to touch another, and the levels are set out on the map in rows by depth.
- **The way to the core never needs a tool.** `gen-world.js` checks the plan and each world as a graph: the first
  lift of every level is open, a run with nothing can go from the first relay to the core, every level can be gone
  through with no tool once she is in it (all but its sealed branch), and with every tool every room is reached.

**Several worlds.** `seeds` in `design/biomes.json` is a list, and each seed is a world: the same levels and lifts,
with every room rolled again. World 1 lives in `world/`, world N in `world/wN/`, and each is packed as
`public/world/pack-N.json`. The game reads `public/world/index.json` and deals a new run a world other than the
last one. Three worlds are built and proven, from seeds 99, 35, 211.

### Room grids

Every room is cut by the kit's room builder and proven by its movement search: each pair of open gates must connect
with the base moves (every room is built for a hero with no tool, since a first run has none), and each locked gate
must need its tool. The grids are blockouts: the collision the game runs on and the shapes a room's look is built
over.

- A room takes its seeds from its own number, so rebuilding one room never changes another. A room the first 40
  seeds do not solve gets more rounds, and after those is built without its lock geometry (the seal stays, as a
  plain gate). In world 1, R15, R52, R58, R75 and R76 needed more than 40, and R76 never passed the kit's proof;
  the game's own bot crosses it every way with nothing, and that is the proof that counts here.
- A room the QA bot can neither pass nor mend is cut again from another seed: `repair.mjs` counts it up in the
  world's `recut.json`, `gen-rooms.js` reads that, and only that room changes.
- The proof is run with the roof closed. The kit's search treats everything above a room as open air, so once the
  hero can leave through one top gate the search can walk along the roof to any other top gate; in the game a top
  gate leads to the next room. `gen-rooms.js` proves a copy of the room with spikes laid over the roof, and only
  that result counts.
- Relays and side rooms are built with no enemies in them.
- The street look test (`#street`) was fitted to four rooms of the first world. Their grids are kept for it in
  `src/rooms/grids/`.
- Lock geometry is the kit's: a spike pit for Burst, a grip shaft for Mag-Grip, a firewall barrier for Phase Shift,
  a grate for the Pile Driver. Where a gate's position leaves no room for the real thing the kit stands a plain
  barrier in (`"lockAs": "key"` or `"gate"` on the gate): in world 1 that is the sealed branches of the Thruster, the
  Rail Shunt and the Ceramic Coat. A sealed lift is a barred door, and a light lock has no geometry at all.

## Rebuilding a world

The layout is generated by `tools/lines.js`. The rooms are cut and proven by the interconnected-metroidvania-kit
skill, which is not part of this repository. The tools look for it under `~/.claude/plugins`; set `METROIDVANIA_KIT`
to the skill folder to point somewhere else. Node 18 or later, no other dependencies. Every tool works on world 1
unless it is given `--world N` (or `HC_WORLD=N` is set).

```bash
node tools/gen-world.js
```

```bash
node tools/gen-rooms.js --stale
```

```bash
node tools/qa/repair.mjs
```

```bash
node tools/map-svg.js
```

```bash
node tools/map-rooms.js
```

- `gen-world.js` rebuilds the world's `world.json` from the plan and its seed with `tools/lines.js`. `--search 400`
  tries seeds 1 to 400, lists the best, and writes the top one into `seeds`; `--seed N` builds one seed and reports
  any check it fails. A layout is scored on how few rooms it falls short of the plan and how wide its map comes out.
  Any change to the generator changes what a seed gives, so search again after one.
- What a dead end holds is decided by rule (`gen-world.js`): a sealed branch ends in a cell of charge, the vault in
  its tool, and the others take turns at a health shard, a chest, an energy shard, a chest, a health shard, a cell.
- `gen-rooms.js` builds room grids into the world's `rooms/`. With no switch it builds rooms that have no file;
  `--stale` also rebuilds rooms whose size, gates or locks changed in the world; `--all` rebuilds everything
  (about a minute on four cores); `--only R9,R53` rebuilds the rooms named; `--check` builds nothing and lists
  missing, stale and failed rooms.
- `qa/repair.mjs` packs the rooms for the game (`pack-world.js`), plays the result, mends or re-cuts what the bot
  cannot pass, and packs again until the world is proven (see Proving it can be played). `pack-world.js` alone
  packs once; it also rewrites `public/world/index.json` from the packs that are there.
- `map-svg.js` redraws the map, and `map-rooms.js` the picture of every room's grid.

A new world is one more seed: add it to `seeds`, then run the same five with `--world N`. Ship it only if
`repair.mjs` ends with `PROVEN`; otherwise delete its `public/world/pack-N.json` and pack any world again to
refresh the index.

To compare the rooms with the kit's measured numbers (sizes, floor runs, rises, gaps, platforms, gate sides), run the
kit's own `scripts/check.js` on the `world` folder. The rooms are smaller than the measured ones on purpose (median
55 by 20 tiles against 82 by 50) and nearly all of one passage, and they hold far more enemies than the measured
game does (about 1.7 for each screen of room against 0.27): this is a game about the fight on the way down, not
about a quiet map.

In `world.json`, `biome` on a room is the kit's name for the biome role (the kit's room builder needs it), `zone`
is the place whose look the room wears (a relay wears Relay Town's) and `place` the level it belongs to. A gate
with `lift` is a lift to that place and one with `arrival` is the far end of one; a gate with `secret` is the seal
on a branch. `lines` lists each level's run of rooms in order, `spurs` its branches, `lifts` and `relays` the
lifts and each level's relay. In a room file, `grid` is the tile rows from the top down (`#` rock, `.` open,
`p` platform, `^` spikes, `~` pool, `T` barrier, `S` firewall, `D` grate, `B` breakable, `N` rock that cannot be
gripped, `C` collapsing floor), and positions elsewhere count tiles from the bottom left.

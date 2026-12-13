# Biome plan

> **The tiers below are the first plan and no longer hold.** The game is now a run downward (see the README): the
> places are levels at a depth, joined by lifts, and the abilities are tools kept in vaults that open sealed lifts
> and branches on later runs. `design/biomes.json` is the plan the worlds are built from: depths, lifts, which tool
> seals what, and the seeds. What this file still decides is each place's look, hazards and enemy ideas; its room
> counts, tier table and unlock order are history.

Twelve biomes and a one-room intro, in five tiers. Each tier after the first is opened by one movement ability,
found at the deepest dead end of the tier before it.

`tools/gen-world.js` reads `design/biomes.json` to build `world/world.json`.
`design/locations.md` describes each biome as a place: what it is, what is in it, what its rooms are built from.

**Where the numbers come from.** Room sizes, enemy density, enemy HP and the share of unlit rooms are the measured
values for the matching biome role in the interconnected-metroidvania-kit (the "kit role" column).
Names, themes, hazards and enemy ideas are ours and are a first draft.

**Setting (working draft).** A data-city built downward. Its top districts stand in the open under a sky that never
stops raining; below them the city was bored into bedrock and sealed. Its governing machine has gone silent and each
district still runs its last routine. The hero is a small courier unit that drops in through the air intake and works
downward. Relay Town sits at the top in the rain; the dead core and the sealed test range sit dry at the bottom.

## Tiers

| Tier | Opens with | Biome | Role | Kit role | Rooms | Median room (tiles) | Enemies per screen | Enemy HP (median) | Unlit rooms |
|---|---|---|---|---|---|---|---|---|---|
| 0 | start | The Intake | intro | tutorial-pass | 1 | 200 x 80 | 0.21 | 8 | 0% |
| 0 | start | Relay Town | town | surface-town | 3 | 70 x 40 | 0 | none | 0% |
| 0 | start | Trunkways | hub | hub-caverns | 26 | 60 x 30 | 0.23 | 15 | 2% |
| 1 | Burst | Fiberwood | first ring | overgrown-garden | 17 | 82 x 37 | 0.61 | 10 | 9% |
| 1 | Burst | Saltworks | first ring | fungal-caves | 14 | 70 x 55 | 0.62 | 15 | 0% |
| 1 | Burst | Driftyard | swarm | mist-canyon | 7 | 75 x 42 | 1.84 | 1 | 0% |
| 2 | Mag-Grip | The Galleria | second ring | rain-city | 19 | 80 x 65 | 0.34 | 20 | 0% |
| 2 | Mag-Grip | Coldsink | second ring | flooded-sewers | 9 | 125 x 48 | 0.48 | 13 | 59% |
| 2 | Mag-Grip | Chargeworks | second ring | crystal-mines | 14 | 75 x 45 | 0.27 | 25 | 11% |
| 3 | Thruster | Blackout | dark | dark-nest | 15 | 85 x 60 | 0.27 | 20 | 72% |
| 3 | Thruster | Furnace Rim | vertical | ash-edge | 11 | 90 x 43 | 0.39 | 40 | 5% |
| 4 | Phase Shift | Null Core | deep | abyss | 8 | 160 x 70 | 0 | none | 31% |
| 4 | Phase Shift | Proving Stack | gauntlet | trap-palace | 9 | 175 x 140 | 0.06 | 10 | 0% |

One screen is 29.2 x 16.6 tiles, so the hub's median room is about 2 x 2 screens and a Proving Stack room is about 6 x 8.
The room counts are for a 150-room world; 35 small side rooms behind doors (shops, map sellers, stashes) come on top.

## Abilities

| Name | Kit key | What it does | Lock it opens | Found in (seed 94) |
|---|---|---|---|---|
| Burst | dash | short air dash | hazard pit 11 tiles wide | Trunkways, R28 |
| Mag-Grip | wall | cling to and kick off steel walls | shaft 4 wide and 8 or more tall with no ledges | Fiberwood, R45 |
| Thruster | doublejump | second jump in the air | shaft whose walls cannot be gripped, rise 6 to 10 | Chargeworks, R109 |
| Phase Shift | shadowdash | dash that passes through firewall barriers | firewall barrier across a passage | Blackout, R121 |
| Fibre Lantern | light | lights unlit rooms | the way into an unlit branch; nothing bars it, the rooms behind are blind without it | Fiberwood, R46 |
| Pile Driver | dive | downward slam | floor grates | Chargeworks, R107 |
| Rail Shunt | longdash | charged dash with no distance limit | pit 15 tiles wide | The Galleria, R85 |
| Ceramic Coat | swim | survive coolant and electrolyte | pool 14 wide under a low ceiling | Furnace Rim, R135 |

The first four are the ladder: each opens a tier. The last four are side abilities that open secrets and shortcuts.
Mag-Grip only holds on steel, which gives the game its reason for walls that cannot be climbed: glass, ceramic and salt.

## Secret branches

Dead-end branches locked by an ability found later or somewhere else, so each biome gives a reason to come back.
The list is `secrets` in `design/overlay.json` (18 gates) plus two the generator made. No side ability stands on the
way to any other ability, so none of them can block the ladder.

| Biome | Locked branch | Needs |
|---|---|---|
| Trunkways | R19, a health shard under the western junction | Pile Driver |
| Fiberwood | R37 | Rail Shunt |
| Fiberwood | R40, R41 and a stash | Phase Shift |
| Saltworks | R59, a chest under the big sump hall | Pile Driver |
| Saltworks | R51 and its two shops, up a shaft | Mag-Grip |
| Saltworks | R56, a health shard past an electrolyte pool | Ceramic Coat |
| The Galleria | R71, a charm | Rail Shunt |
| The Galleria | R77, a charm | Phase Shift |
| The Galleria | R81 | Ceramic Coat |
| Coldsink | R92, R94 and their side room, past a coolant pool | Ceramic Coat |
| Coldsink | R91 and its dock; R95 and its map seller | Fibre Lantern |
| Blackout | R122 to R124, a chest at the end | Fibre Lantern |
| Blackout | R114 | Ceramic Coat |
| Null Core | R138 | Ceramic Coat |
| Null Core | R140 | Pile Driver |
| Proving Stack | the whole stack, from its only entrance | Rail Shunt |
| Proving Stack | everything below the first room | Pile Driver |
| Proving Stack | the last three rooms; R151 | Ceramic Coat; Rail Shunt |

## Trunk lines

The hub borders three biomes. Five transit lines join it to five more: each runs from the concourse (R4, the long
hall between Relay Town and the hub's first junction, with a dock) to one station.

| Line | To | Station |
|---|---|---|
| 1 | Saltworks | R53, between the dock room and the upper works |
| 2 | Coldsink | R93, at the gate to Blackout |
| 3 | Chargeworks | R105, the dock three rooms before Thruster |
| 4 | Furnace Rim | R131, mid-biome |
| 5 | Null Core | R141, next to the room that leads into the Proving Stack |

A line's concourse door stays sealed until the line is opened from its station. After that it runs both ways. The
ticker in R12 ("TRUNK 4 SEALED") is this.

## Words

| Kit term | In this game |
|---|---|
| bench | dock: a charging dock that saves and refills health |
| currency, currency rock | scrap, scrap heap |
| energy, energy totem | charge, capacitor post |
| spikes | bare bus bars, salt crystal, saw teeth |
| acid, water | coolant, electrolyte, resin |
| shadow barrier | firewall barrier |
| toll gate | turnstile that takes scrap |

## Biome notes

### Tier 0: open from the start

**The Intake.** The air intake the hero drops into: one long room, seven screens wide. Teaches run, jump and strike.
Hazard: slow fan blades. Enemies: a few weak crawlers.

**Relay Town.** A salvager settlement built around the last working relay mast. No enemies. Shops, the first dock,
and the people who send the hero down.

**Trunkways.** Elevated transit decks, cable trunks and service crawlways hung around and under the town, open to the rain. Small rooms, many doors, few enemies.
Hazard: bare bus bars. Enemies: maintenance units that ignore the hero until disturbed (walkers, crawlers).
Burst is at its far end. Its first hall is the trunk concourse: five sealed platform doors, passed on the way in.

### Tier 1: needs Burst

**Fiberwood.** Optical fibre grown wild into a glowing thicket. Wide rooms. Hazards: resin pools (1.4 per room) and
snare coils that snap shut. Enemies: many and weak (hoppers, flyers that hide in the strands).
Holds Mag-Grip and the Fibre Lantern.

**Saltworks.** A battery farm crusted in electrolyte salt. Hazards: electrolyte sumps (2.2 per room, the most of
any biome here) and crystal spikes. Enemies: crawlers on walls and ceilings, shooters that lob brine.

**Driftyard.** A scrap canyon in static haze. The swarm biome: 1.8 enemies per screen and each one dies in a single
hit. Enemies: clouds of micro-drones. A good place to learn the downward strike bounce.

### Tier 2: needs Mag-Grip

**The Galleria.** Stacked shopping arcades of glass and dead signage. Tall rooms with lifts, call buttons and
turnstiles (0.4 per room). Hazards: security shutters and sentries that drop from the ceiling.
Enemies: security units (chargers, shooters). The most arenas of any biome here. Holds the Rail Shunt.

**Coldsink.** Flooded coolant pump halls, long and low, 59% unlit. Hazard: coolant, lethal until the Ceramic Coat.
Enemies: ambushers that rise from the floor and drop from pipes.

**Chargeworks.** Capacitor banks and bus bars. Hazard: electrodes that arc on a timer (the most spike hazards of any
biome here), with switches that reroute power. Enemies: tough climbers and walkers. Holds Thruster and the Pile Driver.

### Tier 3: needs Thruster

**Blackout.** A district cut from the grid: 72% unlit, with floor panels that give way (0.9 per room).
Enemies: units that wait in the dark and wake when the hero passes. Holds Phase Shift.

**Furnace Rim.** Smelters along the outer wall. Tall shafts and the toughest regular enemies (HP 40).
Hazards: slag, falling debris, and floor grates to break with the Pile Driver (0.8 per room). Holds the Ceramic Coat.

### Tier 4: needs Phase Shift

**Null Core.** The silent core halls. Huge rooms, no enemies, firewall barriers (2 per room), a third unlit.
The quiet before the end.

**Proving Stack.** A sealed test range under the core. The gauntlet: rooms six screens wide and eight tall, almost no
enemies, all saws, crushers and laser grids. Needs every ability: the Rail Shunt to get in, the Pile Driver to go
below the first room, the Ceramic Coat for the last three.

## Look

One look carries the whole game: a very dark base, sodium-amber light, red for warnings, and one neon accent that
changes with the biome (the colour column below; it is also the biome's colour on the map). What changes with depth is
the weather. The top of the world is open-air and soaked; the further down, the drier and more enclosed.

| Biome | Sky | Wet floors | Accent |
|---|---|---|---|
| The Intake | open, raining | 1.0 | `#8d99ae` |
| Relay Town | open, raining | 1.0 | `#f2c14e` |
| Trunkways | open, raining | 1.0 | `#5b8def` |
| Fiberwood | roofed, leaking | 0.7 | `#3ddc97` |
| Saltworks | sealed | 0.1 | `#e8e4c9` |
| Driftyard | open, mist | 0.6 | `#b08968` |
| The Galleria | roofed, leaking | 0.8 | `#ff5fa2` |
| Coldsink | sealed, flooded | 1.0 | `#35c9d6` |
| Chargeworks | sealed | 0.1 | `#ffe14d` |
| Blackout | sealed | 0.3 | `#7b61c9` |
| Furnace Rim | sealed | 0.0 | `#ff7a3d` |
| Null Core | sealed | 0.0 | `#aab4ff` |
| Proving Stack | sealed | 0.0 | `#ff4d4d` |

`sky` and `wet` are stored per biome in `design/biomes.json`. In the look test, rain falls only under an open sky and
the mirror-wet road appears where `wet` is 0.5 or more. The sky and wet values are a first draft.

How a room is built up, back to front (see the look test, `README.md`):

1. sky and two rigid city bands at depths 60 and 28 tiles behind the play plane, each one painting;
2. the street wall 8 tiles back: building fronts standing at the same ground level as the room's main floor, so the
   floor reads as a street and not as a roof;
3. the ground between the street wall and the hero (pavement, kerb, far lane) and the structure the hero stands on,
   painted to the collision grid;
4. props standing on that ground, then the hero;
5. the same ground running on to the bottom of the frame, with road paint laid at its real depth;
6. a foreground stack in front of the play plane, running right up to the camera: each layer darker than the one
   behind it, and the nearest a pure silhouette. No foreground piece shows its loose end: it rises from below the
   frame or hangs from above it;
7. rain, glow and the wet reflections on the road.

The game is drawn at 640 x 360 and scaled up with hard pixels. Paintings are made large and smooth, then redrawn on
that pixel grid with one palette per room.

## Each biome still needs

- 4 to 8 enemy types, built from the kit's eight behaviours (walker, crawler, climber, flyer, charger, shooter, jumper, burrower);
- a boss or mini-boss for the room that holds its ability;
- a map seller near its entrance (the generator scatters them; they are not yet tied to entrances);
- art direction: a palette, a tileset and decoration at depth.

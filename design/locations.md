# Locations

What each place in the world is, what is in it, and how it looks. A first draft to mark up: the counts come from
the generated world (`world/world.json`, seed 94) and are fixed until the world is rebuilt; the descriptions and
looks are proposals.

The map is `world/map.svg`. The plan the generator reads is `design/biomes.md`.

## Why this page exists

The first painted room looked wrong because nobody had said what the place was. The generator cuts every room the
same way: solid mass, halls carved through it, shafts, ledges. Painted as bare slabs, that is a cave wearing a
city's colours, and a street with blocks hanging over it could never exist.

So every location below answers the same four questions before anything is painted:

1. **What is the solid?** Every block is a named thing: a building, a deck, a tank, a machine.
2. **What is a shaft?** Air cut into a block shows the inside of that block (a back wall). Sky shows only where the
   place is truly open.
3. **What is a ledge?** Anything the hero stands on is fixed to something: a balcony, a pipe, a crane hook.
4. **What holds it up?** Decks stand on columns, blocks stand on the ground or hang from something you can see.

## The city

A data-city sunk into a pit in bedrock. The top stands open under rain that never stops; each level down is drier
and more closed in. The machine that ran it has gone silent and every district still runs its last routine.
The hero is a small courier unit that drops in through the air intake.

Each district did one job for the machine, and that job is what the place looks like:

| Level | Location | Its job | Sky | Rooms | Docks | Opens with |
|---|---|---|---|---|---|---|
| top | Driftyard | scrap tip | open, haze | 7 + 4 side | 1 | Burst |
| top | Trunkways | transit between districts | open, rain | 26 + 5 side | 4 | start |
| top | Relay Town | the signal mast, and the people | open, rain | 3 | 0 | start |
| top | The Intake | air in | open at the mouth | 1 | 1 | start |
| upper | Fiberwood | data lines | glass roof, leaking | 17 + 4 side | 4 | Burst |
| upper | Saltworks | power storage | sealed | 14 + 5 side | 2 | Burst |
| middle | The Galleria | shops, the public floor | glass roof, leaking | 19 + 8 side | 4 | Mag-Grip |
| middle | Coldsink | cooling | sealed, flooded | 9 + 3 side | 2 | Mag-Grip |
| middle | Chargeworks | power distribution | sealed | 14 + 6 side | 4 | Mag-Grip |
| lower | Blackout | housing, cut from the grid | sealed, unlit | 15 | 1 | Thruster |
| lower | Furnace Rim | smelters on the pit wall | sealed | 11 | 0 | Thruster |
| bottom | Null Core | the machine itself | sealed | 8 | 1 | Phase Shift |
| bottom | Proving Stack | the test range | sealed | 9 | 1 | Phase Shift, Rail Shunt |

A dock is a save point. Side rooms are the small rooms behind doors: shops, map sellers, stashes, people.

## What the generator's shapes are, place by place

| Location | Solid mass is | A shaft is | A ledge is | Behind the air |
|---|---|---|---|---|
| The Intake | duct floor, filter racks, fan housings | a riser duct | a catwalk, a louvre blade | the duct's far wall, slits of daylight |
| Relay Town | stacked container homes, roof slabs | a stair gap between homes | an awning, a balcony, a tank top | more shanty, the mast |
| Trunkways | street decks, buildings, viaducts, station blocks | a lightwell, a stair hall, a lift shaft | a fire escape, a cable tray, a canopy | outside: the street wall and the city. Inside a building: its back wall |
| Fiberwood | rack rows, cable root masses, splice vaults | a riser full of hanging fibre | a cable tray, a bough of bundled cable | deeper thicket, glass roof ribs |
| Saltworks | battery cell stacks, tank walls, salt crust | a gap between cell stacks | a salt shelf, a bus-bar bridge | cell rows running back, pipes |
| Driftyard | walls of baled scrap, stacked car hulks | a gap between stacks | a crane hook load, a car roof | haze, cranes, heaps |
| The Galleria | shop floors: slab, shopfront, slab | a lift shaft, an escalator well | a balcony, a sign gantry | the far side of the atrium: more shop floors |
| Coldsink | concrete plinths, pipe banks, tank walls | a pump well, a valve chamber | a pipe, a walkway grating | vault bays, pipe runs |
| Chargeworks | switchgear blocks, capacitor casings | a cable riser | an insulator shelf, a bus-bar bridge | rows of capacitors in cages |
| Blackout | apartment floors: slab, flats, slab | a stairwell, a lightwell | a balcony, a walkway between blocks | dark facades, dead windows |
| Furnace Rim | furnace bodies, flues, the bedrock wall | a flue, a charging shaft | a crane ladle, a gantry | furnace mouths, raw rock |
| Null Core | black server monoliths | a gap between monoliths | a floor plate on a single post | more monoliths going back into dark |
| Proving Stack | numbered test modules, machine housings | a test shaft | a moving platform on rails | observation galleries, dark glass |

## The locations

Each card: what it is, what is in it, what it throws at the hero, the look.
Colours are the accent neon for the place; the base everywhere is very dark, with sodium-amber light and red for
warnings.

### The Intake (start) · `#8d99ae`

**What it is.** The city's main air intake: a duct as wide as a street, open to the rain at its mouth.
The hero falls in here.

**In it.** One room, R0, seven screens wide and five tall. One dock. Two ways up into Relay Town.
One way down into Saltworks, which needs Burst.

**Throws at you.** Slow fan blades. A few weak crawlers. It teaches run, jump and strike.

**Look.** Galvanised panels with riveted seams. Louvre banks as tall as buildings. Fan rings ten tiles across.
Filter cassettes in racks. Cold daylight comes through the slats in bars, with rain blowing in sideways; amber
service lamps; one red beacon on each fan. No signs, no neon, no shops.
**Landmark:** the great fan seen end-on, dead, one blade missing.

### Relay Town · `#f2c14e`

**What it is.** A salvager settlement on the rooftops around the last working relay mast. The only place where
people live in the open.

**In it.** Three rooms (R1 to R3). No enemies. One lift. The door west into the trunk concourse.
*Missing from the generated world: it has no dock and no shop rooms yet. The plan says it should hold the first
dock, the shops and the people who send the hero down. They need placing by hand.*

**Throws at you.** Nothing.

**Look.** Container homes stacked three high, tarps, water tanks, washing lines, antennas. Warm lit windows and
string lights, so it is the brightest and warmest place in the game. Rain on tin roofs.
**Landmark:** the relay mast with its red lights, in view from all three rooms.

### Trunkways (the hub) · `#5b8def`

**What it is.** The transit level that joined the districts: streets on raised decks, sealed viaducts on steel
columns, the flanks of buildings with shop arcades, station blocks, and cable trunks along every deck edge.
The trains are stopped and the line doors are shut.

**In it.** 26 rooms and 5 side rooms, most about two and a half screens wide and two tall: small rooms and many doors.
Four docks (R4, R8, R10, R25). One shop, one person, three stashes. Six one-way shortcuts, the most of any place.
**Burst** is at its far north-west end (R28). A health shard under the western junction (R19) needs the Pile Driver.
The **concourse** (R4) is its first hall, next to Relay Town: five sealed platform doors, one for each trunk line.
Doors on to Fiberwood (two, below R12) and the Driftyard (three, at the top), all needing Burst.

**Throws at you.** Bare bus bars. Maintenance units that ignore the hero until disturbed. Two turnstiles.

**Look.** Open to the rain, wet streets that mirror the lights. Sodium street lamps, blue line signs, a red
ticker. Building fronts have windows, doors, shutters and awnings; inside a building the hero sees its back wall,
never the sky. Viaducts carry a line number plate and stand on columns the hero walks between.
**Landmark:** the numbered trunk viaducts overhead, and the concourse with its five doors.

**R12, the room being painted**, is here: a street under the Trunk 4 viaduct, two rooms west of the concourse.
A shop building on the left with an arcade one floor up and a lightwell to the roof; a terraced building and the
line's station block on the right, with the station's stair hall climbing to the east door.

### Fiberwood · `#3ddc97`

**What it is.** The old fibre exchange. Its optical cable has grown wild through the racks into a glowing thicket,
under a glass roof that is broken and leaking.

**In it.** 17 rooms and 4 side rooms, wide ones (about three screens by two). Four docks. Three people, one stash.
**Mag-Grip** at the far west end (R45, an arena) and the **Fibre Lantern** (R46).
Three rooms are unlit. Two locked branches: R37 (Rail Shunt), R40 and R41 (Phase Shift).
Doors to the Trunkways above, Saltworks to the east (open), Coldsink and the Galleria below (Mag-Grip).

**Throws at you.** Resin pools in almost every room. Snare coils that snap shut. Many weak enemies: hoppers, and
flyers that hide in the strands.

**Look.** Cable trunks as thick as columns with boughs of bundled fibre; strands hang like willow and glow green at
the tips. Old rack rows make the terraces. Grey light falls in shafts through the broken glass, with drips.
Amber resin pools glow from below.
**Landmark:** the broken glass roof, seen high in the back of every room.

### Saltworks · `#e8e4c9`

**What it is.** The battery farm. Electrolyte has leaked for years and salt has grown over everything like frost.

**In it.** 14 rooms and 5 side rooms, taller than wide. Two docks. Two shops, two map sellers, one person.
Two chests, a health shard, a charm, a charge shard. No ability. Trunk line 1 station (R53).
Its big sump hall (R48) is six screens wide and seven tall. Three locked branches (Pile Driver, Mag-Grip,
Ceramic Coat). Doors to Fiberwood (open) and up to the Intake.

**Throws at you.** Electrolyte sumps, the most pools of any place. Crystal spikes. Crawlers on walls and ceilings,
shooters that lob brine. Salt cannot be gripped with Mag-Grip.

**Look.** Battery cells racked like shelving many storeys high, each with a small amber light. White crust and salt
stalactites on every edge. Dry and still. Pale glare off the salt, and a sick yellow-green glow from the sumps.
**Landmark:** the sump hall.

### Driftyard · `#b08968`

**What it is.** The scrap tip at the top of the city, where dead machines are craned in, crushed and baled.
A dead-end district: nothing lies beyond it.

**In it.** 7 rooms and 4 side rooms. One dock, in a side room. A map seller, a person, a stash. One arena.
Three doors, all from the Trunkways, all needing Burst.

**Throws at you.** The swarm: clouds of micro-drones, nearly two enemies per screen, each dead in one hit.
The place to learn the downward-strike bounce.

**Look.** Canyons between walls of crushed metal bales and stacked transit-car hulks. Gantry cranes overhead with
loads hanging on hooks. Open sky, but a flat grey haze with static crackling in it instead of rain.
Rust browns, the least neon of any place.
**Landmark:** the great magnet crane.

### The Galleria · `#ff5fa2`

**What it is.** The public floor: shopping arcades stacked around tall atria under a leaking glass roof.

**In it.** 19 rooms and 8 side rooms, the most side rooms of any place. Four docks. A shop, three map sellers, a
person, two stashes. The **Rail Shunt** (R85). Two charms and a rescue behind locks (Rail Shunt, Phase Shift,
Ceramic Coat). Lifts in six rooms. One arena.
The way in is from Fiberwood (Mag-Grip). Doors to Coldsink and Chargeworks (open), Blackout and Furnace Rim
(Thruster).

**Throws at you.** Security shutters. Sentries that drop from the ceiling. Chargers and shooters.
Glass cannot be gripped with Mag-Grip.

**Look.** Every floor is slab, shopfront, slab: dead signs, shutters, mannequins, glass balustrades. Escalators and
glass lift shafts join the floors. Pink and white neon, half of it flickering, doubled in wet marble.
Across the atrium the hero always sees the other side: more balconies, more shops.
**Landmark:** the great atrium (R72, five screens wide and eight tall) with a glass lift stalled halfway.

### Coldsink · `#35c9d6`

**What it is.** The coolant pump halls. Flooded.

**In it.** 9 rooms and 3 side rooms, long and low. Two docks. A map seller, a person. Six rooms are unlit.
Trunk line 2 station (R93). Two branches need the Fibre Lantern, one the Ceramic Coat.
Doors to Fiberwood above (Mag-Grip), the Galleria (open) and Blackout (Thruster).

**Throws at you.** Coolant, lethal until the Ceramic Coat. Ambushers that rise from the floor and drop from pipes.
Floors that give way, and two turnstiles.

**Look.** Long concrete vaults. Pipes as wide as the hero is tall, white with frost. The coolant is the light: a
cyan glow from below with mist lying on it. A few white bulkhead lamps, the rest dark.
**Landmark:** the main pump, a dead impeller the size of a room.

### Chargeworks · `#ffe14d`

**What it is.** The substation that fed the whole city: capacitor banks, bus bars and switchgear.

**In it.** 14 rooms and 6 side rooms. Four docks. A shop, three map sellers, a stash.
**Thruster** (R109, an arena) and the **Pile Driver** (R107, a hall seven screens long). Trunk line 3 station (R105).
Two arenas, two turnstiles. Doors to the Galleria (open) and Furnace Rim (Thruster).

**Throws at you.** Electrodes that arc on a timer, with switches that reroute the power. Tough climbers and walkers.
Ceramic cannot be gripped with Mag-Grip.

**Look.** Rows of tall ribbed capacitors in cages. Bare copper rails on stacks of ceramic insulators. Grey
switchgear cabinets with yellow warning plates. Dry. Yellow lamps, copper gleam, and blue-white flashes when
something arcs.
**Landmark:** the great bus, a copper spine that runs through the whole district.

### Blackout · `#7b61c9`

**What it is.** A housing district that was cut from the grid. Everything is still there. Nothing is on.

**In it.** 15 rooms, 13 of them unlit. One dock (R118). No shops and no people. **Phase Shift** at the far west end
(R121, an arena). A chest behind a Fibre Lantern branch. One way in, through R110, from the Galleria or Coldsink.

**Throws at you.** Floor panels that give way, in 13 rooms. Units that wait in the dark and wake as the hero passes.

**Look.** Apartment blocks: slab, a row of flats, slab. Doors, dead windows, stairwells, washing still on the
lines. The only light is the hero's own, violet standby lamps, and eyes.
**Landmark:** the courtyard well (R118, six screens wide and eight tall), a dark shaft lined with hundreds of dead
windows.

### Furnace Rim · `#ff7a3d`

**What it is.** The smelters, built against the pit's outer wall. The one place where the bedrock shows.

**In it.** 11 rooms, long ones, and one tall shaft. The **Ceramic Coat** (R135). Trunk line 4 station (R131).
*It has no dock in the generated world; the nearest are in Chargeworks and the Galleria. Worth adding one.*
Doors to Chargeworks and the Galleria (Thruster), and to the Null Core (Phase Shift).

**Throws at you.** Slag. Falling debris. The toughest regular enemies. Floor grates in every room, broken with the
Pile Driver.

**Look.** Furnace bodies of brick banded with steel. Ladles hung on chains from gantry cranes. Flues. Soot on
everything, and all the light comes from below: orange, with sparks.
**Landmark:** the raw rock of the pit wall, and the great ladle.

### Null Core · `#aab4ff`

**What it is.** The machine's own halls. Silent.

**In it.** 8 rooms, huge (about four screens by seven). One dock. No enemies. Firewall barriers in every room.
A charge shard, a pickup and a rescue. Trunk line 5 station (R141). Three rooms unlit.
The door from Furnace Rim needs Phase Shift. The only way into the Proving Stack starts here.

**Throws at you.** Nothing but the barriers and the size of it.

**Look.** Black server monoliths standing like stones in rows, with seams as thin as a hair. Clean floors. Pale
cold pin lights, and the firewalls as sheets of light. No rust, no signs, no rain: the one clean place.
**Landmark:** the cradle, an empty frame where the mind was.

### Proving Stack · `#ff4d4d`

**What it is.** The sealed test range under the core, where the machine tried its units. The last test still runs.

**In it.** 9 rooms, the biggest in the game (seven screens wide, eight tall). One dock. A rescue, two pickups, a
health shard. One entrance. It needs every ability: the Rail Shunt to get in, the Pile Driver to go below the first
room, the Ceramic Coat for the last three rooms.

**Throws at you.** Almost no enemies. Saws, crushers, laser grids.

**Look.** Numbered test modules stacked eight high: pale panels, hazard stripes, rails for moving platforms.
Dark observation windows along the back of every room. White floodlights, red warning lamps.
**Landmark:** the bay numbers on the wall, counting down.

## Still to decide

- Whether this is the setting and these are the places. Everything in "What it is" and "Look" can change without
  rebuilding the map. Room counts, docks and doors cannot.
- Relay Town needs its dock, shops and people placed. Furnace Rim needs a dock.
- A boss or mini-boss for each room that holds an ability.
- Four to eight enemy types for each place.
- Map sellers are scattered by the generator and are not yet near each entrance.

## Order of work

One room in each place is painted first and sets the look for the rest of that place. A room is painted in one go
from its whole-room placeholder sheet, so the first room of a place is one that fits a single painting (up to about
2,500 square tiles at the size R12's painting came back). The landmark rooms come after it, on a larger picture or
more than one sheet.

| Location | First room to paint | Why this one |
|---|---|---|
| Trunkways | R12 (painted), then R5 (painted) | a street, two buildings and a viaduct in one room; R5 is the inside of the Trunk 4 station next door |
| Relay Town | R2 (painted), then R1 | the Stacks: container homes under the truss, with the mast in view. R1, the mast itself, is 115x70 tiles: too big for one painting |
| The Intake | R0 | the start of the game |
| Fiberwood | R30 | the way in from the hub, with a dock |
| Saltworks | R48 | the sump hall |
| Driftyard | R61 (painted) | the way in, an arena: scrap bales, stacked transit cars, the gantry crane, the press shed. Its painting is a wet, rainy night and not the dry haze planned above: one of the two has to give |
| The Galleria | R72 | the great atrium |
| Coldsink | R93 | the line 2 station |
| Chargeworks | R107 | the long hall with the Pile Driver |
| Blackout | R118 | the courtyard well |
| Furnace Rim | R135 | the tall shaft with the Ceramic Coat |
| Null Core | R137 | the biggest hall |
| Proving Stack | R144 | the first test |

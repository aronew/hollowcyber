# Enemies: who they are and how they look

First draft, for approval before any are painted or built.

**Who they are.** The city's governing machine went silent and every district still runs its last routine. The
enemies are the city's own machines, still doing their jobs. Most are not hostile; the hero is in the way. So each
one is a working machine with a job you can read from its shape: a sweeper has brushes, a guard has a shield, a
splicer has a spool.

## Rules of the look

These hold for every enemy, so a new one can be read the first time it is seen.

1. **Dark body, one light.** Bodies are dark, like the props in the rooms, with a pale edge on top. Each has one
   lamp or lens (its "eye") and nothing else that glows. The hero is the only pale figure on screen.
2. **The eye tells its state.** In its place's signature colour while it works or sleeps. **Orange-red when it has
   seen her**, white for the instant before it strikes. This is the telegraph, the same everywhere.
3. **What hurts is drawn sharp or hot.** Brushes, blades, spikes and hot plates are the lightest parts of the body
   after the eye. A part that is safe to stand on or strike is flat and plain.
4. **Shape says behaviour.** Harmless-until-touched machines are low and round. Chasers lean forward and come to a
   point. Shooters show a barrel or lens before they fire. Armour is a visibly thicker plate on the protected side.
   Exploders are round and swell.
5. **Enemy shots are one colour:** orange with a white core, everywhere. Her own are rose. Nothing else in the game
   uses those two.
6. **Built from its place.** Each wears the materials of its place (salt crust, frost, soot, moss, hazard stripes)
   and that place's trim metal. Pink is hers, so the Galleria's machines carry cyan-white light, not pink.
7. **Size.** She is 0.5 tiles wide and 1.3 tall. Small: under 0.8 tiles. Medium: 1 to 1.5. Large: 2 to 3. Regular
   enemies are small or medium; only elites are large.

Every enemy needs the same few drawings: at work (2 to 6 frames), alerted (the eye turns), attack (wind-up, strike,
recover), hit, and broken (it falls apart into its parts; nothing bleeds).

## The roster

Behaviour names are the nine pieces of code: walker, crawler, flyer, charger, shooter, hopper, ambusher, turret,
swarm. Modifiers: shield, explode, split, dormant, elite.

### The Intake
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Duct mite | crawler, passive | 0.6 x 0.4 | A filter cleaner the size of a boot: flat grey shell, six short legs, a bristle skirt, one white lens. |

### Trunkways (blue; transit authority machines, hi-vis bands, amber beacons)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Sweeper | walker, passive | 1.4 x 0.8 | A street-cleaning unit: low wedge on small wheels, two spinning disc brushes at the front (the part that hurts), an amber beacon on a stalk. |
| Linesman | walker, dormant until hit, then chases and swings | 0.7 x 1.7 | A tall thin maintenance unit on two stilt legs, one long tool arm ending in a clamp, a hi-vis band round the chest. Looks at the ceiling, not at her, until struck. |
| Fare gate | turret | 1.0 x 1.5 | A ticket-gate post bolted to the floor, a scanner lens in a slot. Fires one straight shot along the lane on a rhythm. |
| Cart | charger | 1.6 x 1.0 | A squat luggage tug: bull bar, one headlamp, fat rear wheels. Rocks back on its wheels before it runs. |
| Signal moth | flyer, passive | 0.6 x 0.6 | A hovering signal lamp: a blue lantern under two small rotors, drifting along a fixed path. |

### Fiberwood (green; cable-tending machines overgrown with fibre)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Splicer | hopper | 0.8 x 0.8 | A cable splicer: a spool for a body on two spring legs, a strand trailing behind with a green tip. Crouches flat before each jump. |
| Strand lurker | ambusher, flyer | 0.5 x 1.6 hanging, 1.4 wide flying | Hangs among the strands as one more strand with a glowing tip. Unfolds two thin wings and dives. |
| Snare coil | ambusher, fixed | 1.2 x 0.3 | A loop of fibre lying on the floor, faintly lit. Snaps shut into a spiked ring. |
| Pruner | walker, chases and lunges | 0.9 x 1.2 | A gardener: hunched body under a mossy hood, two long shear blades for arms held low. Lunges blades-first. |

### Saltworks (bone white; battery-farm machines crusted with salt)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Salt tick | crawler on floors, walls, ceilings; passive | 0.7 x 0.4 | A flat cell inspector: a dome crusted white, crystal spikes grown from its back, an amber battery light underneath. |
| Brine lobber | shooter, lobbed | 1.1 x 1.1 | A squat tank on three legs with a short mortar tube on top. Squats, then lobs a glob of brine in a high arc. |
| Crystal back | walker, split | 1.2 x 1.3 | A slow carrier with a heap of salt crystal grown over its back. Broken, the heap comes apart into three small shardlings that scuttle. |

### Driftyard (tan; scrap-handling machines, rusted, patched)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Midge | swarm | 0.25 | Thumb-size sorting drones, one tan light each, in clouds of eight to twenty. One hit each. |
| Magnet kite | flyer, swoops | 1.3 x 0.6 | A disc magnet under a rotor frame with a short chain hanging. Hovers high, tilts, and swoops in an arc. |
| Buoy | bounce target, harmless | 0.8 x 0.8 | A hovering marker with a wide flat cap and a slow blinking light, hung over pits. Made to be struck from above. |
| Baler | charger, elite | 2.4 x 2.0 | A scrap press on tracks: two jaw plates at the front that open before it runs. |

### The Galleria (pink place, cyan-white lights; mall security)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Dome | ambusher from the ceiling | 0.8 x 0.6 closed | A security camera dome on the ceiling. Drops on a cable, unfolds four thin legs, and stabs downward. |
| Floorwalker | walker, shield | 0.8 x 1.6 | A slim, mannequin-like guard with a tall clear riot shield held in front. Safe only from behind or above. |
| Shutter hound | charger | 1.4 x 0.9 | A low four-legged unit with a shutter-slat back and a wedge head. Lowers its head before it runs. |
| Ad drone | flyer, shooter | 1.0 x 0.7 | A floating advertising panel. The picture goes white, then it fires a straight shot. |

### Coldsink (cyan; pump-hall machines under frost)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Sump lurker | ambusher from coolant | 0.8 x 2.0 risen | A pump head on a long jointed neck. Only a ripple and a dim light show before it rises and snaps. |
| Pipe dropper | ambusher from pipes | 0.9 x 0.7 | A frost-white clamp unit wrapped round a pipe. Lets go, lands, scuttles. |
| Frost bloom | flyer, passive | 0.9 x 1.4 | A drifting coolant sensor: a pale bell with thin sensor wires trailing below, glowing cyan. The wires are what hurts. |

### Chargeworks (yellow; substation machines, ceramic and copper)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Insulator | climber, tough | 1.0 x 1.0 | A ribbed ceramic barrel that walks round blocks on magnetic feet, a copper cap at each end. |
| Arc pylon | turret, timed | 0.8 x 2.0 | Two electrodes fixed to floor and ceiling. The tips glow, then an arc jumps between them. |
| Overcharge | walker, explode | 0.7 x 0.8 | A round capacitor on two short legs. Runs at her, swells, turns white and bursts. |
| Bus walker | walker, tough | 1.3 x 1.6 | A heavy carrier with a copper bar across its shoulders that arcs to the floor in front of it. |

### Blackout (violet; household machines left in the dark)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Sleeper | dormant, then chases | 0.9 x 1.0 slumped, 1.5 tall risen | A domestic unit slumped like a heap of junk, one violet standby dot. Eyes open as she passes; it stands, taller than expected. |
| Flicker | teleporter, shooter | 0.6 x 1.6 | A thin figure that is only an outline and two lights. Blinks out, leaves an after-image, reappears and fires. |
| Moth cloud | swarm, drawn to her light | 0.25 | Small pale units that gather only round her lantern. |

### Furnace Rim (orange; foundry machines, brick, steel bands, soot)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Ladle guard | walker, armoured front | 1.5 x 1.8 | A heavy unit of brick banded with steel, a glowing plate across its front. The open vent on its back is the weak point. |
| Slag spitter | shooter, lobbed | 1.2 x 1.0 | A crucible on legs with a tilting spout. Tips and lobs slag that stays hot on the floor for a moment. |
| Cinder | flyer, rises and falls | 0.5 | A hot coal with a soot shell, riding the updraught over vents. |
| Foreman | elite, chases and slams | 2.2 x 2.6 | A gantry hook unit: wide shoulders, one arm a chain and hook. Swings the hook overhead before it slams. |

### Null Core
None. The emptiness is the point.

### Proving Stack (red; test equipment)
| Name | Behaviour | Size | Look |
|---|---|---|---|
| Proctor | flyer, shooter | 0.9 x 0.9 | A white test observer with a red lens, hazard stripes on its rim. Draws a thin red line to her, then fires along it. |

The rest of the Proving Stack is machinery, not enemies: saws, crushers, laser grids.

# Enemies

Built by `tools/enemy/build-book.cjs` from `tools/enemy/roster.cjs`. Change the roster there, not here.

40 enemies, two for each way an enemy can behave. The concept art is in `art/enemies/concept/` (six sheets
and one cut-out picture per enemy). The animation prompts are in `docs/enemy-motion-book.html`. Painted sheets are
in `art/enemies/sol/`: 20 of 40 so far, and those are in the game.

**Who they are.** What grew in the city after its governing machine went silent: things half creature and half
hardware, made from what each district left lying about (cable, vending machines, train doors, vats, server racks).
They are bright where the rooms are dark, so they are the first thing the eye finds.

## Rules

1. **Each one asks one question.** The answer is one of her moves: jump it, get behind it, strike it from above,
   shoot it from far off, wait for the opening.
2. **Every attack has a warning pose**, held long enough to act on. It is the clearest drawing on each sheet.
3. **Not everything attacks.** Walkers, floaters and the bounce target only hurt if touched, or not at all.
4. **Enemy shots are one colour everywhere:** orange with a white core. Hers are pink.
5. **A struck enemy flashes white**; there are no hit drawings. A dead one has one drawing and the game adds the burst.
6. **Size.** One tile is 22 px in the game. She is 1.8 tiles tall as drawn.

## The roster

| | Name | Type | What it does | Size (tiles) | Blows | Home | Also in |
|---|---|---|---|---|---|---|---|
| E1 | Spore Porter | Passive walker | Patrols a floor slowly, turning at edges and walls. Never attacks. When she comes close it hunches and its cap puffs spores: touching it then hurts. | 1.4 x 1.6 | 2 | Fiberwood | Saltworks |
| E2 | Cable Ghoul | Climber | Clings to walls and ceilings and climbs toward her. In reach, it swipes with one long arm. | 1.7 x 2.0 | 3 | Fiberwood | Trunkways, Blackout |
| E3 | Memory Medusa | Floater | Drifts slowly along a set path and ignores her. The hanging tendrils hurt to touch; the brain on top is safe to strike, and to bounce off with a downward strike. | 1.7 x 2.3 | 3 | Coldsink | Null Core |
| E4 | Neon Vesper | Air swooper | Hovers high. When she is below and in range it rears back, dives at her along a curve, and climbs away on the far side. | 1.9 x 1.3 | 2 | Fiberwood | The Galleria, Driftyard |
| E5 | Choir Imp | Air shooter | Hovers at a distance, keeps its height above her, and fires a slow sonic shot from the horn on its face. Backs away when she comes close. | 1.5 x 1.9 | 2 | The Galleria | Chargeworks, Furnace Rim |
| E6 | Gutter Maw | Ground chaser | Wanders until it sees her, then runs her down along the floor and bites. It cannot jump and stops at ledges, so high ground is safe. | 2.6 x 1.4 | 5 | Trunkways | Coldsink, Furnace Rim |
| E7 | Chrome Duelist | Lunger | Walks toward her with small steps and keeps her at spear's length. Winds up, then thrusts across a long reach in an instant. Open for a moment after every thrust. | 1.6 x 1.9 | 4 | The Galleria | Proving Stack, Blackout |
| E8 | Ash Broker | Ground shooter | Walks until she is in line and in range, plants its feet, and fires one straight railgun shot at chest height. The shot is fast; the planting is the warning. | 1.8 x 1.7 | 4 | Chargeworks | The Galleria, Furnace Rim |
| E9 | Snack Mimic | Ambusher | Stands as a vending machine among the props. When she walks within two tiles it unfolds and bites. After that it shuffles after her slowly and bites again. | 1.9 x 2.2 | 5 | The Galleria | Trunkways, Blackout |
| E10 | Springgut | Hopper | Sits still, then crouches and jumps at her in a high arc. Lands, waits a moment, and jumps again. Easy to strike on the way down. | 1.7 x 1.3 | 2 | Fiberwood | Trunkways, Saltworks |
| E11 | Pipe Organ | Turret | Fixed in place. Fires one shot along a level line on a steady rhythm, whether she is there or not. Rooms are built round its beat. | 1.9 x 2.3 | 6 | Chargeworks | Trunkways, Proving Stack, Furnace Rim |
| E12 | Doorbreaker | Shielded | Walks at her behind a train door. Blows and shots from the front do nothing. It is slow to turn, so get behind it or over it; the pink sacs on its back are the weak point. In reach it shoves with the door. | 2.3 x 2.3 | 6 | Trunkways | Chargeworks, Furnace Rim |
| E13 | Boil Runner | Exploder | Runs straight at her. Close to her, or when struck, it stops, swells for half a second and bursts. The burst hurts her and other enemies alike. Killing it with a shot from far off is the clean answer. | 1.5 x 1.9 | 1 | Chargeworks | Furnace Rim, Driftyard |
| E14 | Gel Choir | Splitter | Oozes slowly toward her. Killed, it comes apart into three small slimes, one for each face, which hop about quickly and die in one blow. | 2.3 x 1.6 | 4 | Saltworks | Coldsink |
| E15 | Motherboard | Spawner | Never moves. Pushes out a grub every few seconds, up to four alive at once; the grubs crawl at her. The hard shell shrugs off blows: only the soft pink abdomen takes damage. | 2.6 x 1.7 | 8 | Coldsink | Blackout, Null Core |
| E16 | Glass Gnat | Swarm | Tiny and weak: one blow each. Drifts toward her and darts in short bursts. Comes in clouds of six to twenty, and alone in the Intake to teach a strike. | 0.9 x 0.7 | 1 | Driftyard | The Intake, Fiberwood, Coldsink |
| E17 | Vatback | Lobber | Keeps its distance and spits globs in a high arc that come down on her, over walls and platforms. Each glob leaves a small pool for a moment. Slow, and helpless up close. | 2.0 x 1.8 | 4 | Saltworks | Furnace Rim, Coldsink |
| E18 | Null Saint | Teleporter | Floats a little above the floor. Vanishes, appears somewhere else near her, casts one strike with its blade, and vanishes again. Only open while it casts. | 1.6 x 2.3 | 4 | Blackout | Null Core, Proving Stack |
| E19 | Jelly Float | Bounce target | Harmless and cannot be killed. Hangs in the air over pits and spikes. A downward strike on it throws her up and gives back her dash and second jump; it sinks, then floats back up. | 1.4 x 1.4 | cannot be killed | Driftyard | Fiberwood, Coldsink, Furnace Rim, Proving Stack |
| E20 | Kiln Sleeper | Dormant brute | Sleeps as a boulder in the room and does nothing. A blow, a shot, or a switch in the room wakes it. Awake it walks at her and slams both fists down, which also shakes loose anything overhead. | 2.6 x 2.2 | 9 | Furnace Rim | Blackout, Chargeworks |
| E21 | Sump Pilgrim | Passive walker | Patrols a floor slowly, turning at edges and walls. Never chases. When she comes close it stops and swings its heavy canister out in front: the long reach is what hurts. | 1.3 x 2.3 | 3 | Saltworks | Trunkways, Blackout |
| E22 | Latch Widow | Climber | Crawls over floors, walls and ceilings toward her. In reach, it snaps its two magnet claws. | 2.3 x 1.5 | 3 | Chargeworks | Trunkways, Furnace Rim |
| E23 | Ribbon Leech | Floater | Drifts along a winding path and ignores her. Its round mouth hurts to touch; the trailing ribbons do not. A downward strike on its back bounces her. | 1.7 x 2.2 | 3 | Saltworks | Blackout, Coldsink |
| E24 | Saw Shrike | Air swooper | Hangs above her, rears back, then dives beak first along a slanted line and climbs away. | 2.2 x 1.7 | 3 | Driftyard | Furnace Rim, Saltworks |
| E25 | Balloon Sniper | Air shooter | Floats slowly at a distance. It takes a long breath, then blows one fast dart in a straight line at where she is. | 1.9 x 2.3 | 2 | Driftyard | Fiberwood, The Galleria |
| E26 | Rivet Rat | Ground chaser | Sprints low along the floor at her when it sees her. Close in, it lifts its heavy metal paw, then pounces. | 2.3 x 1.3 | 4 | Trunkways | Chargeworks, Driftyard |
| E27 | Hookstep | Lunger | Paces toward her with her guard up. She winds up for a long moment, then throws a long hook thrust that carries her forward, and is open while she pulls the arm back. | 1.7 x 1.9 | 5 | Trunkways | The Galleria, Relay Town |
| E28 | Traffic Witch | Ground shooter | Keeps her distance. She plants her feet while the lamps on her gun light red, then amber, and fires a burst of three when the green one lights. | 1.9 x 1.8 | 4 | Trunkways | The Galleria, Relay Town |
| E29 | Lift Fang | Ambusher | Stands still as a yellow lift call post. When she comes close it drops forward, opens a huge jaw and bites, then shuffles after her slowly on its blue feet. | 1.9 x 2.2 | 6 | Proving Stack | Trunkways, Chargeworks, Coldsink |
| E30 | Jackhammer Hare | Hopper | Leaps in sharp arcs toward her and comes down point first on its jackhammer. It is only dangerous as it lands; it sits a moment between leaps. | 1.7 x 1.9 | 3 | Furnace Rim | Chargeworks, Proving Stack |
| E31 | Prism Nail | Turret | Never moves. Its slit changes colour, then it fires a long flat beam straight ahead, and it vents afterwards: that is the time to hit it. | 2.2 x 1.7 | 6 | Coldsink | Null Core, Proving Stack, The Galleria |
| E32 | Vault Snail | Shielded | Creeps toward her with its vault door in front. Blows from the front ring off the door; it can be hurt from behind or from above the soft head. Close in, it pulls its head in and rams with the door. | 2.4 x 1.9 | 7 | The Galleria | Coldsink, Saltworks |
| E33 | Matchstick Kid | Exploder | Runs straight at her. Close in, it stops, its bulb head flares brighter in three steps, and it blows up. One blow kills it early, with no blast. | 1.4 x 2.0 | 1 | Furnace Rim | Blackout, Chargeworks |
| E34 | Patchwork Eel | Splitter | A knot of three stitched eels that slides along the floor at her. Killed, the seams break and three small worms crawl out, each dying in one blow. | 2.4 x 1.6 | 5 | Blackout | Saltworks, Coldsink |
| E35 | Egg Exchange | Spawner | Barely moves. Every few seconds it drops a larva from the egg cluster under its shell, up to four at a time. The larvae crawl at her and die in one blow. Kill it and the hatching stops. | 2.6 x 1.9 | 9 | Driftyard | Blackout, Saltworks |
| E36 | Staple Flea | Swarm | Comes in packs of four to six. Each one hops along the floor in quick low jumps and springs at her when close. One blow kills one. | 0.9 x 0.7 | 1 | The Galleria | Trunkways, Relay Town, Chargeworks |
| E37 | Keg Lobster | Lobber | Shuffles to keep its distance. It scoops a charge from the keg on its back into its cup claw and lobs it in a high arc over whatever is between them. | 2.3 x 1.7 | 5 | Saltworks | Driftyard, Furnace Rim |
| E38 | Mirror Runner | Teleporter | Stands off at a distance. The box at its waist flashes, it folds away, appears on another ledge, and throws a shard from its mirror face. It is open just after it throws. | 1.5 x 2.3 | 4 | Null Core | Proving Stack, The Galleria, Blackout |
| E39 | Puff Relay | Bounce target | Harmless and cannot be killed. It hangs in the air asleep. A downward strike on its soft top launches her upward and gives her dash and second jump back. | 1.5 x 1.7 | cannot be killed | Proving Stack | Fiberwood, Saltworks, The Galleria, Null Core |
| E40 | Bellows Bull | Dormant brute | Sleeps as a shaggy mound until she strikes it or walks close. Then it stands, its bellows fill, and it charges the length of the floor, rearing and stamping when it reaches her. | 2.7 x 2.2 | 10 | Proving Stack | Furnace Rim, Chargeworks, Trunkways |

"Blows" is how many of her jabs it takes. A sword cut or a charged blast counts for more.

## Who lives where

| Place | Its own | Also seen there |
|---|---|---|
| The Intake | none | Glass Gnat |
| Relay Town | none: the town is safe | Hookstep, Traffic Witch, Staple Flea |
| Trunkways | Gutter Maw, Doorbreaker, Rivet Rat, Hookstep, Traffic Witch | Cable Ghoul, Snack Mimic, Springgut, Pipe Organ, Sump Pilgrim, Latch Widow, Lift Fang, Staple Flea, Bellows Bull |
| Fiberwood | Spore Porter, Cable Ghoul, Neon Vesper, Springgut | Glass Gnat, Jelly Float, Balloon Sniper, Puff Relay |
| Saltworks | Gel Choir, Vatback, Sump Pilgrim, Ribbon Leech, Keg Lobster | Spore Porter, Springgut, Saw Shrike, Vault Snail, Patchwork Eel, Egg Exchange, Puff Relay |
| Driftyard | Glass Gnat, Jelly Float, Saw Shrike, Balloon Sniper, Egg Exchange | Neon Vesper, Boil Runner, Rivet Rat, Keg Lobster |
| The Galleria | Choir Imp, Chrome Duelist, Snack Mimic, Vault Snail, Staple Flea | Neon Vesper, Ash Broker, Balloon Sniper, Hookstep, Traffic Witch, Prism Nail, Mirror Runner, Puff Relay |
| Coldsink | Memory Medusa, Motherboard, Prism Nail | Gutter Maw, Gel Choir, Glass Gnat, Vatback, Jelly Float, Ribbon Leech, Lift Fang, Vault Snail, Patchwork Eel |
| Chargeworks | Ash Broker, Pipe Organ, Boil Runner, Latch Widow | Choir Imp, Doorbreaker, Kiln Sleeper, Rivet Rat, Lift Fang, Jackhammer Hare, Matchstick Kid, Staple Flea, Bellows Bull |
| Blackout | Null Saint, Patchwork Eel | Cable Ghoul, Chrome Duelist, Snack Mimic, Motherboard, Kiln Sleeper, Sump Pilgrim, Ribbon Leech, Matchstick Kid, Egg Exchange, Mirror Runner |
| Furnace Rim | Kiln Sleeper, Jackhammer Hare, Matchstick Kid | Choir Imp, Gutter Maw, Ash Broker, Pipe Organ, Doorbreaker, Boil Runner, Vatback, Jelly Float, Latch Widow, Saw Shrike, Keg Lobster, Bellows Bull |
| Null Core | Mirror Runner | Memory Medusa, Motherboard, Null Saint, Prism Nail, Puff Relay |
| Proving Stack | Lift Fang, Puff Relay, Bellows Bull | Chrome Duelist, Pipe Organ, Null Saint, Jelly Float, Jackhammer Hare, Prism Nail, Mirror Runner |

Null Core and the Proving Stack stay nearly empty, as planned: a few visitors, and the Proving Stack's turrets.

## The drawings each one needs

Every enemy is one sheet of eight drawings (2048 x 1024, eight 512-px cells), shrunk eight times in the game like the
hero's.

| | Sheet | Animations (drawings) |
|---|---|---|
| E1 | `enemy_spore_porter.png` | walk (4, loop), bristle (2, loop), puff (1), dead (1) |
| E2 | `enemy_cable_ghoul.png` | climb (4, loop), reach (1), swipe (2), dead (1) |
| E3 | `enemy_memory_medusa.png` | drift (4, loop), sting (2, loop), struck (1), dead (1) |
| E4 | `enemy_neon_vesper.png` | hover (3, loop), rear (1), dive (2, loop), climb (1), dead (1) |
| E5 | `enemy_choir_imp.png` | hover (3, loop), inhale (2), fire (2), dead (1) |
| E6 | `enemy_gutter_maw.png` | run (4, loop), gape (1), bite (2), dead (1) |
| E7 | `enemy_chrome_duelist.png` | step (3, loop), windup (1), thrust (2), recover (1), dead (1) |
| E8 | `enemy_ash_broker.png` | walk (3, loop), plant (1), fire (2), settle (1), dead (1) |
| E9 | `enemy_snack_mimic.png` | hide (1), unfold (2), bite (2), shuffle (2, loop), dead (1) |
| E10 | `enemy_springgut.png` | sit (2, loop), crouch (1), rise (1), top (1), fall (1), land (1), dead (1) |
| E11 | `enemy_pipe_organ.png` | idle (2, loop), charge (2), fire (1), vent (2), dead (1) |
| E12 | `enemy_doorbreaker.png` | walk (4, loop), brace (1), shove (2), dead (1) |
| E13 | `enemy_boil_runner.png` | run (4, loop), swell (3), dead (1) |
| E14 | `enemy_gel_choir.png` | ooze (4, loop), split (1), small (2, loop), smallDead (1) |
| E15 | `enemy_motherboard.png` | pulse (3, loop), birth (2), grub (2, loop), dead (1) |
| E16 | `enemy_glass_gnat.png` | fly (4, loop), dart (2), dead (2) |
| E17 | `enemy_vatback.png` | waddle (3, loop), gulp (2), spit (2), dead (1) |
| E18 | `enemy_null_saint.png` | float (2, loop), vanish (2), raise (1), strike (2), dead (1) |
| E19 | `enemy_jelly_float.png` | bob (4, loop), squash (2), rebound (2) |
| E20 | `enemy_kiln_sleeper.png` | sleep (1, loop), wake (2), walk (2, loop), rear (1), slam (1), dead (1) |
| E21 | `enemy_sump_pilgrim.png` | walk (4, loop), bristle (2, loop), swing (1), dead (1) |
| E22 | `enemy_latch_widow.png` | crawl (4, loop), reach (1), snap (2), dead (1) |
| E23 | `enemy_ribbon_leech.png` | drift (4, loop), bite (2, loop), struck (1), dead (1) |
| E24 | `enemy_saw_shrike.png` | hover (3, loop), rear (1), dive (2, loop), climb (1), dead (1) |
| E25 | `enemy_balloon_sniper.png` | hover (3, loop), inhale (2), fire (2), dead (1) |
| E26 | `enemy_rivet_rat.png` | run (4, loop), rear (1), pounce (2), dead (1) |
| E27 | `enemy_hookstep.png` | step (3, loop), windup (1), thrust (2), recover (1), dead (1) |
| E28 | `enemy_traffic_witch.png` | walk (3, loop), plant (1), fire (2), settle (1), dead (1) |
| E29 | `enemy_lift_fang.png` | hide (1), unfold (2), bite (2), shuffle (2, loop), dead (1) |
| E30 | `enemy_jackhammer_hare.png` | sit (2, loop), crouch (1), rise (1), top (1), fall (1), land (1), dead (1) |
| E31 | `enemy_prism_nail.png` | idle (2, loop), charge (2), fire (1), vent (2), dead (1) |
| E32 | `enemy_vault_snail.png` | walk (4, loop), brace (1), shove (2), dead (1) |
| E33 | `enemy_matchstick_kid.png` | run (4, loop), swell (3), dead (1) |
| E34 | `enemy_patchwork_eel.png` | slide (4, loop), split (1), small (2, loop), smallDead (1) |
| E35 | `enemy_egg_exchange.png` | pulse (3, loop), birth (2), grub (2, loop), dead (1) |
| E36 | `enemy_staple_flea.png` | hop (4, loop), spring (2), dead (2) |
| E37 | `enemy_keg_lobster.png` | shuffle (3, loop), scoop (2), lob (2), dead (1) |
| E38 | `enemy_mirror_runner.png` | stand (2, loop), vanish (2), aim (1), throw (2), dead (1) |
| E39 | `enemy_puff_relay.png` | bob (4, loop), squash (2), rebound (2) |
| E40 | `enemy_bellows_bull.png` | sleep (1, loop), wake (2), charge (2, loop), rear (1), stamp (1), dead (1) |

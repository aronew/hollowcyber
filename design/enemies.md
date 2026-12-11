# Enemies

Built by `tools/enemy/build-book.cjs` from `tools/enemy/roster.cjs`. Change the roster there, not here.

Twenty enemies, one for each way an enemy can behave. The concept art is in `art/enemies/concept/` (three sheets
and one cut-out picture per enemy). The animation prompts are in `docs/enemy-motion-book.html`. None of them is in
the game yet.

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

"Blows" is how many of her jabs it takes. A sword cut or a charged blast counts for more.

## Who lives where

| Place | Its own | Also seen there |
|---|---|---|
| The Intake | none | Glass Gnat |
| Relay Town | none: the town is safe |  |
| Trunkways | Gutter Maw, Doorbreaker | Cable Ghoul, Snack Mimic, Springgut, Pipe Organ |
| Fiberwood | Spore Porter, Cable Ghoul, Neon Vesper, Springgut | Glass Gnat, Jelly Float |
| Saltworks | Gel Choir, Vatback | Spore Porter, Springgut |
| Driftyard | Glass Gnat, Jelly Float | Neon Vesper, Boil Runner |
| The Galleria | Choir Imp, Chrome Duelist, Snack Mimic | Neon Vesper, Ash Broker |
| Coldsink | Memory Medusa, Motherboard | Gutter Maw, Gel Choir, Glass Gnat, Vatback, Jelly Float |
| Chargeworks | Ash Broker, Pipe Organ, Boil Runner | Choir Imp, Doorbreaker, Kiln Sleeper |
| Blackout | Null Saint | Cable Ghoul, Chrome Duelist, Snack Mimic, Motherboard, Kiln Sleeper |
| Furnace Rim | Kiln Sleeper | Choir Imp, Gutter Maw, Ash Broker, Pipe Organ, Doorbreaker, Boil Runner, Vatback, Jelly Float |
| Null Core | none | Memory Medusa, Motherboard, Null Saint |
| Proving Stack | none | Chrome Duelist, Pipe Organ, Null Saint, Jelly Float |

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

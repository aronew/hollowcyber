// The hero's motion book as data: one card per sheet GPT Sol paints.
// build-book.cjs turns it into docs/hero-motion-book.html (the prompts) and art/hero/motion.json (the timing that
// tools/hero/prep.py and the game read). Change a card here, then run: node tools/hero/build-book.cjs
//
// Ticks are the game's fixed steps: 50 a second. The numbers match src/hero.js and src/config.js (MOVE): a dash is
// 13 ticks, the second jump gathers for 4 ticks, a wall kick carries her for 5.
//
// Every cell is 512 px. She stands 320 px tall with her soles on y = 448 and her body centred on x = 256. The game
// shrinks each cell 8 times, so she is 40 px tall beside 22 px tiles.

const CELL = 512, GROUND = 448, CENTRE = 256, SHRINK = 8, WALL = 304;
const EIGHT = { cols: 4, rows: 2, words: '2048×1024 px, 4 columns × 2 rows of 512-px cells' };
const TWELVE = { cols: 4, rows: 3, words: '2048×1536 px, 4 columns × 3 rows of 512-px cells. If Sol cannot make that size, make frames 1–8 on a 2048×1024 sheet and frames 9–12 on a second one, saved with _a and _b' };

// Her colours. prep.py snaps every pixel of a finished sheet to these, so all sheets match.
const PALETTE = {
  outline: '#0E0B12',
  jacket: '#ECE9F1', jacketShade: '#B8B2C6', jacketDeep: '#7C7791',
  scarf: '#B3245C', scarfLight: '#DB4580', scarfShade: '#771742',
  suit: '#2C2632', suitLight: '#473E4F', suitDark: '#18151C',
  skin: '#CB927B', skinShade: '#9A6556', hair: '#2B243A',
  boot: '#8F8B98', bootDark: '#57525F',
  glow: '#FF4FD0', glowLight: '#FFB6EE',
};

const CHARACTER = [
  'THE CHARACTER (match attached image A, the character reference, exactly; match the approved key-pose sheet H1 exactly when it is attached)',
  '- A young woman, a courier and climber: lean, athletic, long legs, quick and light on her feet. She never speaks in these sheets; her face is calm and set.',
  '- Size: 320 px tall from her boot soles to the top of her hood when standing upright, at this cell size. The same size in every cell.',
  '- Hood and jacket: a short, cropped, padded jacket in white (#ECE9F1, shadow #B8B2C6, deep shadow #7C7791) with a large pointed hood worn UP in every frame, puffy sleeves pushed up to the elbows with dark ribbed cuffs, a dark strap around the upper arm and a thin pink light strip (#FF4FD0) down the jacket front. The hood keeps its size and shape and only tilts with her head.',
  '- Face and hair: under the hood, in its shadow, a tan face (#CB927B, shadow #9A6556) in profile and short dark violet hair (#2B243A) showing at the cheek.',
  '- Scarf: a thick crimson scarf (#B3245C, light #DB4580, shadow #771742) wound twice around her neck and over her collar, with one short knot stub (about 30 px) at the back of her neck. DRAW ONLY THE WRAP AND THE STUB. Image A shows a long tail flying out behind her: leave that tail out of every frame. The game draws and animates the long tail itself.',
  '- Bodysuit: a fitted suit in very dark plum (#2C2632, highlight #473E4F, shadow #18151C) from the neck to the ankles, with a few thin seam lines and a strap around the thigh.',
  '- Gloves: dark fingerless gloves with a hard back plate and one small pink light (#FF4FD0) on each.',
  '- Belt: a dark belt with one boxy grey pouch on the near hip, a small pink light on it.',
  '- Boots: chunky grey boots (#8F8B98, shadow #57525F) with two wide straps and thick soles; a pink light strip (#FF4FD0, core #FFB6EE) along each sole. The boots are big: they make her feet easy to read.',
  '- She carries nothing: no weapon, no bag on her back, no sheath. Both hands are empty.',
  '- Never: the hood down, a long scarf tail, a cape or coat, armour plates, a sword, a mask or visor, bare legs, green anywhere on her.',
];

// The gun sheets are the one place she holds something: the same lines, with the pistol in place of the empty hands.
const PISTOL = '- IN THIS SHEET SHE HOLDS HER ARC PISTOL in her near hand: a compact, blocky sidearm about 70 px long and 40 px tall at this size, drawn the same in every frame. A short squared barrel with a white top shell (#ECE9F1, shadow #B8B2C6) over a dark gunmetal frame and grip (#2C2632, highlight #57525F), and one pink light strip (#FF4FD0, core #FFB6EE) along the side of the barrel, always lit. No scope, no long barrel, no magazine sticking out. When it is not in use it clips to the back of her belt under the jacket hem, so no other sheet shows it.';
const GUN_CHARACTER = CHARACTER.map(l => l.startsWith('- She carries nothing') ? PISTOL : l.startsWith('- Never:') ? l.replace('a sword,', 'a sword, a rifle or any second gun,') : l);

// The sword sheets: the same lines again, with the arc blade.
const BLADE = '- IN THIS SHEET SHE HOLDS HER ARC BLADE: a short dark gunmetal hilt (#2C2632, highlight #57525F) about 50 px long with a small squared guard and one pink light on it, and a blade of solid light about 200 px long and 22 px wide, single-edged with a slight curve and a slanted tip. The blade is a FLAT shape in two colours: a pale core (#FFB6EE) with a pink edge (#FF4FD0), inside the same dark outline as everything else. No glow, no halo, no smear, no trail: the game adds those. The blade is the same length in every frame. When it is not in use the hilt clips to the back of her belt under the jacket hem with the blade off, so no other sheet shows it. She has no pistol in this sheet.';
const SWORD_CHARACTER = CHARACTER.map(l => l.startsWith('- She carries nothing') ? BLADE : l.startsWith('- Never:') ? l.replace('a sword,', 'a second blade, a metal sword, a gun,') : l);

const frames = (task, list) => ({ task, list });
const anim = (name, loop, ticks, extra = {}) => ({ name, loop, ticks, ...extra });

const SHEETS = [
  {
    id: 'H1', group: 'keys', file: 'hero_keys', title: 'Key poses', size: EIGHT, reference: true, attach: ['A'],
    about: 'Locks her look and proportions before any animation. Make it first; once you like it, attach it to every other card.',
    ...frames('TASK: a key-pose sheet of the character in strict side view facing right, one pose per cell, all at the same scale. In cells 1–3 and 8 her soles are on the ground line; in the others she is in the air.', [
      'Idle: standing easy, weight on the back leg, knees soft, arms loose at her sides with the hands half closed, the hood level, looking ahead.',
      'Run, contact: leaning forward about 25 degrees, the front leg reaching far ahead with the heel about to touch, the back leg stretched out behind, the arms pumping (the near arm back, the far arm forward), fists loose.',
      'Run, passing: the same lean, the standing leg bent under her, the other knee driving forward and up, the body at its lowest.',
      'Jump, rising: the body stretched long and upright, one knee lifted, the other leg trailing straight down, both arms thrown up and forward, the hood tipped up.',
      'Falling: the legs reaching down and slightly apart, knees a little bent, the arms raised out and up for balance, the hood tipped down to look where she will land.',
      'Dash: the whole body thrown flat and forward like a dart, head and chest leading, the near arm stretched ahead, the far arm and both legs streaming straight back, the body almost horizontal.',
      'Wall slide: she faces right, pressed against a wall that would stand at the right edge of her body (do not draw the wall). The near hand flat high on the wall, both boot soles braced against it with the knees bent, the hips held away, her head turned back to look over her shoulder to the left.',
      'Landing: a deep crouch, both boots flat on the ground line, knees wide, one hand touching the ground between her feet, the other arm back for balance, the hood dipped.',
    ]),
  },
  {
    id: 'H2', group: 'ground', file: 'hero_idle', title: 'Idle (loop)', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Standing, breathing, never frozen. 8 drawings, 64 ticks a loop.',
    anims: [anim('idle', true, [8, 8, 8, 8, 8, 8, 8, 8])], grounded: 'all',
    ...frames('TASK: her idle, a seamless loop, strict side view facing right. She stands easy with her weight on the back leg, arms loose, hands half closed. Slow breathing, small shifts of weight. Her boots do not move.', [
      'At rest, breathing in: the chest and shoulders starting to rise.',
      'Breathing in: the shoulders higher, the jacket hem lifting a little, the hood level.',
      'Top of the breath: the chin up a touch, the fingers of the near hand opening.',
      'Breathing out: the shoulders settling, the knees softening.',
      'The weight easing onto the front leg, the hips shifting a few pixels, the near hand closing again.',
      'Low point of the breath: the shoulders at their lowest, the hood dipped a degree or two.',
      'The weight easing back, the far hand flexing.',
      'Leading back into frame 1: the breath about to rise.',
    ]),
  },
  {
    id: 'H3', group: 'ground', file: 'hero_run', title: 'Run (loop)', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'A sprint: leaning well forward, long reaching strides. Two strides a loop, 8 drawings, 24 ticks. She covers 4 tiles a loop.',
    // lean: degrees prep.py tips the painted frames forward, for a sheet painted too upright. The sheet in use was
    // painted from this card and needs none.
    anims: [anim('run', true, [3, 3, 3, 3, 3, 3, 3, 3])], grounded: 'all', lean: 0,
    // pin: her neck is held this many px ahead of the cell's centre in every frame. lift: frames (1-based) raised off
    // the ground by this many px, the two where both boots are in the air.
    pin: 36, lift: { 4: 14, 8: 14 },
    ...frames('TASK: her run, a seamless loop of two strides, strict side view facing right. A flat-out sprint. THE LEAN: her whole torso tips forward about 35 degrees from upright and stays there in every frame, the hood leading. THE STRIDE: long and low; at each contact her two boots are about 300 px apart (nearly her own height). THE LEGS MUST SWAP: she has a NEAR leg (the one closer to the viewer, drawn in the normal suit colour, overlapping the other) and a FAR leg (behind it, drawn clearly darker, with a darker boot). Frames 1–4 are the stride where the NEAR leg lands in front; frames 5–8 are the other stride, where the FAR leg lands in front. Frames 5–8 are NOT copies of frames 1–4: the legs and the arms have changed places. In frames 3 and 7 the two knees pass each other directly under her hips: this passing pose is what makes the swap read, do not skip it. The arms pump opposite the legs: when the near leg is forward the near arm is back. Her head stays almost level. She runs on the spot in the middle of the cell.', [
      'Contact, near leg: the NEAR leg reaching far ahead, almost straight, heel touching the ground line; the FAR leg stretched far behind with only the toe down; the boots about 300 px apart; the near arm driven back, the far arm forward.',
      'Down, near leg: the weight on the NEAR leg, its knee bent deep under her chest, the body at its lowest; the FAR leg behind her with the heel kicked up high.',
      'Passing, near leg standing: the NEAR leg under her hips, pushing; the FAR knee swinging forward and passing right beside the near knee, the far foot tucked up under her; both knees together under the hips; the arms crossing at her sides.',
      'Flight: the NEAR leg now stretched long BEHIND her after the push, toe pointed; the FAR knee punched high and FORWARD; both boots off the ground; the far arm back, the near arm forward.',
      'Contact, far leg: the FAR (darker) leg reaching far ahead, almost straight, heel touching the ground line; the NEAR leg stretched far behind, overlapping nothing, with only the toe down; the far arm driven back, the near arm forward. The mirror of frame 1 with the legs and arms exchanged.',
      'Down, far leg: the weight on the FAR leg, its knee bent deep; the NEAR leg behind her with the heel kicked up high, in front of the far leg in the drawing.',
      'Passing, far leg standing: the FAR leg under her hips, pushing; the NEAR knee swinging forward and passing right beside it, the near foot tucked up; both knees together under the hips; the arms crossing.',
      'Flight: the FAR leg stretched long BEHIND her; the NEAR knee punched high and FORWARD; both boots off the ground: it leads back into frame 1.',
    ]),
  },
  {
    id: 'H4', group: 'ground', file: 'hero_run_ends', title: 'Run: start, stop and turn', size: EIGHT, attach: ['Your approved H1', 'Your approved H3 (the run)', 'A'],
    about: 'Frames 1–2: the start. 3–5: the stop. 6–8: the turn. She moves at full speed the instant the stick moves, so these are short: they dress the change, they do not delay it.',
    anims: [anim('runStart', false, [2, 2]), anim('runStop', false, [2, 3, 3]), anim('turn', false, [2, 2, 2])], grounded: 'all',
    ...frames('TASK: three short transitions for her run, strict side view. In frames 1–5 she faces right. Frames 6–8 are a turn that ENDS facing right: she was running to the left and plants to go right.', [
      'Start: from standing, the body dropping and tipping far forward, the back leg loading, the arms cocked.',
      'Start: exploding forward, the back leg driving straight, the front knee up: it leads into the run\'s frame 4.',
      'Stop: the front heel digging in ahead of her, the body leaning BACK against the speed, the arms thrown forward.',
      'Stop: sliding on both soles, knees bent, the body coming upright, the arms dropping.',
      'Stop: nearly standing, the weight settling onto the back leg: it leads into the idle.',
      'Turn: her body still faces LEFT but leans to the right, away from where she was going; the left foot planted far out to the left as a brake, the head already turned to the right.',
      'Turn: the hips swinging round to face the viewer, low, both knees bent, one hand near the ground.',
      'Turn: facing right now, low, pushing off: it leads into the run\'s frame 4.',
    ]),
  },
  {
    id: 'H5', group: 'air', file: 'hero_air', title: 'Jump, fall and land', size: TWELVE, attach: ['Your approved H1', 'A'],
    about: 'Frames 1–3: rising (the last one holds). 4–5: the top of the jump (the last holds). 6–8: falling (a loop). 9–10: landing. 11–12: a hard landing after a long fall. The jump leaves the ground on the very tick the button goes down, so there is no crouch before it.',
    anims: [anim('rise', false, [2, 3, 4]), anim('apex', false, [3, 4]), anim('fall', true, [3, 3, 3]), anim('land', false, [2, 3]), anim('hardLand', false, [4, 5])],
    grounded: [9, 10, 11, 12],
    ...frames('TASK: her jump, fall and landings, strict side view facing right. In the air frames (1–8) her hips stay at about y = 290; in the landing frames (9–12) her soles are on the ground line.', [
      'Take-off, already in the air: the body stretched as long as it goes, the legs straight down with the toes pointed, both arms thrown up, the hood tipped up.',
      'Rising: one knee drawing up, the arms opening forward, the body still long.',
      'Rising, slowing (this one holds): the front knee high, the back leg trailing, the arms out in front, relaxed.',
      'The top: the body compact and light, both knees tucked, the arms out to the sides for balance, the hood level.',
      'Tipping over (this one holds): the legs starting to unfold downward, the hood dipping to look down, the arms lifting.',
      'Falling: the legs reaching down, slightly apart, the arms raised out and up, the jacket hem lifting.',
      'Falling: the same pose, the arms a little higher, the knees a little more bent, the hem flapping.',
      'Falling: the arms and hem between the last two: it leads back into frame 6.',
      'Landing: both boots flat on the ground line, the knees bending deep, the arms swinging down.',
      'Landing: rising out of the crouch, nearly upright: it leads into the idle or the run.',
      'Hard landing: a very deep crouch, one hand slammed to the ground between her boots, the other arm thrown back, the head down.',
      'Hard landing: pushing up off the hand, the head lifting: it leads into frame 10.',
    ]),
  },
  {
    id: 'H6', group: 'air', file: 'hero_dash', title: 'The dash', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Frame 1: the burst. 2–4: the dash itself (a loop; the dash lasts 13 ticks and crosses 5 tiles). 5–6: coming out of it on the ground. 7–8: coming out of it in the air.',
    anims: [anim('dash', true, [2, 3, 3, 3], { loopFrom: 1 }), anim('dashEnd', false, [3, 3]), anim('dashEndAir', false, [3, 3])],
    grounded: [5, 6],
    ...frames('TASK: her dash, strict side view facing right. She throws herself flat and forward like a dart. In frames 1–4 and 7–8 her hips are at about y = 330 (the dash keeps her at the height she started at, low to the ground); in frames 5–6 her soles are on the ground line. No speed lines, no glow, no afterimages: the game adds them.', [
      'The burst: the body snapping from upright to horizontal, the chest already forward, the back leg kicking off, the arms sweeping back.',
      'Dash: the body flat and stretched, head and chest leading, the near arm reaching ahead, the far arm and both legs streaming straight back, the boots together.',
      'Dash: the same line, the legs scissored a little, the jacket hem rippling.',
      'Dash: the same line, the legs together again, the near hand opening: it leads back into frame 2.',
      'Out on the ground: the front boot stamping down ahead as a brake, the body swinging upright, the arms forward.',
      'Out on the ground: low and balanced, both boots down, ready to run: it leads into the run or the idle.',
      'Out in the air: the body swinging upright, the knees coming up under her, the arms opening.',
      'Out in the air: upright, the legs unfolding: it leads into the fall.',
    ]),
  },
  {
    id: 'H7', group: 'air', file: 'hero_wall', title: 'Wall slide and wall kick', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Frames 1–2: catching the wall. 3–5: sliding down it (a loop). 6–8: the kick away. The game flips the sheet for walls on her left.',
    anims: [anim('wallCatch', false, [2, 3]), anim('wallSlide', true, [5, 5, 5]), anim('kick', false, [2, 2, 3])],
    ...frames('TASK: her wall slide and wall kick, strict side view. The wall is a vertical line at x = ' + WALL + ' in every cell, just right of her body: do NOT draw it, but her hand and boot soles touch exactly that line in frames 1–6. Her hips stay at about y = 300. In frames 1–5 her body faces right, toward the wall. Frames 6–8 are the kick: she springs away to the LEFT and ends facing left.', [
      'Catch: arriving at the wall, the near hand slapping flat against it high up, the front boot touching it, the body still swinging in.',
      'Catch: both soles braced on the wall with the knees bent, the hips held away from it, the head turning back to look over her shoulder to the left.',
      'Slide: braced on both soles and one hand, looking back over her shoulder, the free arm hanging loose; the jacket hem lifting as she slides down.',
      'Slide: the same pose, the hand a little lower on the wall, the knees a little straighter.',
      'Slide: between the last two: it leads back into frame 3.',
      'Kick: the knees folding tight against the wall, the body coiled, the head and chest already turned to the left.',
      'Kick: the legs driving straight off the wall, the body stretched out to the left and up, the arms reaching left.',
      'Kick: flying up and to the left, facing left, one knee coming up: it leads into the jump\'s rising frames.',
    ]),
  },
  {
    id: 'H8', group: 'air', file: 'hero_double', title: 'The second jump', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Frames 1–2: gathering (she hangs in the air for 4 ticks). 3–8: the kick off nothing and a forward flip, then out into the rise. 17 ticks in all.',
    anims: [anim('double', false, [2, 2, 2, 2, 2, 2, 2, 3])],
    ...frames('TASK: her second jump in mid-air, strict side view facing right. A tight gather, then a stamp downward off nothing and one fast forward somersault. Her hips stay at about y = 290 in every frame. No ring, no flash, no glow under her boots: the game adds them.', [
      'Gather: the knees snapping up to her chest, the arms pulled in, the hood dipped.',
      'Gather: tighter still, a ball, the boots together under her.',
      'Stamp: both legs driving straight down as if off a step, the body shooting up long, the arms thrown up.',
      'Flip: tucking forward, the head going down and forward, the knees coming up behind.',
      'Flip: upside down in a tight tuck, the boots at the top, the hood at the bottom.',
      'Flip: three quarters round, the boots coming down ahead of her, the back to the ground.',
      'Flip: nearly upright again, opening out, the arms spreading.',
      'Upright and long, one knee up, the arms forward: it leads into the jump\'s rising frames.',
    ]),
  },
  {
    id: 'H9', group: 'fight', file: 'hero_punch', title: 'The two punches', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'The first two hits of her string. Frames 1–4: a lead jab. 5–8: a rear cross. Each is 11 ticks: it lands on tick 3.',
    anims: [anim('jab1', false, [2, 3, 3, 3]), anim('jab2', false, [2, 3, 3, 3])], grounded: 'all',
    ...frames('TASK: two fast punches, strict side view facing right. She fights like a street boxer who is also a sprinter: the whole body goes into every hit, the hips and shoulders turning, the back heel lifting. Both boots stay on the ground line. No trails, arcs, flashes or impact marks: the game adds them.', [
      'Jab, loading: a low fighting stance, knees bent, the lead (near) fist drawn back to her ribs, the far hand guarding her chin, the weight sinking onto the back leg.',
      'Jab, contact: the lead fist shot straight out at shoulder height, the arm at full stretch, the shoulder rolled forward behind it, the front foot stepping in, the back leg driving, the hood thrown forward. The clearest silhouette of the four.',
      'Jab, overshoot: the fist still out but the elbow starting to bend, the body past balance over the front knee, the jacket hem swinging forward.',
      'Jab, back: the fist snapping halfway back, the far shoulder already turning in for the next hit.',
      'Cross, loading: the hips and shoulders wound back, the rear (far) fist cocked by her jaw, the lead hand pulled in as a guard, the back heel up.',
      'Cross, contact: the rear fist driven straight through at chin height, the hips and shoulders turned fully so her chest faces the viewer, the back leg straight, the back heel high, the lead fist tucked at her cheek.',
      'Cross, overshoot: the punching shoulder past her front knee, the fist dropping a little, the hood and hem swinging round after the turn.',
      'Cross, back: recoiling into the stance, both hands coming up: it leads into the spin kick or the idle.',
    ]),
  },
  {
    id: 'H10', group: 'fight', file: 'hero_spinkick', title: 'The spin kick', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'The string\'s finisher: a full spinning back kick. 8 drawings, 17 ticks; it lands on tick 5 and sends things flying.',
    anims: [anim('kick3', false, [2, 2, 3, 2, 2, 2, 2, 2])], grounded: 'all',
    ...frames('TASK: a spinning back kick, strict side view, starting and ending facing right. She turns her back to the target, whips round on the front foot and drives the heel of the other boot straight out at chest height. The big boot with its pink sole is the star: keep it large and clear. The standing boot stays on the ground line in every frame. No trails or impact marks: the game adds them.', [
      'Wind: from the stance, the front foot pivoting, the shoulders turning away to the left, the arms wrapping in tight, the head already looking back over the shoulder at the target.',
      'Turned: her back to the viewer, coiled low on the standing leg, the kicking knee lifted and folded tight against her body.',
      'Contact (held longest): the kicking leg shot out straight to the right at chest height, heel first, the pink sole facing the target; the body leaning far back to the left in one line with the leg; the arms flung out for balance. The clearest silhouette on the sheet.',
      'Overshoot: the leg carrying past and a little upward, the hips following through, the hood and hem whipping round.',
      'The leg folding back at the knee, the body starting to come upright.',
      'The kicking foot coming down in front of her, the spin finishing, the arms closing.',
      'Landing in the stance, facing right, low, the knees absorbing it.',
      'Settling: rising toward standing: it leads into the idle.',
    ]),
  },
  {
    id: 'H11', group: 'fight', file: 'hero_riser', title: 'The rising kick and the air kick', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Frames 1–5: the rising kick, which takes her off the ground with it (18 ticks). 6–8: a flying side kick in the air (13 ticks).',
    anims: [anim('riser', false, [3, 3, 3, 4, 5]), anim('airKick', false, [2, 6, 5])], grounded: [1],
    ...frames('TASK: two kicks, strict side view facing right. In frame 1 her boots are on the ground line; in frames 2–8 she is in the air with her hips at about y = 290. No trails or impact marks: the game adds them.', [
      'Rising kick, crouch: a deep, fast crouch, both hands near the ground, the head up, looking at a target above and ahead.',
      'Rising kick, launch: springing up off both legs, the near knee driving up hard in front of her, the arms pulling down.',
      'Rising kick, contact: in the air, the near leg snapped straight up in a vertical split kick, the boot above her head with the pink sole up, the other leg pointing straight down, the body leaning back.',
      'Rising kick, over the top: the kicking leg carrying on over and back, the body following into a lazy backward lean, the arms opening.',
      'Rising kick, out: the legs coming together under her, upright in the air: it leads into the top of the jump.',
      'Air kick, chamber: in the air, the near knee pulled to her chest, the body turned side-on, the arms tight.',
      'Air kick, contact (held longest): a flying side kick: the near leg straight out to the right, heel first, the pink sole facing the target, the other leg tucked under her, the body leaning back along the line of the kick, the arms flung back.',
      'Air kick, back: the leg folding in, the body coming upright: it leads into the fall.',
    ]),
  },
  {
    id: 'H12', group: 'fight', file: 'hero_dive_slide', title: 'The dive kick and the slide', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Frames 1–3: the dive kick; she hangs for 4 ticks, then frames 2–3 loop as she drives down. 4–5: its landing. 6–8: the slide; frames 7–8 loop while it lasts.',
    anims: [anim('dive', true, [4, 3, 3], { loopFrom: 1 }), anim('diveLand', false, [3, 3]), anim('slide', true, [3, 4, 4], { loopFrom: 1 })], grounded: [4, 5, 6, 7, 8],
    ...frames('TASK: her dive kick and her slide, strict side view facing right. In frames 1–3 she is in the air with her hips at about y = 290; in frames 4–8 she is on the ground line. No trails, dust or impact marks: the game adds them.', [
      'Dive, hang: in the air, tucked tight, the kicking leg cocked, looking down and forward at where she will land.',
      'Dive: the near leg locked straight, pointing down and forward at 45 degrees with the heel leading and the pink sole showing, the other leg folded, the body in one straight line behind the kick, the arms swept back.',
      'Dive: the same line, the jacket hem and hood pulled back harder, the arms a little higher: it leads back into frame 2.',
      'Dive landing: a deep one-knee crouch, the kicking boot planted flat, one fist on the ground, the head down.',
      'Dive landing: pushing up out of the crouch, the head lifting: it leads into the idle or the run.',
      'Slide, dropping in: from a run, the hips dropping and the legs shooting forward, one hand reaching back toward the ground.',
      'Slide: low along the ground, the near leg straight out ahead with the boot leading, the other knee bent up, leaning back on one hand that trails on the ground behind her, the hood level, looking ahead. Her whole body is under 170 px tall here.',
      'Slide: the same pose, the trailing hand lifted a little, the jacket hem fluttering back: it leads back into frame 7.',
    ]),
  },
  {
    id: 'H13', group: 'gun', file: 'hero_gun', title: 'Shot, charge and blast, standing', size: EIGHT, attach: ['Your approved H1', 'A'], character: GUN_CHARACTER,
    about: 'Frames 1–3: a quick shot; the bolt leaves on the tick the button goes down, so frame 1 is already firing. 4–5: holding the charge (a loop). 6–8: the blast, which shoves her back.',
    // feet: prep.py centres her boots this far (px) from the middle of the cell, so raising the gun does not slide her
    anims: [anim('shoot', false, [2, 3, 4]), anim('charge', true, [4, 4]), anim('blast', false, [3, 4, 5])], grounded: 'all', feet: 0,
    ...frames('TASK: her pistol on the ground, strict side view facing right. Both boots on the ground line. In frames 1, 3, 4 and 5 the pistol is level and its muzzle tip is at about x = 423, y = 246 (chest height, at arm\'s length): the game starts its bolt there. No muzzle flash, bolt, glow, smoke or shell: the game adds them.', [
      'Shot, firing: a side-on duellist\'s stance, feet about 150 px apart, knees soft, the near arm locked straight out with the pistol level, the far hand tucked at her chest, the head low behind the sights, the hood level.',
      'Shot, kick: the pistol kicked up about 20 degrees, the elbow giving a little, the near shoulder rocked back, the hood nodding back, the jacket hem swinging forward.',
      'Shot, settled (this one holds): the pistol level again at full reach, the body still, looking down the barrel: it leads into the idle.',
      'Charge: braced for the big one. Both hands on the pistol, held out level, the knees bent deeper, the back foot dug in, the body leaning forward into the gun, the head down behind it.',
      'Charge: the same pose with the strain showing: the pistol 6 px higher, the shoulders up, the hood edge and jacket hem fluttering back: it leads back into frame 4.',
      'Blast, firing: both arms locked straight, the pistol level, and the whole body driven back by it: the torso leaning back about 15 degrees, the front heel planted with the toes lifting, the hood thrown back. The biggest silhouette of the sheet.',
      'Blast, kick: both arms thrown up to 45 degrees with the pistol pointing up and forward, the back arched, sliding backward on both soles, the back knee bent deep, the hem flying forward.',
      'Blast, recover: the near arm dropping the pistol back toward level, the far hand letting go, the body straightening: it leads into the idle.',
    ]),
  },
  {
    id: 'H14', group: 'gun', file: 'hero_gun_run', title: 'Run and gun (loop)', size: EIGHT, attach: ['Your approved H1', 'Your approved H3 (the run)', 'A'], character: GUN_CHARACTER,
    about: 'The run with the pistol held out: she fires and charges without slowing. The game swaps between this and the plain run on the same frame, so the legs must match H3 frame for frame.',
    anims: [anim('gunRun', true, [3, 3, 3, 3, 3, 3, 3, 3])], grounded: 'all', lean: 0, pin: 36, lift: { 4: 14, 8: 14 },
    ...frames('TASK: her run from the attached sheet H3, redrawn with the pistol out, strict side view facing right. COPY THE LEGS, HIPS AND STRIDE OF H3 EXACTLY, frame for frame: the same foot in front, the same reach, the same two flight frames. Change only the body above the belt: the torso leans forward a little less (about 25 degrees), the near arm is locked straight out ahead with the pistol level at chest height, the far arm pumps as in H3, the head is up, looking down the barrel. The pistol stays almost still while she runs: it rises and falls no more than 8 px across the loop. No muzzle flash or bolts.', [
      'As H3 frame 1 below the belt; pistol level at full reach.',
      'As H3 frame 2 below the belt; pistol 4 px lower.',
      'As H3 frame 3 below the belt; pistol level.',
      'As H3 frame 4 below the belt (flight); pistol 4 px higher.',
      'As H3 frame 5 below the belt; pistol level.',
      'As H3 frame 6 below the belt; pistol 4 px lower.',
      'As H3 frame 7 below the belt; pistol level.',
      'As H3 frame 8 below the belt (flight); pistol 4 px higher: it leads back into frame 1.',
    ]),
  },
  {
    id: 'H15', group: 'gun', file: 'hero_gun_air', title: 'Shooting in the air and off a wall', size: EIGHT, attach: ['Your approved H1', 'Your approved H7 (the wall)', 'A'], character: GUN_CHARACTER,
    about: 'Frames 1–3: a shot in the air (the last holds). 4–5: the blast in the air (the last holds). 6–8: a shot from the wall slide, fired away from the wall (the last holds). The game flips the sheet for walls on her left.',
    // pin by frame: where prep.py holds her neck (px from the middle of the cell) in the air frames
    anims: [anim('airShoot', false, [2, 3, 4]), anim('airBlast', false, [4, 8]), anim('wallShoot', false, [2, 3, 4])], pin: { 1: 0, 2: -8, 3: -8, 4: -44, 5: -60 },
    ...frames('TASK: her pistol off the ground, strict side view. Frames 1–5: in the air, facing right, her hips at about y = 290. Frames 6–8: sliding down a wall that is a vertical line at x = ' + WALL + ', just right of her body, as in the attached sheet H7: do NOT draw the wall, but her far hand and both boot soles touch exactly that line; her body faces the wall and she fires to the LEFT, away from it. No muzzle flash, bolt, glow or smoke: the game adds them.', [
      'Air shot, firing: the knees loosely tucked, one higher than the other, the near arm locked straight out with the pistol level at chest height, the far arm thrown back for balance, the head behind the sights.',
      'Air shot, kick: the pistol kicked up about 20 degrees, the shoulders rocked back, the legs swinging a little forward under her.',
      'Air shot, settled (this one holds): the pistol level again, the legs starting to unfold downward.',
      'Air blast, firing: both hands on the pistol, both arms locked straight and level, the body folding back around the shot: the back rounded, both legs thrown forward under the gun, the hood thrown back.',
      'Air blast, kick (this one holds): the arms thrown up to 45 degrees, the body leaning well back, the legs trailing out in front, the jacket hem and hood blown back.',
      'Wall shot, firing: on the wall as in H7\'s slide: both soles and the far hand on the wall line, knees bent, hips held away from it. Her chest is turned out toward the viewer and her head is turned to the LEFT; the near arm is locked straight out to the LEFT with the pistol level at chest height.',
      'Wall shot, kick: the same hold on the wall; the pistol kicked up about 20 degrees, the near shoulder rocking back toward the wall, the hood nodding.',
      'Wall shot, settled (this one holds): the pistol level again, pointing left, her eyes down the barrel: it leads back into the wall slide.',
    ]),
  },
  {
    id: 'H16', group: 'sword', file: 'hero_sword', title: 'The first two cuts', size: EIGHT, attach: ['Your approved H1', 'A'], character: SWORD_CHARACTER,
    about: 'The first two cuts of her sword string. Frames 1–4: a flat cut from behind her to in front. 5–8: a rising backhand. Each is 13 ticks and lands on tick 4.',
    anims: [anim('slash1', false, [3, 3, 3, 4]), anim('slash2', false, [3, 3, 3, 4])], grounded: 'all', feet: 0,
    ...frames('TASK: two sword cuts, strict side view facing right. She cuts with her whole body: the hips and shoulders turn through every cut, the blade arrives last. One hand (the near one) on the hilt for the first cut, both for the second. Both boots stay on the ground line. In the contact frames the blade is at full reach in front of her, its tip about 230 px ahead of her chest. No trails, arcs or flashes: the game adds them.', [
      'Cut 1, drawing: a low stance turned away from the target, the near hand at her far hip gripping the hilt, the blade lit and pointing back and down behind her, the far hand out in front for balance, the hood turned to look ahead.',
      'Cut 1, contact: the blade whipped round flat at chest height and now pointing straight ahead at full reach, the near arm straight, the shoulders turned fully through, the front foot stepped in, the back heel up. The clearest silhouette of the four.',
      'Cut 1, through: the blade carried on past the target, pointing ahead and down, the body over the front knee, the far arm swung back, the jacket hem and hood swinging round after the turn.',
      'Cut 1, turning over: the wrist rolling the blade over so it points down beside her front leg, both hands coming onto the hilt, the hips already winding for the next cut.',
      'Cut 2, loading: both hands low at her near hip, the blade pointing down and back, the knees bent deep, the body coiled low.',
      'Cut 2, contact: both arms driving up and forward, the blade rising through chest height and pointing ahead and up at 45 degrees, the legs pushing straight, the front heel lifting.',
      'Cut 2, through: the blade high above and ahead of her head, the arms nearly straight, the body stretched tall, up on the balls of both feet, the hem lifting.',
      'Cut 2, settling: the blade drawn back above her far shoulder with both hands, the elbows bent, the weight dropping onto the back leg: it leads into the finishing cut or the idle.',
    ]),
  },
  {
    id: 'H17', group: 'sword', file: 'hero_sword_finish', title: 'The finishing cut', size: EIGHT, attach: ['Your approved H1', 'A'], character: SWORD_CHARACTER,
    about: 'The third cut: a leaping overhead cut that carries her more than a tile forward and lands on tick 6. One animation of 8 drawings, 21 ticks.',
    anims: [anim('slash3', false, [2, 3, 2, 2, 3, 3, 3, 3])], grounded: [1, 4, 5, 6, 7, 8], feet: 0, lift: { 2: 36, 3: 44 },
    ...frames('TASK: her finishing sword cut, strict side view facing right. A short leap forward with the blade coming over the top in both hands and down to the ground in front of her. The game moves her forward: draw every frame in the middle of its cell. No trails, arcs, flashes or ground cracks: the game adds them.', [
      'Winding up: both hands on the hilt above her far shoulder, the blade pointing up and back, the knees bent, the weight on the back foot, the hood up, eyes on the target.',
      'Leaping: both boots just off the ground (about 30 px), the knees tucked, the arms lifting the blade straight up overhead, the body arched back like a drawn bow.',
      'The top: still off the ground, the blade vertical above her head at full stretch, the chest open, the legs trailing.',
      'Contact: the front boot slamming down flat, the arms driving the blade over and down so it points ahead and slightly up, at head height, the body folding forward, the back leg still in the air behind her.',
      'Through: the blade driven down until its tip touches the ground line far in front of her, both arms straight, a deep lunge on the front knee, the back knee almost on the ground, the hood thrown forward. The biggest silhouette of the sheet.',
      'Held: the same deep lunge, the blade tip still on the ground, her head lifting to look ahead, the hem and hood settling.',
      'Rising: drawing the blade back toward her with one hand, the back foot stepping up under her, the body coming up.',
      'Standing: nearly upright, the blade lowered beside her near leg pointing down and forward: it leads into the idle.',
    ]),
  },
  {
    id: 'H18', group: 'sword', file: 'hero_sword_air', title: 'The air spin cut and the dash cut', size: EIGHT, attach: ['Your approved H1', 'A'], character: SWORD_CHARACTER,
    about: 'Frames 1–4: one full turn in the air with the blade out, cutting all round her. 5–8: the dash cut: she fires this during a dash and flies on with the blade leading; frames 5–6 play while she flies, 7–8 as she comes out of it.',
    anims: [anim('airSlash', false, [2, 4, 4, 5]), anim('dashSlash', false, [2, 4, 5, 6])],
    ...frames('TASK: her two flying sword moves, strict side view facing right. In every frame she is in the air with her hips at about y = 290. No trails, arcs, speed lines or flashes: the game adds them.', [
      'Spin cut, starting: the knees tucked, the body twisting, both hands on the hilt at her far hip, the blade pointing back behind her.',
      'Spin cut, front: the blade swung round to point straight ahead at full reach, level, the arms straight, the legs tucked tight under her, her chest toward the viewer.',
      'Spin cut, back: half a turn on: we see her BACK, the hood from behind, the blade pointing straight out behind her (to the left), level, the legs still tucked.',
      'Spin cut, coming round: facing right again, the blade low in front of her pointing ahead and down, the legs unfolding: it leads into the fall.',
      'Dash cut, drawing: her dash pose: the body laid out nearly flat, head first, the legs straight out behind; the near hand at her far hip on the hilt, the blade just lit and pointing back along her body.',
      'Dash cut, cutting: the same flat flying body, the near arm now thrown straight out ahead with the blade level and pointing forward, leading her like a lance, the far arm swept back along her side.',
      'Dash cut, through: the blade swept on past, pointing down and back beside her, the body starting to rise, the knees coming forward under her.',
      'Dash cut, out: nearly upright in the air, the knees bent, the blade held low and back: it leads into the fall or the run.',
    ]),
  },
  {
    id: 'H19', group: 'grapple', file: 'hero_grapple', title: 'The grapple', size: EIGHT, attach: ['Your approved H1', 'A'],
    about: 'Frames 1–2: throwing the line. 3–4: being pulled along it (a loop). 5–6: hanging from the anchor (a loop). 7–8: thrown on past the anchor. The line comes from the back plate of her near glove; the game draws it.',
    anims: [anim('grapThrow', false, [1, 2]), anim('grapReel', true, [3, 3]), anim('grapHang', true, [8, 8]), anim('fling', false, [3, 4])],
    ...frames('TASK: her grapple, strict side view facing right. She is in the air in every frame. DO NOT DRAW THE LINE, the anchor, or any glow: the game adds them. Her hands are empty; the light on the back of her near glove is lit. In frames 1–4 and 7–8 her hips are at about y = 290. In frames 5–6 she hangs at full stretch: her boot soles are on the ground line (y = 448) and her raised near fist is straight above her head at about x = 256, y = 62.', [
      'Throw: the near arm punched up and forward at 45 degrees, the fist closed and the glove\'s back plate toward the target, the far arm thrown back, the body twisted behind the throw, the knees loosely bent, the hood looking up along the arm.',
      'Throw, caught: the same arm now pulled taut and straight, the shoulder yanked up toward it, the body starting to lift and stretch after it, the legs trailing.',
      'Pulled: flying up and forward along a 45-degree line, the near arm straight out ahead along that line, the body stretched long behind it like a diver, the legs together and trailing, the far arm swept back, the hood and jacket hem blown back.',
      'Pulled: the same line, the legs a little apart and the hem flapping the other way: it leads back into frame 3.',
      'Hanging: straight down from her raised near fist at full stretch, the far arm loose at her side, the legs together with the knees slightly bent, swung a little forward (to the right), the hood tilted up to look at her hand.',
      'Hanging: the same hold, the legs swung a little back (to the left), the far arm drifting out: it leads back into frame 5.',
      'Thrown on, letting go: the near hand opening and sweeping down past her hip, the body tucking, the knees coming up, the hood forward: she is flung up and forward.',
      'Thrown on, flying: a tight forward tuck opening out, the arms spread for balance, the legs starting to reach forward: it leads into the top of the jump.',
    ]),
  },
];

module.exports = { CELL, GROUND, CENTRE, SHRINK, WALL, PALETTE, CHARACTER, SHEETS };

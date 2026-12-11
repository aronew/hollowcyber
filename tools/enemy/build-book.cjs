#!/usr/bin/env node
// Builds the enemy book from tools/enemy/roster.cjs:
//   docs/enemy-motion-book.html  one prompt card per enemy for GPT Sol, each with its concept picture and a copy button
//   art/enemies/motion.json      the timing of every animation, for the game
//   design/enemies.md            the roster as a design page
// Run: node tools/enemy/build-book.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), M = require('./roster.cjs');
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'design', 'biomes.json'), 'utf8'));
const places = plan.tiers.flatMap(t => t.biomes), placeName = id => places.find(b => b.id === id).name;
const tiles = px => (px / M.TILE).toFixed(1);

const STYLE = e => [
  'STYLE AND TECHNICAL RULES (they apply to everything in this request)',
  'These images become the sprites of one enemy in a 2D side-view platformer, so the technical rules matter as much as the look.',
  '',
  'Look',
  '- Match the attached concept picture exactly: the same creature, colours, proportions and thick dark outline. Clean flat cel style with bold shapes: a base colour, one shadow and one small highlight per material. No gradients, no airbrush, no texture, no fine detail.',
  '- The game shrinks every cell 8 times, so every shape must still read when the whole figure is about ' + Math.round(Math.max(...e.size) / 8) + ' pixels across.',
  '- Strict side view facing RIGHT, like a 2D platformer: no perspective, no camera tilt, no floor plane, no three-quarter view. If the concept faces another way, turn it to face right.',
  '- Even, neutral light. No cast shadow, no ground shadow, no rim light, no glow, no halo, no coloured haze behind the figure, no motion blur, no speed lines: the game adds all light and effects.',
  '',
  'Canvas',
  '- Exact canvas: 2048×1024 px, 4 columns × 2 rows of 512-px cells.',
  '- One drawing per cell, read left to right, top to bottom. Each drawing stays whole inside its own cell with clear space around it.',
  e.air
    ? '- Place: it is in the air. Its body is centred on x = 256, y = 256 in every cell (x and y count from the cell\'s top left corner). The game moves it; the drawing does not drift.'
    : e.wall
      ? '- Place: the wall it climbs is the line x = 400 in every cell (x and y count from the cell\'s top left corner), and its body is centred on y = 256. In the last frame it lies on the ground line y = 448.'
      : '- Place: the point between its feet is at x = 256, y = 448 in every cell (x and y count from the cell\'s top left corner). Its feet rest on that line whenever it is on the ground. The game moves it; the drawing does not drift.',
  '- Size: about ' + e.size[0] + ' px wide and ' + e.size[1] + ' px tall in its normal pose, and the same scale in every cell.',
  '- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper, black, or a scene behind it. If transparency is impossible, use one flat pure green #00FF00 background with no gradient, noise or shadow.',
  '- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.',
  '- No other characters, no scenery, no ground, no wall, no projectiles.',
].join('\n');

const MOTION = [
  'THE MOTION STANDARD (stiff sheets are rejected)',
  '- These frames play in order. The number in brackets before each frame is how many ticks it shows for; a tick is one fiftieth of a second.',
  '- Every frame is a new drawing: no two frames on the sheet are copies.',
  '- The warning pose before an attack is the clearest drawing on the sheet: it must read at a glance as "about to strike", and look different from every other frame when filled solid black.',
  '- Squash and stretch, keeping its volume. Soft parts (flesh, cloth, tails, tendrils) lag a frame behind the body and overshoot when it stops.',
  '- Loops: the last frame of a loop leads back into its first without a hitch.',
].join('\n');

function prompt(e) {
  const ticks = e.anims.flatMap(x => x.ticks);
  return [STYLE(e), '', 'THE ENEMY: ' + e.name.toUpperCase() + ' (match the attached concept picture)', '- ' + e.keep, '- It is the same creature in every cell: the same size, colours and details. Only the pose changes.', '',
    MOTION, '', 'TASK: ' + e.name + ': ' + e.task, '',
    ...e.list.map((w, i) => `${i + 1}. (${ticks[i]}) ${w}`), '', 'ATTACHED: the concept picture of the ' + e.name + ' (' + e.slug + '.png).'].join('\n');
}

// ---- motion.json ---------------------------------------------------------------------------------------------
const sheets = M.ENEMIES.map(e => {
  let first = 0;
  const anims = e.anims.map(x => { const o = { ...x, first, count: x.ticks.length }; first += x.ticks.length; return o; });
  if (first !== 8 || e.list.length !== 8) throw new Error(`${e.id}: ${first} ticks and ${e.list.length} frames for 8 cells`);
  return { id: e.id, file: 'enemy_' + e.slug, name: e.name, type: e.type, home: e.home, also: e.also, tough: e.tough, size: e.size, air: !!e.air, wall: !!e.wall, cols: 4, rows: 2, anims };
});
fs.writeFileSync(path.join(ROOT, 'art', 'enemies', 'motion.json'), JSON.stringify({ cell: M.CELL, ground: M.GROUND, centre: M.CENTRE, shrink: M.SHRINK, sheets }, null, 1) + '\n');

// ---- design/enemies.md ---------------------------------------------------------------------------------------
const byPlace = places.map(b => [b, M.ENEMIES.filter(e => e.home === b.id), M.ENEMIES.filter(e => e.also.includes(b.id))]);
const painted = e => fs.existsSync(path.join(ROOT, 'art', 'enemies', 'sol', e.slug + '.png'));
const md = `# Enemies

Built by \`tools/enemy/build-book.cjs\` from \`tools/enemy/roster.cjs\`. Change the roster there, not here.

${M.ENEMIES.length} enemies, two for each way an enemy can behave. The concept art is in \`art/enemies/concept/\` (six sheets
and one cut-out picture per enemy). The animation prompts are in \`docs/enemy-motion-book.html\`. Painted sheets are
in \`art/enemies/sol/\`: ${M.ENEMIES.filter(painted).length} of ${M.ENEMIES.length} so far, and those are in the game.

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
${M.ENEMIES.map(e => `| ${e.id} | ${e.name} | ${e.type} | ${e.does} | ${tiles(e.size[0])} x ${tiles(e.size[1])} | ${e.tough || 'cannot be killed'} | ${placeName(e.home)} | ${e.also.map(placeName).join(', ')} |`).join('\n')}

"Blows" is how many of her jabs it takes. A sword cut or a charged blast counts for more.

## Who lives where

| Place | Its own | Also seen there |
|---|---|---|
${byPlace.map(([b, own, also]) => `| ${b.name} | ${own.map(e => e.name).join(', ') || (b.id === 'relay-town' ? 'none: the town is safe' : 'none')} | ${also.map(e => e.name).join(', ') || ''} |`).join('\n')}

Null Core and the Proving Stack stay nearly empty, as planned: a few visitors, and the Proving Stack's turrets.

## The drawings each one needs

Every enemy is one sheet of eight drawings (2048 x 1024, eight 512-px cells), shrunk eight times in the game like the
hero's.

| | Sheet | Animations (drawings) |
|---|---|---|
${M.ENEMIES.map(e => `| ${e.id} | \`enemy_${e.slug}.png\` | ${e.anims.map(x => `${x.name} (${x.ticks.length}${x.loop ? ', loop' : ''})`).join(', ')} |`).join('\n')}
`;
fs.writeFileSync(path.join(ROOT, 'design', 'enemies.md'), md);

// ---- the page ------------------------------------------------------------------------------------------------
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const thumb = e => { const p = path.join(ROOT, 'art', 'enemies', 'thumb', e.slug + '.jpg'); return fs.existsSync(p) ? 'data:image/jpeg;base64,' + fs.readFileSync(p).toString('base64') : ''; };
const colour = id => places.find(b => b.id === id).color;
const card = e => `<article class="card" id="${e.id}">
  <header><span class="id">${e.id}</span><h3>${esc(e.name)}</h3><span class="type">${esc(e.type)}</span>${painted(e) ? '<span class="save done">Painted · in the game</span>' : `<span class="save">Save as <code>enemy_${e.slug}.png</code></span>`}</header>
  <div class="row">${thumb(e) ? `<img src="${thumb(e)}" alt="${esc(e.name)} concept">` : ''}<div>
  <p>${esc(e.does)}</p>
  <dl><dt>Lives in</dt><dd><span class="sw" style="background:${colour(e.home)}"></span>${esc(placeName(e.home))}${e.also.length ? '; also ' + e.also.map(placeName).map(esc).join(', ') : ''}</dd>
  <dt>Size</dt><dd>${tiles(e.size[0])} × ${tiles(e.size[1])} tiles (she is 1.8 tall) · ${e.tough ? e.tough + (e.tough > 1 ? ' blows' : ' blow') : 'cannot be killed'}</dd>
  <dt>Attach</dt><dd><code>art/enemies/concept/${e.slug}.png</code></dd>
  <dt>In the game</dt><dd>${e.anims.map(x => `${x.name}: ${x.ticks.length}, ${x.ticks.reduce((p, q) => p + q, 0)} ticks${x.loop ? ', loop' : ''}`).join(' · ')}</dd></dl>
  <button class="copy" data-for="p-${e.id}">Copy prompt</button></div></div>
  <details><summary>Read the prompt</summary><pre id="p-${e.id}">${esc(prompt(e))}</pre></details>
</article>`;
const FIXES = [
  ['A glow or coloured haze is behind it', 'Remove the glow, halo and coloured haze around the figure. The background is fully transparent (or flat pure green #00FF00) right up to its outline.'],
  ['It changes between frames', 'It must be the same creature in every cell: the same size, colours and details as the concept picture. Only the pose changes. Redraw the frames that drift, keeping the poses.'],
  ['It is not facing right', 'Turn it to face right in every cell, in strict side view.'],
  ['The warning pose is weak', 'Make the warning pose bigger and clearer: push the whole body further into it, so that filled solid black it could not be mistaken for any other frame.'],
  ['It drifts around the cells', 'Keep the poses, but put it back in the same place in every cell: feet on the ground line y = 448 and centred on x = 256 (fliers centred on x = 256, y = 256).'],
  ['Some drawings are copies', 'Some frames are copies of others. Every frame must be a new drawing. Keep the poses and the canvas.'],
  ['Too much detail', 'Simplify: flat colour, three tones per material at most, bold shapes, a thick even outline. It is shrunk 8 times in the game.'],
  ['Effects are painted in', 'Remove every projectile, spark, cloud, steam, trail, speed line and ground shadow. The game adds them.'],
  ['Wrong number of cells, or frames cut by cell edges', 'Lay the sheet out again on the exact canvas: 2048×1024 px, eight 512-px cells, one whole drawing inside each with clear space around it, in the same order.'],
];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hollowcyber: the enemy book</title>
<style>
  :root { --bg:#0d0b11; --panel:#17141d; --line:#2c2733; --ink:#ece9f1; --dim:#a39cb0; --hot:#ff9a3d; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 920px; margin: 0 auto; padding: 28px 18px 80px; }
  h1 { font-size: 30px; margin: 0 0 6px; } h2 { font-size: 22px; margin: 44px 0 8px; padding-top: 14px; border-top: 1px solid var(--line); }
  h3 { font-size: 18px; margin: 0; } p { margin: 8px 0; } a { color: var(--hot); }
  .eyebrow { color: var(--hot); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; }
  .lead { color: var(--dim); max-width: 700px; }
  nav { display:flex; flex-wrap:wrap; gap:8px; margin: 18px 0 0; } nav a { text-decoration:none; border:1px solid var(--line); border-radius: 999px; padding: 4px 12px; font-size: 14px; color: var(--ink); }
  .scroll { overflow-x: auto; } table { width:100%; border-collapse: collapse; font-size: 14.5px; } th, td { text-align:left; padding: 7px 8px; border-bottom: 1px solid var(--line); vertical-align: top; } th { color: var(--dim); font-weight: 600; }
  td code, .save code, dd code { color: var(--hot); }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; margin: 14px 0; }
  .card header { display:flex; align-items:baseline; flex-wrap:wrap; gap: 10px; margin-bottom: 8px; }
  .id { background: var(--hot); color: #1a0d02; font-weight: 800; border-radius: 6px; padding: 1px 8px; font-size: 14px; }
  .type { color: var(--dim); font-size: 14px; } .save { margin-left:auto; color: var(--dim); font-size: 13.5px; }
  .row { display:flex; gap: 16px; flex-wrap: wrap; align-items:flex-start; } .row img { width: 170px; border-radius: 10px; border:1px solid var(--line); background:#0a090d; } .row > div { flex: 1 1 320px; min-width: 0; }
  dl { display:grid; grid-template-columns: 100px 1fr; gap: 4px 12px; margin: 10px 0 14px; font-size: 14.5px; } dt { color: var(--dim); } dd { margin:0; overflow-wrap: anywhere; }
  button.copy { background: var(--hot); color:#1a0d02; border:0; border-radius: 8px; padding: 10px 18px; font-weight: 700; font-size: 15px; cursor:pointer; min-height: 44px; }
  button.copy.done { background: #7be0a4; }
  details { margin-top: 12px; } summary { cursor:pointer; color: var(--dim); font-size: 14px; }
  pre { white-space: pre-wrap; word-break: break-word; background:#0a090d; border:1px solid var(--line); border-radius: 8px; padding: 12px; font: 13px/1.5 ui-monospace, Menlo, Consolas, monospace; color:#d8d3e2; max-height: 460px; overflow:auto; }
  ol, ul { padding-left: 22px; } li { margin: 5px 0; }
  .fix { border-top: 1px solid var(--line); padding: 10px 0; } .fix strong { display:block; } .fix button { margin-top: 6px; background:none; border:1px solid var(--line); color: var(--ink); border-radius: 8px; padding: 6px 12px; cursor:pointer; min-height: 36px; }
  .save.done { color: #7fe0a8; }
  .sw { display:inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -1px; margin-right: 5px; border:1px solid #0006; }
</style></head><body><main>
<div class="eyebrow">Hollowcyber · prompt book</div>
<h1>The enemy book</h1>
<p class="lead">${M.ENEMIES.length} enemies from your concept sheets, one animation sheet each. ${M.ENEMIES.filter(painted).length} are painted and in the game; ${M.ENEMIES.filter(e => !painted(e)).length} are left to paint (E21 to E40). Each card has the enemy's picture to attach and a prompt to copy. The timings are set so a finished sheet can go straight into the game.</p>
<nav><a href="#rules">The rules</a><a href="#table">The roster</a><a href="#where">Who lives where</a><a href="#workflow">How to use it</a><a href="#cards">The cards</a><a href="#fixes">If Sol falls short</a></nav>

<h2 id="rules">The rules</h2>
<ul>
  <li><strong>Each enemy asks one question</strong>, and the answer is one of her moves: jump it, get behind it, strike it from above, shoot it from far off, or wait for the opening.</li>
  <li><strong>Every attack has a warning pose</strong>, held long enough to act on. It is the most important drawing on each sheet.</li>
  <li><strong>No hit drawings.</strong> The game flashes an enemy white when it is struck, which leaves all eight cells for movement and attacks.</li>
  <li><strong>No effects in the drawings.</strong> Shots, spores, steam, the burst and all glow are the game's. Enemy shots are orange with a white core everywhere; hers are pink.</li>
  <li><strong>Same scale as the hero.</strong> Cells are 512 px and shrink 8 times; one tile is 176 px on the sheet and she is 320 px tall.</li>
</ul>

<h2 id="table">The roster</h2>
<div class="scroll"><table><tr><th></th><th>Name</th><th>Type</th><th>Size (tiles)</th><th>Blows</th><th>Home</th></tr>
${M.ENEMIES.map(e => `<tr><td><a href="#${e.id}">${e.id}</a></td><td>${esc(e.name)}</td><td>${esc(e.type)}</td><td>${tiles(e.size[0])} × ${tiles(e.size[1])}</td><td>${e.tough || '—'}</td><td><span class="sw" style="background:${colour(e.home)}"></span>${esc(placeName(e.home))}</td></tr>`).join('\n')}
</table></div>

<h2 id="where">Who lives where</h2>
<div class="scroll"><table><tr><th>Place</th><th>Its own</th><th>Also seen there</th></tr>
${byPlace.map(([b, own, also]) => `<tr><td><span class="sw" style="background:${b.color}"></span>${esc(b.name)}</td><td>${own.map(e => esc(e.name)).join(', ') || 'none'}</td><td>${also.map(e => esc(e.name)).join(', ')}</td></tr>`).join('\n')}
</table></div>

<h2 id="workflow">How to use this book</h2>
<ol>
  <li><strong>Pick a card</strong> and attach its picture. Save it from the card (press and hold, or right-click, then save the image), or take it from <code>art/enemies/concept/&lt;name&gt;.png</code> in the repository. Your own concept sheet works too if you tell Sol which creature on it you mean.</li>
  <li><strong>Copy the prompt</strong> and generate. The first three to make are the Trunkways ones, since that is where the game starts: Gutter Maw (E6), Doorbreaker (E12) and Pipe Organ (E11).</li>
  <li><strong>Check it:</strong> eight whole drawings, the same creature in each, facing right, nothing behind it, and a warning pose you could not miss.</li>
  <li><strong>Send me the sheet</strong> under the file name on its card. I cut it, shrink it and give the enemy its behaviour in the game.</li>
</ol>

<h2 id="cards">The cards</h2>
${M.ENEMIES.map(card).join('\n')}

<h2 id="fixes">If Sol falls short</h2>
<p class="lead">Paste one of these as a follow-up in the same chat.</p>
${FIXES.map(([t, f], i) => `<div class="fix"><strong>${esc(t)}</strong><span id="f-${i}">${esc(f)}</span><br><button class="copy-fix" data-for="f-${i}">Copy</button></div>`).join('\n')}
</main>
<script>
  function copy(btn, label) {
    var text = document.getElementById(btn.dataset.for).textContent;
    function done() { btn.textContent = 'Copied'; btn.classList.add('done'); setTimeout(function () { btn.textContent = label; btn.classList.remove('done'); }, 1600); }
    function old() { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
  }
  document.querySelectorAll('button.copy').forEach(function (b) { b.addEventListener('click', function () { copy(b, 'Copy prompt'); }); });
  document.querySelectorAll('button.copy-fix').forEach(function (b) { b.addEventListener('click', function () { copy(b, 'Copy'); }); });
</script>
</body></html>
`;
fs.writeFileSync(path.join(ROOT, 'docs', 'enemy-motion-book.html'), html);
console.log(`${M.ENEMIES.length} cards, ${M.ENEMIES.length * 8} drawings -> docs/enemy-motion-book.html, art/enemies/motion.json, design/enemies.md`);

#!/usr/bin/env node
// Builds the hero's motion book from tools/hero/motion.cjs:
//   docs/hero-motion-book.html  the prompts for GPT Sol, one card per sheet, each with a copy button
//   art/hero/motion.json        the timing of every animation, for tools/hero/prep.py and the game
// Run: node tools/hero/build-book.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const M = require('./motion.cjs');

const STYLE = (size) => [
  'STYLE AND TECHNICAL RULES (they apply to everything in this request)',
  'These images become the sprites of the hero of a 2D side-view platformer, so the technical rules matter as much as the look.',
  '',
  'Look',
  '- Clean flat cel style with bold, simple shapes, matching the attached character reference (A). Three tones per material at most: a base colour, one shadow, one small highlight. No gradients, no airbrush, no texture, no fine detail.',
  '- The game shrinks every cell 8 times, so she ends up about 40 pixels tall: every shape must still read at that size. Keep the hood, the scarf wrap, the gloves and the boots big and clear.',
  '- A dark outline (#0E0B12) of one even weight, about 8 px at this canvas size, unbroken around the whole figure.',
  '- Strict orthographic side view, like a 2D platformer: no perspective, no camera tilt, no floor plane, no three-quarter view.',
  '- Even, neutral light. No cast shadow, no ground shadow, no rim light, no glow, no bloom, no motion blur, no speed lines: the game adds all light and effects. Her pink lights are flat pink shapes with no halo.',
  '',
  'Canvas',
  '- Exact canvas: ' + size.words + '.',
  '- One drawing per cell, read left to right, top to bottom. Each drawing stays inside its own cell with clear space around it.',
  '- Place: the point between her feet when standing is at x = ' + M.CENTRE + ', y = ' + M.GROUND + ' in every cell (cells are ' + M.CELL + ' px; x and y count from the cell\'s top left corner). Her soles rest on that line whenever she is on the ground, and her body stays centred on x = ' + M.CENTRE + '. Moves show as the pose changing, never as the body travelling across the cell.',
  '- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper, white or a scene behind her. If transparency is impossible, use one flat pure green #00FF00 background with no gradient, noise or shadow.',
  '- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.',
  '- No other characters, no scenery, no ground, no wall.',
].join('\n');

const MOTION = [
  'THE MOTION STANDARD: VERY FLUID (this matters most: stiff sheets are rejected)',
  '- These frames play in order. The number in brackets before each frame is how many ticks it shows for; a tick is one fiftieth of a second.',
  '- Every frame is a new drawing: no two frames on the sheet are copies, even in a held pose. In a hold something still moves: the breath, the jacket hem, the hands.',
  '- Each frame sits between its neighbours: no part of her jumps more than about a quarter of her height from one frame to the next.',
  '- Ease in and out: frames bunch up where a motion starts and stops and spread out in its fast middle.',
  '- Overlap and follow-through: the hood, the jacket hem and the hands lag a frame behind the body and overshoot when it stops.',
  '- Weight: she is light and quick. Squash on landings, stretch on take-offs and in the dash, keeping her volume the same.',
  '- Arcs: the hood, hands and boots travel on curves, never in straight lines.',
  '- Silhouette: every pose reads if filled solid black. The pointed hood and the big boots make it.',
  '- Loops: the last frame leads back into the first without a hitch, as if the sheet went round forever.',
].join('\n');

function prompt(s) {
  const lines = [STYLE(s.size), '', (s.character || M.CHARACTER).join('\n'), ''];
  if (!s.reference) lines.push(MOTION, '');
  lines.push(s.task, '');
  let n = 0;
  const ticks = s.reference ? [] : s.anims.flatMap(a => a.ticks);
  for (const words of s.list) { lines.push(s.reference ? `${n + 1}. ${words}` : `${n + 1}. (${ticks[n]}) ${words}`); n++; }
  lines.push('', 'ATTACHED: ' + s.attach.map(a => a === 'A' ? 'image A, the character reference' : a.replace(/^Your approved /, 'the approved ')).join('; ') + '.');
  return lines.join('\n');
}

// ---- motion.json -----------------------------------------------------------------------------------------------
const sheets = M.SHEETS.filter(s => !s.reference).map(s => {
  const cells = s.size.cols * s.size.rows; let first = 0;
  const anims = s.anims.map(a => { const o = { ...a, first, count: a.ticks.length }; first += a.ticks.length; return o; });
  if (first !== cells || s.list.length !== cells) throw new Error(`${s.id}: ${first} ticks and ${s.list.length} frames for ${cells} cells`);
  const grounded = s.grounded === 'all' ? Array.from({ length: cells }, (_, i) => i + 1) : s.grounded || [];
  return { id: s.id, file: s.file, cols: s.size.cols, rows: s.size.rows, grounded, lean: s.lean || 0, pin: s.pin, feet: s.feet, lift: s.lift, anims };
});
fs.mkdirSync(path.join(ROOT, 'art', 'hero'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'art', 'hero', 'motion.json'), JSON.stringify({ cell: M.CELL, ground: M.GROUND, centre: M.CENTRE, shrink: M.SHRINK, palette: M.PALETTE, sheets }, null, 1) + '\n');

// ---- the page --------------------------------------------------------------------------------------------------
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const refPath = path.join(ROOT, 'art', 'hero', 'reference.png');
const ref = fs.existsSync(refPath) ? 'data:image/png;base64,' + fs.readFileSync(refPath).toString('base64') : '';
const GROUPS = [
  ['keys', 'First', 'Key poses', 'One sheet that locks her look. Make it first and attach it to every card after it.'],
  ['ground', 'On the ground', 'Idle and run', 'She is at full speed the instant the stick moves and stops dead when it is let go. The start, stop and turn frames dress those changes without slowing them.'],
  ['air', 'In the air', 'Jump, dash, wall and second jump', 'Every one of these answers on the tick the button goes down, so none of them starts with a wind-up on the ground.'],
  ['fight', 'Fighting', 'Fists and feet', 'Three presses are jab, cross and a spinning back kick. Down with attack is a rising kick on the ground and a dive kick in the air; attack alone in the air is a flying side kick; down with dash is the slide. Every hit lands within a tenth of a second of the press, and the game adds the arcs, sparks and freeze.'],
  ['gun', 'Shooting', 'The arc pistol', 'A tap fires one fast bolt: standing, running, in the air, sliding or off a wall. Holding the button after a shot gathers a blast that goes through what it hits and shoves her back. The gun holds six shots, refills on its own, and every blow she lands with fists or feet puts one back. These three sheets are the only ones where she holds anything.'],
  ['sword', 'The sword', 'The arc blade', 'A hilt that throws a blade of her pink light, on its own button. It is slower than her fists and reaches further: a cut, a rising backhand and a leaping finisher on the ground, one full spin in the air, and a cut straight through whatever a dash passes. Fists can lead into it. These three sheets are the only ones where she holds the blade. Until they are painted the game shows her punches and kicks in their place, under the blade\'s arcs of light.'],
  ['grapple', 'The grapple', 'A line of light', 'A press throws a line from her glove to the nearest anchor drone in reach and pulls her to it. Let go on the way and she is thrown on past it; keep holding and she hangs there until she jumps or lets go. It takes hold of anchors only, never walls. Until this sheet is painted the game shows her jump poses on the line.'],
];
const total = sheets.reduce((n, s) => n + s.cols * s.rows, 0);
const card = s => {
  const cells = s.size.cols * s.size.rows;
  const timing = s.reference ? 'Reference only' : s.anims.map(a => `${a.name}: ${a.ticks.length} drawings, ${a.ticks.reduce((x, y) => x + y, 0)} ticks${a.loop ? ', loop' : ''}`).join(' · ');
  return `<article class="card" id="${s.id}">
  <header><span class="id">${s.id}</span><h3>${esc(s.title)}</h3><span class="save">Save as <code>${s.file}.png</code></span></header>
  <p>${esc(s.about)}</p>
  <dl><dt>Canvas</dt><dd>${esc(s.size.words.split('.')[0])} (${cells} cells)</dd><dt>Attach</dt><dd>${s.attach.map(esc).join(', ')}</dd><dt>In the game</dt><dd>${esc(timing)}</dd></dl>
  <button class="copy" data-for="p-${s.id}">Copy prompt</button>
  <details><summary>Read the prompt</summary><pre id="p-${s.id}">${esc(prompt(s))}</pre></details>
</article>`;
};
const FIXES = [
  ['A long scarf tail appeared', 'Remove the long scarf tail from every frame. Keep only the scarf wound around her neck and one short knot stub (about 30 px) at the back of her neck. Keep everything else.'],
  ['It is not fluid: frames jump', 'These frames jump. Keep every key pose, and redraw the frames between them so each one sits halfway between its neighbours: no part of her body moves more than about a quarter of her height from one frame to the next. Keep the canvas and the frame count.'],
  ['Some drawings are copies', 'Some frames are copies of others. Every frame must be a new drawing: in a held pose, change something small in each one (the breath, the jacket hem, the hands). Keep the poses and the canvas.'],
  ['She changes between frames', 'She must be identical in every cell: the same size, proportions, colours and details as the approved key-pose sheet H1. Only the pose changes. Redraw the frames that drift, keeping the poses.'],
  ['The run is too upright or the strides are short', 'Lean the whole run further forward: the torso about 35 degrees from upright in every frame, the hood leading. Lengthen the strides: at each contact her boots are about 300 px apart, the front leg reaching far ahead and the back leg stretched far behind. Keep the frame count and the canvas.'],
  ['The run\'s legs do not swap', 'In this run the same leg stays in front. Redraw it so the legs alternate: frames 1–4 are the stride where the NEAR leg (normal colour, closer to the viewer) lands in front, frames 5–8 the stride where the FAR leg (clearly darker, behind) lands in front; frames 5–8 must not be copies of frames 1–4. Frames 3 and 7 are passing poses with both knees together under her hips, one leg standing and the other swinging through. The arms swap with the legs. Keep the lean, the long stride, the frame count and the canvas.'],
  ['She drifts around the cells', 'Keep the poses, but put her soles back on the same ground line (y = 448) in every grounded frame and keep her body centred on x = 256. The game moves her; the drawing must not.'],
  ['Too much detail', 'Simplify: flat colour, three tones per material at most, bold shapes, a thick even outline. Remove small seams, stitches, scratches and texture. She is shrunk to 40 pixels tall in the game.'],
  ['Glow, shadows or effects are painted in', 'Remove every glow, halo, ground shadow, spark, trail, speed line and motion blur from the frames. Her pink lights are flat pink shapes. The game adds the light and the effects.'],
  ['The hood came down or the face changed', 'The hood is up in every frame, the same size and shape, only tilting with her head. Her face stays in its shadow, in profile. Redraw the frames where it differs.'],
  ['Wrong number of cells, or frames cut by cell edges', 'Lay the sheet out again on the exact canvas: every cell 512 px, one whole drawing inside each cell with clear space around it, in the same order.'],
  ['It came back on white or a checkerboard', 'Remove the background completely. If you cannot make it transparent, use one flat pure green #00FF00 background instead.'],
];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hollowcyber: the hero's motion book</title>
<style>
  :root { --bg:#0d0b11; --panel:#17141d; --line:#2c2733; --ink:#ece9f1; --dim:#a39cb0; --pink:#ff4fd0; --scarf:#db4580; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 900px; margin: 0 auto; padding: 28px 18px 80px; }
  h1 { font-size: 30px; margin: 0 0 6px; } h2 { font-size: 22px; margin: 44px 0 8px; padding-top: 14px; border-top: 1px solid var(--line); }
  h3 { font-size: 18px; margin: 0; } p { margin: 8px 0; } a { color: var(--scarf); }
  .eyebrow { color: var(--pink); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; }
  .lead { color: var(--dim); max-width: 680px; }
  nav { display:flex; flex-wrap:wrap; gap:8px; margin: 18px 0 0; } nav a { text-decoration:none; border:1px solid var(--line); border-radius: 999px; padding: 4px 12px; font-size: 14px; color: var(--ink); }
  table { width:100%; border-collapse: collapse; font-size: 14.5px; } th, td { text-align:left; padding: 7px 8px; border-bottom: 1px solid var(--line); vertical-align: top; } th { color: var(--dim); font-weight: 600; }
  td code, .save code { color: var(--pink); }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; margin: 14px 0; }
  .card header { display:flex; align-items:baseline; flex-wrap:wrap; gap: 10px; }
  .id { background: var(--pink); color: #14060f; font-weight: 800; border-radius: 6px; padding: 1px 8px; font-size: 14px; }
  .save { margin-left:auto; color: var(--dim); font-size: 13.5px; }
  dl { display:grid; grid-template-columns: 110px 1fr; gap: 4px 12px; margin: 10px 0 14px; font-size: 14.5px; } dt { color: var(--dim); } dd { margin:0; }
  button.copy { background: var(--pink); color:#14060f; border:0; border-radius: 8px; padding: 10px 18px; font-weight: 700; font-size: 15px; cursor:pointer; min-height: 44px; }
  button.copy.done { background: #7be0a4; }
  details { margin-top: 12px; } summary { cursor:pointer; color: var(--dim); font-size: 14px; }
  pre { white-space: pre-wrap; word-break: break-word; background:#0a090d; border:1px solid var(--line); border-radius: 8px; padding: 12px; font: 13px/1.5 ui-monospace, Menlo, Consolas, monospace; color:#d8d3e2; max-height: 460px; overflow:auto; }
  ol, ul { padding-left: 22px; } li { margin: 5px 0; }
  .ref { display:flex; gap: 18px; flex-wrap: wrap; align-items:flex-start; } .ref img { width: 240px; border-radius: 10px; border:1px solid var(--line); background:#000; }
  .fix { border-top: 1px solid var(--line); padding: 10px 0; } .fix strong { display:block; } .fix button { margin-top: 6px; background:none; border:1px solid var(--line); color: var(--ink); border-radius: 8px; padding: 6px 12px; cursor:pointer; min-height: 36px; }
  .sw { display:inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -1px; margin-right: 5px; border:1px solid #0006; }
</style></head><body><main>
<div class="eyebrow">Hollowcyber · prompt book</div>
<h1>The hero's motion book</h1>
<p class="lead">${M.SHEETS.length} sheets for GPT Sol: one key-pose sheet, then ${sheets.length} animation sheets with ${total} drawings. Each animation is timed to what her controls already do in the game, so a finished sheet drops straight in.</p>
<nav><a href="#direction">The direction</a><a href="#cards-table">The cards</a><a href="#workflow">How to use it</a><a href="#pack">Image to attach</a>${GROUPS.map(g => `<a href="#g-${g[0]}">${g[2]}</a>`).join('')}<a href="#checks">Check every result</a><a href="#fixes">If Sol falls short</a><a href="#after">What happens next</a></nav>

<h2 id="direction">The direction</h2>
<ul>
  <li><strong>She answers at once.</strong> Run, jump, dash, wall kick and second jump all take effect on the tick the button goes down. The drawings never ask the game to wait: no crouch before a jump, no wind-up before a dash.</li>
  <li><strong>The game draws the scarf's tail.</strong> The sheets show only the scarf wound round her neck. The long tail is drawn by the game and follows her real movement, so it streams in a run, snaps in a dash and settles when she stops. It also means Sol has one less thing to keep the same over ${total} drawings.</li>
  <li><strong>Simple, bold shapes.</strong> She is 40 pixels tall in the game, beside 22-pixel tiles. White hood, crimson scarf, dark suit, big grey boots with pink soles: those four things are what the eye follows.</li>
  <li><strong>No light or effects in the drawings.</strong> Dust, the dash's afterimages, the second jump's ring and all glow are the game's.</li>
</ul>
<p>Her colours: ${Object.entries(M.PALETTE).map(([k, v]) => `<span style="white-space:nowrap"><span class="sw" style="background:${v}"></span>${v}</span>`).join(' ')}</p>

<h2 id="cards-table">The cards</h2>
<table><tr><th></th><th>Sheet</th><th>Drawings</th><th>File</th></tr>
${M.SHEETS.map(s => `<tr><td><a href="#${s.id}">${s.id}</a></td><td>${esc(s.title)}</td><td>${s.size.cols * s.size.rows}${s.reference ? ' (reference)' : ''}</td><td><code>${s.file}.png</code></td></tr>`).join('\n')}
</table>

<h2 id="workflow">How to use this book</h2>
<ol>
  <li><strong>Start with H1</strong>, the key poses. Attach the character reference (below), copy the prompt, and make it until you like her. This is the sheet that decides how she looks.</li>
  <li><strong>Then one card at a time.</strong> Attach your approved H1 and the reference, copy the card's prompt, and generate. H2 (idle) and H3 (run) first: they are on screen the most.</li>
  <li><strong>Check the result</strong> against <a href="#checks">the checklist</a>. If something is off, paste the matching line from <a href="#fixes">If Sol falls short</a> as a follow-up in the same chat.</li>
  <li><strong>Send me the sheet</strong> under the file name on its card. I cut it into frames, shrink it, snap it to her colours and put it in the game.</li>
</ol>

<h2 id="pack">Image to attach</h2>
<div class="ref">${ref ? `<img src="${ref}" alt="The character reference">` : ''}
<div><p><strong>A: the character reference.</strong> Attach it to every card. It is in the repository as <code>art/hero/reference.png</code>.</p>
<p>The reference shows the scarf's long tail. Every prompt tells Sol to leave the tail out, because the game draws it.</p></div></div>

${GROUPS.map(g => `<h2 id="g-${g[0]}"><span class="eyebrow">${g[1]}</span><br>${g[2]}</h2><p class="lead">${g[3]}</p>${M.SHEETS.filter(s => s.group === g[0]).map(card).join('\n')}`).join('\n')}

<h2 id="checks">Check every result</h2>
<ul>
  <li><strong>Count the cells.</strong> The right number of drawings, each whole inside its own cell.</li>
  <li><strong>Flip through it.</strong> Look from one frame to the next quickly: nothing jumps, freezes or pops.</li>
  <li><strong>Same character.</strong> The same size, hood, colours and boots in every cell as in H1.</li>
  <li><strong>No scarf tail.</strong> Only the wrap round her neck and a short stub.</li>
  <li><strong>Feet on the line.</strong> In grounded frames her soles sit at the same height in every cell.</li>
  <li><strong>Nothing but her.</strong> No glow, shadow, effects, ground, text or background.</li>
</ul>

<h2 id="fixes">If Sol falls short</h2>
<p class="lead">Paste one of these as a follow-up in the same chat.</p>
${FIXES.map(([t, f], i) => `<div class="fix"><strong>${esc(t)}</strong><span id="f-${i}">${esc(f)}</span><br><button class="copy-fix" data-for="f-${i}">Copy</button></div>`).join('\n')}

<h2 id="after">What happens next</h2>
<p>Each sheet you send goes through <code>tools/hero/prep.py</code>: it squares the canvas to the grid, removes a green background if there is one, puts her soles on the ground line in grounded frames, shrinks each cell 8 times and snaps the colours to her palette. The game plays a finished animation in place of the stand-in figure as soon as its sheet is there, so sheets can arrive in any order.</p>
<p>Not in this book yet: getting hurt, resting at a bench, weapons and the later abilities. They get their own cards when those parts of the game are built.</p>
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
fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'hero-motion-book.html'), html);
console.log(`${M.SHEETS.length} cards, ${total} drawings -> docs/hero-motion-book.html, art/hero/motion.json`);

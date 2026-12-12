#!/usr/bin/env node
// Builds docs/wall-surface-book.html: one prompt for each place, for a sheet of four panels of plain wall surface.
// The game lays one panel in each bay of the back wall of enclosed rooms, behind the painted features, with the
// piers and ledges covering the panel edges. Run: node tools/walls/build-surface-book.mjs
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), R = createRequire(import.meta.url), M = R('./roster.cjs'), SF = R('./surface-roster.cjs').SURFACES;
const prompt = p => { const s = SF[p.id]; return [
  'STYLE AND TECHNICAL RULES',
  'These four drawings are panels of plain interior wall for a 2D side-view platformer. The game hangs one panel in each bay of the wall that stands close behind the playfield, between columns, and sets separate windows and fixtures on top. They are painted in GREY ONLY: the game colours them afterwards with a gradient map.',
  '',
  'Greys (exactly these, flat, nothing else)',
  '- Wall #606060: the face of the wall. It must be the most common grey by far: about two thirds of every panel.',
  '- Raised #7a7a7a: units or edges standing a little proud, catching light. Used in large, quiet shapes.',
  '- Recess #464646: joints, seams, cracks, shadow under an edge, units set back.',
  '- Deep #2e2e2e: only the darkest gaps and holes. Very little of it.',
  '- No white, no cyan, no other colours or values. No black outlines, no gradients, no soft shading, no noise, no dithering.',
  '',
  'How it must look',
  '- HAND-MADE, NOT A GRID. This is the whole point. Units differ in size, joints wander and do not line up from row to row, corners are chipped, nothing repeats. If two neighbouring units look copied, change one.',
  '- Big shapes first: each panel reads as three to six large areas of tone (a lighter field, a darker field, a patch) before any joint is seen. Squint and it should still look designed.',
  '- Flat cut-paper shapes with crisp hard edges, like the interiors of a pixel-art action platformer. No fine texture.',
  '- Quiet. This is the backdrop to a fight: low contrast overall, with the wall grey dominant, so characters and the features set on top stand out. Interest comes from a few large events, not from busy detail everywhere.',
  '- Strict front view, flat on. No perspective, no floor, no ceiling, no cast shadows, no light rays, no glow.',
  '- Nothing thinner than 5 px: the game shrinks the sheet 2.4 times.',
  '',
  'Canvas',
  '- Exact canvas: 1536×1024 px, fully opaque, divided into 2 columns × 2 rows of panels, each 768 px wide and 512 px tall. No gap, border, frame or label between panels: each panel simply fills its quarter edge to edge.',
  '- The outer 24 px of each panel will be hidden behind a column or a ledge, so keep the important shapes inside that margin, but still paint the surface right to the edge.',
  '- Scale: 53 px is one floor tile; the player is 96 px tall.',
  '- Do NOT draw windows, doors, openings, columns, lamps, furniture or large fixtures: those are separate pieces. No people or creatures. No text, letters, numbers, logos, signatures or watermarks; posters and signs are blank.',
  '',
  'THE PLACE: ' + p.name.toUpperCase(),
  '- ' + p.mood,
  '- The wall is ' + p.skin + '. ' + s.build,
  '- The attached screenshot shows an enclosed room of this place in the game now. The wall surface there is drawn by code as a regular grid, which is what these panels replace. The windows and fixtures on it stay. The near-black shapes are the ground: do NOT paint them.',
  '',
  'THE FOUR PANELS (top left, top right, bottom left, bottom right)',
  '1. SOUND. The wall as built, in fair condition, with only small wear. The calmest panel.',
  '2. BROKEN. The same wall damaged: ' + s.broken + '. Nothing goes right through the wall.',
  '3. SERVICED. The same wall with what runs along it: ' + s.service + '. Kept flat to the wall and running the full width so it can meet the next bay.',
  '4. OVERTAKEN. The same wall with what has grown or gathered on it: ' + s.taken + '.',
  '',
  'ATTACHED: the screenshot of ' + p.name + ' (' + p.id + '.jpg).',
].join('\n'); };
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ref = p => { const f = path.join(ROOT, 'art', 'walls', 'ref-surface', p.id + '.jpg'); return fs.existsSync(f) ? 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64') : ''; };
const painted = p => fs.existsSync(path.join(ROOT, 'art', 'walls', 'sol', 'surface_' + p.id + '.png'));
const card = (p, i) => { const s = SF[p.id]; return `<article class="card" id="${p.id}">
  <header><span class="id">S${i + 1}</span><h3>${esc(p.name)}</h3>${painted(p) ? '<span class="save done">Painted</span>' : `<span class="save">Save as <code>surface_${p.id}.png</code></span>`}</header>
  <div class="row">${ref(p) ? `<img src="${ref(p)}" alt="${esc(p.name)}, an enclosed room as it is now">` : ''}<div>
  <dl><dt>Wall</dt><dd>${esc(p.skin)}</dd><dt>Attach</dt><dd>the picture on this card (<code>art/walls/ref-surface/${p.id}.jpg</code>)</dd></dl>
  <ol class="pieces"><li><strong>Sound.</strong> ${esc(s.build)}</li><li><strong>Broken.</strong> ${esc(s.broken)}</li><li><strong>Serviced.</strong> ${esc(s.service)}</li><li><strong>Overtaken.</strong> ${esc(s.taken)}</li></ol>
  <button class="copy" data-for="p-${p.id}">Copy prompt</button></div></div>
  <details><summary>Read the prompt</summary><pre id="p-${p.id}">${esc(prompt(p))}</pre></details>
</article>`; };
const FIXES = [
  ['It still looks like a grid', 'The units are too regular. Redraw so that no two neighbouring units are the same size, joints do not line up from one row to the next, and each panel reads first as a few large areas of lighter and darker tone.'],
  ['It is too busy or too contrasty', 'Calm it down: about two thirds of every panel is the flat wall grey #606060. Keep three to six large shapes per panel and remove small detail. Use the deep grey only for a few gaps.'],
  ['There is colour, white, or extra greys', 'Repaint in exactly the four flat greys given (wall, raised, recess, deep). No white, no cyan, no other colours, no gradients, no outlines. Keep the shapes.'],
  ['It drew windows, lamps or columns', 'Remove every window, door, opening, lamp, column and piece of furniture. These panels are only the wall surface and what lies flat on it.'],
  ['The panels have borders or gaps', 'Lay the sheet out again: 1536×1024 px, four panels of 768×512 px in 2 columns and 2 rows, each filling its quarter edge to edge with no border, gap, frame or label.'],
  ['It is in perspective or shaded softly', 'Redraw flat on, as a front view, in flat cut-paper shapes with hard edges: no perspective, no gradients, no cast shadows.'],
  ['The detail is too fine', 'Simplify: nothing thinner than 5 px. The sheet is shrunk 2.4 times.'],
];
const css = fs.readFileSync(path.join(ROOT, 'docs', 'wall-book.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hollowcyber: the wall surface book</title>
${css}</head><body><main>
<div class="eyebrow">Hollowcyber · prompt book</div>
<h1>The wall surface book</h1>
<p class="lead">Why enclosed rooms still look coded: the windows and fixtures are painted, but the wall they sit on is a grid drawn by code, and it fills most of the screen. These ${M.PLACES.length} sheets replace it with painted wall.</p>
<nav><a href="#method">The method</a><a href="#workflow">How to use it</a><a href="#cards">The cards</a><a href="#fixes">If Sol falls short</a></nav>

<h2 id="method">The method</h2>
<ul>
  <li><strong>Panels, not a repeating tile.</strong> A painted texture that must repeat shows its seam. So the wall is painted as four panels, each one bay wide, and the painted piers and the ledges cover where panels meet. No seam is ever on show.</li>
  <li><strong>Four states of the same wall:</strong> sound, broken, serviced, overtaken. A run of wall uses each twice (the second time mirrored), so the wall changes as you walk it.</li>
  <li><strong>Hand-made, quiet, big shapes.</strong> What reads as code is regularity. What reads as noise is small detail. The prompts ask for uneven units, wandering joints and a few large areas of tone, with the wall grey dominant so the fight stays readable.</li>
  <li><strong>Grey, then a gradient map</strong>, the same four greys as the features, so features melt into the panels. <span class="sw" style="background:#606060"></span>wall <span class="sw" style="background:#7a7a7a"></span>raised <span class="sw" style="background:#464646"></span>recess <span class="sw" style="background:#2e2e2e"></span>deep.</li>
</ul>

<h2 id="workflow">How to use this book</h2>
<ol>
  <li><strong>Start with Trunkways</strong> and send me that one sheet first if you like: I can wire one place and we judge it in the game before you paint the other twelve.</li>
  <li><strong>Attach the card's screenshot</strong> and copy the prompt.</li>
  <li><strong>Check it:</strong> four panels filling the canvas with no borders, four flat greys only, no windows or lamps, mostly the wall grey, and no visible grid.</li>
  <li><strong>Send me the sheets</strong> under the file names on the cards. I shrink them, tint them, hang them in the bays behind the features and remove the code-drawn blocks and plates.</li>
</ol>

<h2 id="cards">The cards</h2>
${M.PLACES.map(card).join('\n')}

<h2 id="fixes">If Sol falls short</h2>
<p class="lead">Paste one of these as a follow-up in the same chat.</p>
${FIXES.map(([t, f], i) => `<div class="fix"><strong>${esc(t)}</strong><span id="f-${i}">${esc(f)}</span><br><button class="copy-fix" data-for="f-${i}">Copy</button></div>`).join('\n')}
</main>
<script>
  for (const b of document.querySelectorAll('button.copy, button.copy-fix')) b.addEventListener('click', async () => {
    const text = document.getElementById(b.dataset.for).textContent, was = b.textContent;
    try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.textContent = 'Copied'; b.classList.add('done'); setTimeout(() => { b.textContent = was; b.classList.remove('done'); }, 1400);
  });
</script></body></html>
`;
fs.writeFileSync(path.join(ROOT, 'docs', 'wall-surface-book.html'), html);
console.log('wrote docs/wall-surface-book.html:', M.PLACES.length, 'cards,', M.PLACES.filter(p => ref(p)).length, 'with a screenshot,', (html.length / 1024 | 0) + ' kB');

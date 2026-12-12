#!/usr/bin/env node
// Builds docs/wall-book.html from tools/walls/roster.cjs: one prompt for each place, for a sheet of eight wall
// features set into the back wall of its enclosed rooms. Run: node tools/walls/build-book.mjs
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), M = createRequire(import.meta.url)('./roster.cjs');
const SLOT = [
  ['WINDOW', 'An opening that looks out. Up to 300 × 440 px. The see-through part is flat #00FFFF.'],
  ['WINDOW OR DOORWAY', 'A second opening, a different shape from the first. Up to 320 × 440 px. The see-through part is flat #00FFFF.'],
  ['BREACH', 'Damage that opened the wall. Ragged, up to 330 × 380 px. The see-through part is flat #00FFFF.'],
  ['ALCOVE', 'A recess that does NOT go through: its back is the deep grey. Up to 320 × 400 px. No #00FFFF.'],
  ['PIER', 'A column standing proud of the wall. Exactly 110 px wide, running the full 512 px height of the cell, with a flat cut top and bottom so copies stack into a taller column. No #00FFFF.'],
  ['FIXTURE', 'Something fixed flat to the wall. Up to 330 × 400 px. No #00FFFF.'],
  ['FIXTURE', 'A second, different fixture. Up to 330 × 400 px. No #00FFFF.'],
  ['THE WRONG THING', 'The one unsettling detail. Up to 330 × 420 px, drawn as plainly as the rest, in the same greys, so it is noticed only on a second look.'],
];
const prompt = p => [
  'STYLE AND TECHNICAL RULES',
  'These eight drawings are features of an interior wall in a 2D side-view platformer: windows, damage, recesses and fixtures. The game draws the plain wall surface itself and sets these pieces into it, close behind the playfield, in rooms that are enclosed. They are painted in GREY ONLY: the game colours them afterwards with a gradient map, so one painting can be re-coloured for any mood.',
  '',
  'Greys (exactly these, flat, nothing else)',
  '- Wall #606060: the surface of the wall. Where a piece touches the wall around it, it is this grey, so its edges melt into the wall the game draws.',
  '- Raised #7a7a7a: anything standing proud of the wall or catching light: frames, sills, rims, the front of a fixture.',
  '- Recess #464646: shadow, undersides, anything set back.',
  '- Deep #2e2e2e: the inside of a recess, the darkest gaps.',
  '- Light #ffffff: only small lights (lamps, flames, indicator dots). At most six on the whole sheet, none bigger than 16 px.',
  '- Opening #00FFFF: flat pure cyan, ONLY where the wall is cut right through and the distance beyond would show (the glass area of a window, the gap of a doorway, the hole of a breach). The game cuts these areas out. Bars, slats or roots crossing an opening are drawn over the cyan in the greys.',
  '- No other colours or values. No black outlines, no gradients, no soft shading, no texture noise, no dithering.',
  '',
  'Shapes',
  '- Flat cut-paper shapes with crisp hard edges, like the interiors of a pixel-art action platformer. Volume comes from a few large flat planes of the raised and recess greys, never from fine detail.',
  '- Strict front view, flat on, as if drawn on the wall: no perspective, no floor, no three-quarter view, no cast shadow on the wall.',
  '- Worn and uneven: nothing perfectly symmetrical unless the place says so, things bent, chipped, crooked or half missing.',
  '- Nothing thinner than 5 px: the game shrinks the sheet 2.4 times.',
  '- The plain wall around these pieces is ' + p.skin + '. Each piece may carry a little of that material round its edge (a ring of blocks, a plate seam) in the wall grey and recess grey, so it sits naturally in the wall.',
  '',
  'Canvas',
  '- Exact canvas: 1536×1024 px, 4 columns × 2 rows of cells 384 px wide and 512 px tall. One piece per cell, whole inside its cell, centred, at least 20 px clear of every cell edge (the pier is the one exception: it touches the top and bottom of its cell).',
  '- Scale: 53 px on the sheet is one floor tile; the player is 96 px tall. A doorway is about 110 px wide and 210 px tall.',
  '- Background: fully transparent (alpha) PNG. If transparency is impossible, one flat pure #FF00FF background with no gradient, noise or shadow.',
  '- Do not draw the wall surface between pieces, a floor, a ceiling, mist, glow, light rays or anything seen through an opening.',
  '- No people or creatures except what a piece names. No text, letters, numbers, logos, signatures, watermarks, grid lines, frames or labels. Signs and boards show blank slats or plain shapes.',
  '',
  'THE PLACE: ' + p.name.toUpperCase(),
  '- ' + p.mood,
  '- The attached screenshot shows an enclosed room of this place in the game, with the plain wall and stand-in windows the game draws now. The near-black shapes are the ground: do NOT paint them. Your pieces replace the stand-in windows and add what else is on the wall.',
  '',
  'THE EIGHT PIECES (row 1 is pieces 1 to 4, row 2 is pieces 5 to 8, left to right)',
  ...p.pieces.flatMap((what, i) => [`${i + 1}. ${SLOT[i][0]}. ${SLOT[i][1]}`, '   ' + what]),
  '',
  'ATTACHED: the screenshot of ' + p.name + ' (' + p.id + '.jpg).',
].join('\n');
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ref = p => { const f = path.join(ROOT, 'art', 'walls', 'ref', p.id + '.jpg'); return fs.existsSync(f) ? 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64') : ''; };
const painted = p => fs.existsSync(path.join(ROOT, 'art', 'walls', 'sol', 'wall_' + p.id + '.png'));
const card = (p, i) => `<article class="card" id="${p.id}">
  <header><span class="id">W${i + 1}</span><h3>${esc(p.name)}</h3>${painted(p) ? '<span class="save done">Painted</span>' : `<span class="save">Save as <code>wall_${p.id}.png</code></span>`}</header>
  <div class="row">${ref(p) ? `<img src="${ref(p)}" alt="${esc(p.name)}, walled in">` : ''}<div>
  <p>${esc(p.mood)}</p>
  <dl><dt>Wall</dt><dd>${esc(p.skin)}</dd><dt>Attach</dt><dd>the picture on this card (<code>art/walls/ref/${p.id}.jpg</code>)</dd><dt>Hidden</dt><dd>${esc(p.pieces[7])}</dd></dl>
  <ol class="pieces">${p.pieces.slice(0, 7).map((w, k) => `<li><strong>${SLOT[k][0][0] + SLOT[k][0].slice(1).toLowerCase()}.</strong> ${esc(w)}</li>`).join('')}</ol>
  <button class="copy" data-for="p-${p.id}">Copy prompt</button></div></div>
  <details><summary>Read the prompt</summary><pre id="p-${p.id}">${esc(prompt(p))}</pre></details>
</article>`;
const FIXES = [
  ['There is colour, or extra greys', 'Repaint in exactly the flat greys given (wall, raised, recess, deep), white for the small lights and flat #00FFFF for see-through openings. No other colours, no gradients, no outlines. Keep the shapes.'],
  ['The openings are not cyan, or show a view', 'Fill every see-through area (window glass, doorway gap, the hole of a breach) with flat pure #00FFFF and nothing else. Do not paint anything seen through it. Bars or slats crossing it stay grey.'],
  ['An alcove was painted as an opening', 'The alcove does not go through the wall. Fill its back with the deep grey #2e2e2e, not cyan.'],
  ['It is in perspective or has cast shadows', 'Redraw every piece flat on, as a front view on the wall: no perspective, no side faces receding, no shadow cast onto the wall.'],
  ['Pieces cross cell edges, or the count is wrong', 'Lay the sheet out again on the exact canvas: 1536×1024 px, eight cells of 384×512 px in 4 columns and 2 rows, one whole piece centred in each, in the same order.'],
  ['The pier does not reach the top and bottom', 'Piece 5, the pier, must be exactly 110 px wide and run the full 512 px height of its cell with flat cut ends, so that copies stack into a taller column.'],
  ['The wall is painted between pieces', 'Remove the wall surface between the pieces. Each piece stands alone on the transparent (or flat #FF00FF) background, with at most a thin ring of wall material round its own edge.'],
  ['The detail is too fine', 'Simplify: a few large flat planes per piece, nothing thinner than 5 px. The sheet is shrunk 2.4 times.'],
  ['The wrong thing is too loud', 'Draw piece 8 as plainly and quietly as the others, in the same greys, with no emphasis, so it is only noticed on a second look.'],
];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hollowcyber: the wall book</title>
<style>
  :root { --bg:#0d0b11; --panel:#17141d; --line:#2c2733; --ink:#ece9f1; --dim:#a39cb0; --hot:#ff9a3d; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 920px; margin: 0 auto; padding: 28px 18px 80px; }
  h1 { font-size: 30px; margin: 0 0 6px; } h2 { font-size: 22px; margin: 44px 0 8px; padding-top: 14px; border-top: 1px solid var(--line); }
  h3 { font-size: 18px; margin: 0; } p { margin: 8px 0; }
  .eyebrow { color: var(--hot); font-size: 12px; letter-spacing: .12em; text-transform: uppercase; font-weight: 700; }
  .lead { color: var(--dim); max-width: 700px; }
  nav { display:flex; flex-wrap:wrap; gap:8px; margin: 18px 0 0; } nav a { text-decoration:none; border:1px solid var(--line); border-radius: 999px; padding: 4px 12px; font-size: 14px; color: var(--ink); }
  code { color: var(--hot); }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; margin: 14px 0; }
  .card header { display:flex; align-items:baseline; flex-wrap:wrap; gap: 10px; margin-bottom: 8px; }
  .id { background: var(--hot); color: #1a0d02; font-weight: 800; border-radius: 6px; padding: 1px 8px; font-size: 14px; }
  .save { margin-left:auto; color: var(--dim); font-size: 13.5px; } .save.done { color: #7fe0a8; }
  .row { display:flex; gap: 16px; flex-wrap: wrap; align-items:flex-start; } .row img { width: 260px; max-width: 100%; border-radius: 10px; border:1px solid var(--line); } .row > div { flex: 1 1 320px; min-width: 0; }
  dl { display:grid; grid-template-columns: 70px 1fr; gap: 4px 12px; margin: 10px 0 6px; font-size: 14.5px; } dt { color: var(--dim); } dd { margin:0; overflow-wrap: anywhere; }
  ol.pieces { color: var(--dim); font-size: 14px; margin: 8px 0 12px; } ol.pieces strong { color: var(--ink); font-weight: 600; }
  button.copy { background: var(--hot); color:#1a0d02; border:0; border-radius: 8px; padding: 10px 18px; font-weight: 700; font-size: 15px; cursor:pointer; min-height: 44px; }
  button.copy.done { background: #7be0a4; }
  details { margin-top: 12px; } summary { cursor:pointer; color: var(--dim); font-size: 14px; }
  pre { white-space: pre-wrap; word-break: break-word; background:#0a090d; border:1px solid var(--line); border-radius: 8px; padding: 12px; font: 13px/1.5 ui-monospace, Menlo, Consolas, monospace; color:#d8d3e2; max-height: 460px; overflow:auto; }
  ol, ul { padding-left: 22px; } li { margin: 5px 0; }
  .fix { border-top: 1px solid var(--line); padding: 10px 0; } .fix strong { display:block; } .fix button { margin-top: 6px; background:none; border:1px solid var(--line); color: var(--ink); border-radius: 8px; padding: 6px 12px; cursor:pointer; min-height: 36px; }
  .sw { display:inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -1px; margin: 0 5px 0 2px; border:1px solid #fff3; }
</style></head><body><main>
<div class="eyebrow">Hollowcyber · prompt book</div>
<h1>The wall book</h1>
<p class="lead">The enclosed rooms: one sheet of eight wall features for each of the ${M.PLACES.length} places. The game sets them into the wall that stands close behind the playfield.</p>
<nav><a href="#method">The method</a><a href="#workflow">How to use it</a><a href="#cards">The cards</a><a href="#fixes">If Sol falls short</a></nav>

<h2 id="method">The method</h2>
<ul>
  <li><strong>The game draws the wall; Sol draws what is on it.</strong> A plain surface must repeat in every direction without a seam, which painting does badly and code does well. So the blocks or plates stay code, and the painting is the windows, damage, recesses and fixtures set into them.</li>
  <li><strong>Placed by rule, as in the article.</strong> The wall is divided into sections and each kind of piece has its rule: windows and breaches where the room has open air behind it, alcoves and fixtures on the long flat stretches, piers at regular steps, the wrong thing once in a room at most.</li>
  <li><strong>Grey, then a gradient map</strong>, like the backdrops. <span class="sw" style="background:#606060"></span>wall <span class="sw" style="background:#7a7a7a"></span>raised <span class="sw" style="background:#464646"></span>recess <span class="sw" style="background:#2e2e2e"></span>deep <span class="sw" style="background:#ffffff"></span>lights.</li>
  <li><strong>Cyan means cut through.</strong> <span class="sw" style="background:#00ffff"></span>Flat #00FFFF marks where the wall is open, and the painted distance shows there. That is what stops an enclosed room feeling like a box.</li>
  <li><strong>Enclosed is the contrast, not the rule.</strong> Indoor places are mostly walled and outdoor ones mostly open, so stepping from one to the other is felt.</li>
</ul>

<h2 id="workflow">How to use this book</h2>
<ol>
  <li><strong>Start with Trunkways</strong>, where the game begins and most rooms are walled.</li>
  <li><strong>Attach the card's screenshot</strong> and copy the prompt.</li>
  <li><strong>Check it:</strong> eight pieces in two rows, flat greys only, a flat front view, cyan only where the wall is open, the pier reaching the top and bottom of its cell.</li>
  <li><strong>Send me the sheet</strong> under the file name on its card. I cut the pieces, tint them with the place's ramp, cut the cyan out, and place them by rule in place of the stand-in windows.</li>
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
fs.writeFileSync(path.join(ROOT, 'docs', 'wall-book.html'), html);
console.log('wrote docs/wall-book.html:', M.PLACES.length, 'cards,', M.PLACES.filter(p => ref(p)).length, 'with a screenshot,', (html.length / 1024 | 0) + ' kB');

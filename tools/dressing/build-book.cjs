#!/usr/bin/env node
// Builds docs/dressing-book.html from tools/dressing/roster.cjs: one prompt card per place for GPT Sol, each with a
// screenshot of the place to attach (art/dressing/ref/<place>.jpg) and a copy button.
// Run: node tools/dressing/build-book.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), M = require('./roster.cjs');
const hsl = hex => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; return d ? (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0; };
const hex = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2, [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join(''); };
const dark = p => hex(hsl(p.rim), 0.42, 0.05), mid = p => hex(hsl(p.rim), 0.4, 0.1), key = p => (p.id === 'fiberwood' ? '#FF00FF' : '#00FF00');
const ROWS = [['ground', 'GROUND PIECES', 'They lie or grow on top of a floor. The floor line is y = 448 in the cell: the piece rests on it and may reach up to 24 px below it (that part is hidden in the ground). Centred on x = 256.'],
  ['hang', 'HANGING PIECES', 'They hang from a ceiling. The ceiling line is y = 64 in the cell: the piece starts on it, may reach up to 24 px above it (hidden in the ceiling), and hangs down. Centred on x = 256.'],
  ['props', 'STANDING PROPS', 'They stand on a floor. The floor line is y = 448 in the cell; the prop stands on it, centred on x = 256.']];
const prompt = p => [
  'STYLE AND TECHNICAL RULES (they apply to everything in this request)',
  'These twelve drawings become scenery pieces in a 2D side-view platformer. The game places them along the edges of the ground to break its outline, so the technical rules matter as much as the look.',
  '',
  'Look',
  '- SILHOUETTES. In this game the ground is a near-black shape against a bright, saturated background, and it carries no light. These pieces are part of that shape. Fill each one with flat ' + dark(p) + '. The only inner drawing is a little flat ' + mid(p) + ', barely lighter, to separate overlapping parts (one leaf in front of another, a link in front of a link). No highlights, no rim light, no shading, no gradients, no texture, no outline in another colour.',
  '- Each piece must read by its outline alone. Push the outline: gaps, holes, uneven lengths, things that lean. Nothing symmetrical, nothing evenly spaced, no ruled straight top edge. Organic things are ragged; hardware is bent, broken or hung crooked.',
  '- The one exception to the dark fill: where a piece below names a light and gives a colour, paint only that small part in that flat colour. Nothing else is bright.',
  '- Clean flat shapes with crisp edges, like cut paper. The game shrinks every cell ' + M.SHRINK + ' times, so nothing thinner than 8 px survives: make stems, wires and chain links at least 10 px thick.',
  '- Strict side view, like a 2D platformer: no perspective, no floor plane, no three-quarter view.',
  '',
  'Canvas',
  '- Exact canvas: 2048×1536 px, 4 columns × 3 rows of 512-px cells. One piece per cell, whole inside its cell.',
  '- Scale: 176 px on the sheet is one floor tile; the hero is 320 px tall. Keep each piece to the size given for it.',
  '- Background: fully transparent (alpha) PNG. If transparency is impossible, one flat pure ' + key(p) + ' background with no gradient, noise or shadow.',
  '- Do not draw the floor or the ceiling themselves, and no ground shadow, glow, haze, mist, drips in mid-air or particles: the game adds them.',
  '- No grid lines, frames, labels, numbers, captions, logos, signatures or watermarks. No text or readable letters anywhere, including on signs.',
  '',
  'THE PLACE: ' + p.name.toUpperCase(),
  '- ' + p.mood,
  p.id === 'common' ? '- No picture is attached for this sheet.' : '- The attached screenshot shows the place in the game: the dark ground and the bright air these pieces sit between. Match the ground\'s dark colour.',
  '',
  ...ROWS.flatMap(([k, title, rule], r) => [`ROW ${r + 1}: ${title}`, rule, ...p[k].map(([n, w, h, what], i) => `${r * 4 + i + 1}. ${n} (about ${w} × ${h} px). ${what}`), '']),
  p.id === 'common' ? 'ATTACHED: nothing.' : 'ATTACHED: the screenshot of ' + p.name + ' (' + p.id + '.jpg).',
].join('\n');

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ref = p => { const f = path.join(ROOT, 'art', 'dressing', 'ref', p.id + '.jpg'); return fs.existsSync(f) ? 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64') : ''; };
const painted = p => fs.existsSync(path.join(ROOT, 'art', 'dressing', 'sol', 'dress_' + p.id + '.png'));
const card = (p, i) => `<article class="card" id="${p.id}">
  <header><span class="id">D${i + 1}</span><h3>${esc(p.name)}</h3>${painted(p) ? '<span class="save done">Painted</span>' : `<span class="save">Save as <code>dress_${p.id}.png</code></span>`}</header>
  <div class="row">${ref(p) ? `<img src="${ref(p)}" alt="${esc(p.name)} in the game">` : ''}<div>
  <p>${esc(p.mood)}</p>
  <dl><dt>Colours</dt><dd><span class="sw" style="background:${dark(p)}"></span>fill ${dark(p)} <span class="sw" style="background:${mid(p)}"></span>inner ${mid(p)} <span class="sw" style="background:${p.glow}"></span>lights ${p.glow}</dd>
  <dt>Attach</dt><dd>${p.id === 'common' ? 'nothing' : `the picture on this card, or <code>art/dressing/ref/${p.id}.jpg</code>`}</dd>
  ${ROWS.map(([k, t]) => `<dt>${k === 'ground' ? 'Ground' : k === 'hang' ? 'Hanging' : 'Props'}</dt><dd>${p[k].map(x => esc(x[0])).join(' · ')}</dd>`).join('\n  ')}</dl>
  <button class="copy" data-for="p-${p.id}">Copy prompt</button></div></div>
  <details><summary>Read the prompt</summary><pre id="p-${p.id}">${esc(prompt(p))}</pre></details>
</article>`;
const FIXES = [
  ['The pieces are lit or shaded', 'Remove every highlight, rim light, gradient and shadow. Each piece is a flat near-black silhouette in the fill colour, with only a little of the slightly lighter inner colour to separate overlapping parts. Keep the shapes.'],
  ['The outlines are too tidy', 'The outlines are too regular. Make each piece ragged and uneven: different lengths, gaps and holes, things leaning, nothing symmetrical or evenly spaced. Keep the canvas and the order.'],
  ['Parts are too thin', 'Thicken every stem, wire, strand and chain link to at least 10 px. The game shrinks the sheet 8 times and thinner lines vanish.'],
  ['The floor or ceiling is drawn', 'Remove the floor and ceiling. Each piece stands alone on the transparent background, resting on the floor line y = 448 or hanging from the ceiling line y = 64 of its cell.'],
  ['There is glow, mist or a background', 'Remove all glow, haze, mist and background. Fully transparent (or the flat key colour) right up to each piece\'s edge.'],
  ['Pieces cross cell edges, or the count is wrong', 'Lay the sheet out again on the exact canvas: 2048×1536 px, twelve 512-px cells in 4 columns and 3 rows, one whole piece inside each, in the same order.'],
  ['There is text on a sign', 'Remove all letters and numbers. Signs and screens show plain shapes or stripes only.'],
];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hollowcyber: the dressing book</title>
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
  .save code, dd code, li code { color: var(--hot); }
  .card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; margin: 14px 0; }
  .card header { display:flex; align-items:baseline; flex-wrap:wrap; gap: 10px; margin-bottom: 8px; }
  .id { background: var(--hot); color: #1a0d02; font-weight: 800; border-radius: 6px; padding: 1px 8px; font-size: 14px; }
  .save { margin-left:auto; color: var(--dim); font-size: 13.5px; } .save.done { color: #7fe0a8; }
  .row { display:flex; gap: 16px; flex-wrap: wrap; align-items:flex-start; } .row img { width: 260px; max-width: 100%; border-radius: 10px; border:1px solid var(--line); } .row > div { flex: 1 1 320px; min-width: 0; }
  dl { display:grid; grid-template-columns: 80px 1fr; gap: 4px 12px; margin: 10px 0 14px; font-size: 14.5px; } dt { color: var(--dim); } dd { margin:0; overflow-wrap: anywhere; }
  button.copy { background: var(--hot); color:#1a0d02; border:0; border-radius: 8px; padding: 10px 18px; font-weight: 700; font-size: 15px; cursor:pointer; min-height: 44px; }
  button.copy.done { background: #7be0a4; }
  details { margin-top: 12px; } summary { cursor:pointer; color: var(--dim); font-size: 14px; }
  pre { white-space: pre-wrap; word-break: break-word; background:#0a090d; border:1px solid var(--line); border-radius: 8px; padding: 12px; font: 13px/1.5 ui-monospace, Menlo, Consolas, monospace; color:#d8d3e2; max-height: 460px; overflow:auto; }
  ol, ul { padding-left: 22px; } li { margin: 5px 0; }
  .fix { border-top: 1px solid var(--line); padding: 10px 0; } .fix strong { display:block; } .fix button { margin-top: 6px; background:none; border:1px solid var(--line); color: var(--ink); border-radius: 8px; padding: 6px 12px; cursor:pointer; min-height: 36px; }
  .sw { display:inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -1px; margin: 0 5px 0 2px; border:1px solid #fff3; }
</style></head><body><main>
<div class="eyebrow">Hollowcyber · prompt book</div>
<h1>The dressing book</h1>
<p class="lead">Foliage, chains and props: ${M.PLACES.length} sheets of twelve pieces, one for each of the ${M.PLACES.length - 1} places and one of things found everywhere. The game hangs them on the edges of the ground so its outline stops looking built from squares.</p>
<nav><a href="#rules">The rules</a><a href="#workflow">How to use it</a><a href="#cards">The cards</a><a href="#fixes">If Sol falls short</a></nav>

<h2 id="rules">The rules</h2>
<ul>
  <li><strong>They are silhouettes.</strong> The ground carries no light; it is read by its shape against the saturated air. Every piece is the same flat near-black as the ground of its place, so it joins that shape.</li>
  <li><strong>The outline is the drawing.</strong> Ragged, uneven, leaning, with gaps. A piece that would pass for a rectangle when blurred is rejected.</li>
  <li><strong>Only named lights are bright</strong>: a lamp glass, a fibre tip, a glowing crack. Each card gives the colour.</li>
  <li><strong>Three kinds, four of each:</strong> ground pieces on the floor line, hanging pieces from the ceiling line, props standing on the floor.</li>
  <li><strong>Same scale as everything else.</strong> Cells are 512 px and shrink ${M.SHRINK} times; one tile is 176 px on the sheet and she is 320 px tall.</li>
</ul>

<h2 id="workflow">How to use this book</h2>
<ol>
  <li><strong>Start with Everywhere (D1)</strong>, which needs no picture, then the place the game starts in, Trunkways.</li>
  <li><strong>Attach the card's screenshot</strong> (press and hold or right-click to save it, or take it from <code>art/dressing/ref/</code>) and <strong>copy the prompt</strong>.</li>
  <li><strong>Check it:</strong> twelve whole pieces in three rows, flat dark shapes with no light on them, nothing behind them, and outlines you could recognise filled solid black.</li>
  <li><strong>Send me the sheet</strong> under the file name on its card. I cut the pieces and place them in the game by rule: ground pieces along floor edges, hanging pieces under ceilings and ledges, props on the long floors.</li>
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
fs.writeFileSync(path.join(ROOT, 'docs', 'dressing-book.html'), html);
console.log('wrote docs/dressing-book.html:', M.PLACES.length, 'cards,', M.PLACES.filter(p => ref(p)).length, 'with a screenshot,', (html.length / 1024 | 0) + ' kB');

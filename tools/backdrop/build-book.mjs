#!/usr/bin/env node
// Builds docs/backdrop-book.html from tools/backdrop/roster.cjs: three prompts for each place (far, mid, near),
// each with the place's screenshot to attach and a copy button. Run: node tools/backdrop/build-book.mjs
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
globalThis.location = { search: '' };
const { styleOf } = await import('../../src/world/biomes.js');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), M = createRequire(import.meta.url)('./roster.cjs');
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const hslOf = hex => { const [r, g, b] = rgb(hex).map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2; return [d ? (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const hex = (h, s, l) => { h = (h % 360 + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2, [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join(''); };
// the gradient map the game will colour the greys with: near (dark) -> far (bright air), and the colour of the lights
const ramp = p => { const S = styleOf(p.id), [h] = hslOf(S.haze[0]); return { near: mix(S.haze[1], '#000000', 0.45), mid: S.haze[1], far: mix(S.haze[0], S.haze[1], 0.35), air: S.haze[0], light: p.view === 'indoor' ? hex(h + 180, 0.95, 0.62) : hex(h + 40, 0.9, 0.78) }; };
const LAYERS = [
  ['far', 'FAR', '#b4b4b4', '#c6c6c6', '#a2a2a2', 45, 'about half the size of the game\'s own things: a doorway would be 50 px tall', 'This is the furthest thing you can see: big, simple, calm shapes that set where we are. Least detail of the three layers.'],
  ['mid', 'MIDDLE', '#808080', '#949494', '#6c6c6c', 35, 'about three quarters size: a doorway would be 75 px tall', 'This is where the eye rests: the structures that give the place its character, with the most detail of the three layers, and the one wrong thing hidden among them.'],
  ['near', 'NEAR', '#4c4c4c', '#5e5e5e', '#3a3a3a', 22, 'full size or larger: a doorway would be 110 px tall', 'This passes just behind the player and moves fastest: a few large, plain shapes with strong outlines. Mostly empty air, so it never hides what is behind it.'],
];
const prompt = (p, L) => { const [k, title, body, lite, shade, cover, scale, role] = L, R = ramp(p); return [
  'STYLE AND TECHNICAL RULES',
  'This painting is one of three background layers for a 2D side-view platformer. The game stacks the three layers behind the playfield and slides them at different speeds to give depth (parallax). It is painted in GREY ONLY: the game colours it afterwards with a gradient map, the way a photo is tinted, so the same painting can be re-coloured for any mood.',
  '',
  'Value is distance',
  '- The whole picture uses exactly four flat greys and nothing else: body ' + body + ' (almost everything), face ' + lite + ' (a slightly lighter side or top plane, to show volume), shade ' + shade + ' (a slightly darker underside or the part behind another), and pure white #ffffff ONLY for small lights (windows, lamps, glowing tips).',
  '- No other values. No black, no outlines, no gradients, no soft shading, no texture noise, no dithering, no colour at all.',
  '- White lights are small and few: at most twenty marks, none bigger than 14 px. The game turns them into the place\'s light colour and makes them glow.',
  '- Do NOT paint mist, fog, haze, smoke, clouds, sky, light rays, glow, rain or particles. The game puts coloured mist between the layers itself; that mist is what makes far things pale.',
  '',
  'Shapes',
  '- Flat cut-paper shapes with crisp hard edges, like the backgrounds of a pixel-art action platformer. Each thing must read by its silhouette. Use the face and shade greys in a few large flat planes, never as small detail.',
  '- Strict side view (flat elevation). No perspective, no vanishing point, no floor plane, no three-quarter view.',
  '- Uneven on purpose: different heights and widths, irregular spacing, things that lean, break or sag. Nothing evenly repeated, nothing symmetrical.',
  '- Nothing thinner than 5 px: the game shrinks the picture 2.4 times.',
  '- Leave it open. The shapes cover no more than about ' + cover + '% of the canvas; the rest is empty background. The bright air seen through the gaps is what makes the scene glow, so the gaps matter as much as the shapes.',
  '',
  'Canvas',
  '- Exact canvas: 1536×1024 px, landscape.',
  '- Background: fully transparent (alpha) PNG. If transparency is impossible, one flat pure #FF00FF background with no gradient, noise or shadow, right up to every edge of every shape.',
  '- The picture repeats sideways in the game, so NOTHING may touch or come within 48 px of the left or right edge, with one exception: a ground band. The ground band is a plain flat strip of the body grey along the bottom, 70 to 110 px tall, running the full width at one constant height at both side edges (it may rise and fall in the middle). Things stand on it.',
  '- Shapes may run off the TOP edge (things that hang or stand taller than the view) and stand on the ground band at the bottom.',
  '- Scale for this layer: ' + scale + '.',
  '- No people, no creatures, no characters except what the layer description names. No text, letters, numbers, logos, signatures, watermarks, frames or labels.',
  '',
  'THE PLACE: ' + p.name.toUpperCase() + ' (' + p.view + ')',
  '- ' + p.mood,
  '- The attached screenshot shows this place in the game. The near-black shapes are the ground the player walks on: do NOT paint them. You are painting what stands far behind them, in place of the plain shapes now in the background.',
  '- For your understanding only (do not paint colour): the game will tint this layer from ' + R.near + ' in its darkest grey to ' + R.air + ' in the open air, with lights in ' + R.light + '.',
  '',
  'THIS LAYER: ' + title,
  '- ' + role,
  '- Paint: ' + p[k],
  ...(k === 'mid' ? ['- Hidden among them, small and not centred, something that should not be there: ' + p.wrong + ' Paint it in the same flat greys as everything else, so it is only noticed on a second look.'] : []),
  ...(k !== 'far' ? ['- The layer' + (k === 'near' ? 's' : '') + ' already painted for this place ' + (k === 'near' ? 'are' : 'is') + ' attached too. Match the drawing style, but do not repeat the same shapes or put things at the same x positions: this layer must show through the gaps of the one in front and cover different ground.'] : []),
  '',
  'ATTACHED: the screenshot of ' + p.name + ' (' + p.id + '.jpg)' + (k === 'mid' ? ', and back_' + p.id + '_far.png.' : k === 'near' ? ', back_' + p.id + '_far.png and back_' + p.id + '_mid.png.' : '.'),
].join('\n'); };

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ref = p => { const f = path.join(ROOT, 'art', 'dressing', 'ref', p.id + '.jpg'); return fs.existsSync(f) ? 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64') : ''; };
const painted = (p, k) => fs.existsSync(path.join(ROOT, 'art', 'backdrop', 'sol', `back_${p.id}_${k}.png`));
const sw = c => `<span class="sw" style="background:${c}"></span>`;
const card = (p, i) => { const R = ramp(p); return `<article class="card" id="${p.id}">
  <header><span class="id">B${i + 1}</span><h3>${esc(p.name)}</h3><span class="save">${p.view === 'indoor' ? 'indoor · complementary lights' : 'outdoor · analogous colours'}</span></header>
  <div class="row">${ref(p) ? `<img src="${ref(p)}" alt="${esc(p.name)} in the game">` : ''}<div>
  <p>${esc(p.mood)}</p>
  <div class="ramp" style="background:linear-gradient(90deg, ${R.near}, ${R.mid} 40%, ${R.far} 75%, ${R.air})"></div>
  <dl><dt>Tint</dt><dd>${sw(R.near)}near ${sw(R.mid)}middle ${sw(R.far)}far ${sw(R.air)}air ${sw(R.light)}lights</dd>
  <dt>Attach</dt><dd>the picture on this card (<code>art/dressing/ref/${p.id}.jpg</code>), plus the layers already painted</dd>
  <dt>Hidden</dt><dd>${esc(p.wrong)}</dd></dl>
  ${LAYERS.map(L => `<div class="layer"><span class="grey" style="background:${L[2]}"></span><div><strong>${L[1][0] + L[1].slice(1).toLowerCase()}</strong> <span class="fn">${painted(p, L[0]) ? 'painted' : `save as <code>back_${p.id}_${L[0]}.png</code>`}</span><br><span class="what">${esc(p[L[0]])}</span><br>
  <button class="copy" data-for="p-${p.id}-${L[0]}">Copy ${L[0]} prompt</button><details><summary>Read the prompt</summary><pre id="p-${p.id}-${L[0]}">${esc(prompt(p, L))}</pre></details></div></div>`).join('\n  ')}
  </div></div>
</article>`; };
const FIXES = [
  ['There is colour, or more than four greys', 'Repaint in exactly the four flat greys given (body, face, shade, and white for the small lights). No colour, no gradients, no soft shading, no black outlines. Keep the shapes.'],
  ['It painted mist, sky, glow or light rays', 'Remove all mist, fog, sky, clouds, glow and light rays. Only the flat grey shapes on the transparent (or flat #FF00FF) background. The game adds the mist.'],
  ['It is in perspective', 'Redraw as a strict flat side view, like a stage flat: no vanishing point, no floor plane, no receding sides. Keep the same things.'],
  ['It is too full', 'Too much is covered. Remove about a third of the shapes and widen the gaps so that most of the canvas is empty background. Keep the tallest and most characteristic shapes.'],
  ['Shapes touch the left or right edge', 'Nothing may come within 48 px of the left or right edge except the flat ground band along the bottom, which must be the same height at both side edges. Move or shorten whatever crosses.'],
  ['It is too tidy', 'The shapes are too regular. Vary the heights, widths and spacing, make some lean, break or sag, and remove any even repetition or symmetry.'],
  ['The detail is too fine', 'Simplify: use the face and shade greys only as a few large flat planes, and make nothing thinner than 5 px. The picture is shrunk 2.4 times.'],
  ['The hidden thing is too obvious', 'Make the out-of-place thing smaller and move it off-centre, in the same flat greys as its surroundings, so it is only noticed on a second look.'],
  ['It copied the black ground from the screenshot', 'Do not paint the near-black ground or platforms from the screenshot. Paint only the distant background layer described, on an empty background.'],
];
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hollowcyber: the backdrop book</title>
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
  .save { margin-left:auto; color: var(--dim); font-size: 13.5px; }
  .row { display:flex; gap: 16px; flex-wrap: wrap; align-items:flex-start; } .row img { width: 260px; max-width: 100%; border-radius: 10px; border:1px solid var(--line); } .row > div { flex: 1 1 320px; min-width: 0; }
  .ramp { height: 16px; border-radius: 8px; border: 1px solid #fff2; margin: 10px 0 4px; }
  dl { display:grid; grid-template-columns: 70px 1fr; gap: 4px 12px; margin: 10px 0 6px; font-size: 14.5px; } dt { color: var(--dim); } dd { margin:0; overflow-wrap: anywhere; }
  .layer { display:flex; gap: 12px; border-top: 1px solid var(--line); padding: 12px 0 4px; } .layer > div { flex: 1; min-width: 0; }
  .grey { flex: 0 0 14px; border-radius: 4px; align-self: stretch; } .fn { color: var(--dim); font-size: 13.5px; } .what { color: var(--dim); font-size: 14.5px; }
  button.copy { background: var(--hot); color:#1a0d02; border:0; border-radius: 8px; padding: 9px 16px; font-weight: 700; font-size: 14.5px; cursor:pointer; min-height: 42px; margin-top: 8px; }
  button.copy.done { background: #7be0a4; }
  details { margin-top: 8px; } summary { cursor:pointer; color: var(--dim); font-size: 14px; }
  pre { white-space: pre-wrap; word-break: break-word; background:#0a090d; border:1px solid var(--line); border-radius: 8px; padding: 12px; font: 13px/1.5 ui-monospace, Menlo, Consolas, monospace; color:#d8d3e2; max-height: 460px; overflow:auto; }
  ol, ul { padding-left: 22px; } li { margin: 5px 0; }
  .fix { border-top: 1px solid var(--line); padding: 10px 0; } .fix strong { display:block; } .fix button { margin-top: 6px; background:none; border:1px solid var(--line); color: var(--ink); border-radius: 8px; padding: 6px 12px; cursor:pointer; min-height: 36px; }
  .sw { display:inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -1px; margin: 0 5px 0 2px; border:1px solid #fff3; }
</style></head><body><main>
<div class="eyebrow">Hollowcyber · prompt book</div>
<h1>The backdrop book</h1>
<p class="lead">The saturated depth behind the dark ground: three layers for each of the ${M.PLACES.length} places, ${M.PLACES.length * 3} paintings in all. They are painted in grey and coloured in the game.</p>
<nav><a href="#method">The method</a><a href="#workflow">How to use it</a><a href="#cards">The cards</a><a href="#fixes">If Sol falls short</a></nav>

<h2 id="method">The method</h2>
<ul>
  <li><strong>Paint grey, colour later.</strong> Each layer is painted in flat greys, and the game tints it with a gradient map: dark grey becomes the deep colour of the place, light grey its bright air. Changing a place's mood is then a change of ramp, not a repaint.</li>
  <li><strong>Value is distance.</strong> The near layer is dark grey, the middle one mid grey, the far one pale. With the game's mist between them, far things melt into the air and nothing in the background has a hard break with what is behind it.</li>
  <li><strong>The background blends; the ground does not.</strong> The background's colours run into each other, and the walkable ground stays near-black against them. That contrast is how the way forward is read.</li>
  <li><strong>The saturation lives in the mid-tones.</strong> The ramps stay away from black and white, so the air stays vivid. The shapes leave most of the canvas open for it.</li>
  <li><strong>Outdoor places use neighbouring colours; indoor places use opposites.</strong> Outdoors, the ramp and lights sit side by side on the colour wheel, which gives distance. Indoors, the lights take the colour opposite the air, which closes the space in.</li>
  <li><strong>Something is wrong in every place.</strong> Each middle layer hides one thing that should not be there, small enough to miss the first time.</li>
</ul>

<h2 id="workflow">How to use this book</h2>
<ol>
  <li><strong>Pick a place and paint far, then middle, then near.</strong> Start with Fiberwood: it is the closest to a forest and the easiest to judge.</li>
  <li><strong>Attach the card's screenshot</strong> and, for the middle and near layers, the layers already painted. Then copy that layer's prompt.</li>
  <li><strong>Check it:</strong> flat greys only, a flat side view, most of the canvas empty, nothing near the left or right edge except the ground band, no mist or sky.</li>
  <li><strong>Send me the three layers</strong> under the file names on the card. I key out the background, shrink them, tint them with the place's ramp, put mist between them and set them sliding at different speeds.</li>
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
fs.writeFileSync(path.join(ROOT, 'docs', 'backdrop-book.html'), html);
console.log('wrote docs/backdrop-book.html:', M.PLACES.length, 'places,', M.PLACES.length * 3, 'prompts,', (html.length / 1024 | 0) + ' kB');
for (const p of M.PLACES) console.log(p.id, JSON.stringify(ramp(p)));

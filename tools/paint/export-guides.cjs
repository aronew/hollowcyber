#!/usr/bin/env node
// Export paint guides for a room from the running game (start `npm run dev` first).
//   node tools/paint/export-guides.cjs [http://localhost:5173] [R12]
// Writes art/rooms/<room>/guides/: one PNG per layer canvas at its native size, one PNG per prop kind (props/, and fg/
// for foreground kinds) at 64 px per tile, a composed screen (keyart.png), one composed frame per terrain window
// (scene_<n>.png), the whole room in one frame (room.png) and meta.json describing where every picture sits in the room.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const base = process.argv[2] || 'http://localhost:5173', roomId = process.argv[3] || 'R12';
const out = path.join(__dirname, '../../art/rooms', roomId, 'guides');
const PROP_PPT = 64;

(async () => {
  fs.mkdirSync(path.join(out, 'props'), { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('page error:', e.message));
  await page.goto(`${base}/?guide=1&room=${roomId}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__hc && window.__hc.scene, null, { timeout: 30000 });
  if (await page.evaluate(() => window.__hc.roomId) !== roomId) throw new Error(`no look file for ${roomId} (src/rooms/${roomId}.look.js)`);
  await page.waitForTimeout(1200);
  await page.locator('#game canvas').screenshot({ path: path.join(out, 'keyart.png') });

  const save = (file, url) => fs.writeFileSync(path.join(out, file), Buffer.from(url.split(',')[1], 'base64'));
  const meta = { room: roomId, tile: 32, layers: {}, props: {}, fg: {}, palette: null, camera: null };

  const layers = await page.evaluate(() => [...window.__hc.registry].filter(([k]) => /^(band_|terrain_face_)/.test(k))
    .map(([key, v]) => ({ key, rect: v.rect, ppt: v.ppt, url: v.canvas.toDataURL('image/png') })));
  for (const l of layers) { save(l.key + '.png', l.url); meta.layers[l.key] = { rect: l.rect, ppt: l.ppt }; }

  // one clean copy of each prop kind, at one scale, for a prop sheet; foreground kinds (named fg...) go on a sheet of their own
  const props = await page.evaluate(ppt => {
    const { PROPS, propColours, pal, layer, scene } = window.__hc, seen = new Map();
    for (const p of scene.lookProps) {
      const id = `${p.kind}_${p.w}x${p.h}`;
      if (seen.has(id) || p.kind === 'fgCable') continue;
      const L = layer('export_' + id, [0, 0, p.w, p.h], ppt);
      PROPS[p.kind](L.g, p.w, p.h, propColours(pal, 0), p);
      seen.set(id, { id, kind: p.kind, w: p.w, h: p.h, fg: p.kind.startsWith('fg'), url: L.c.toDataURL('image/png') });
    }
    return [...seen.values()];
  }, PROP_PPT);
  meta.fg = {};
  fs.mkdirSync(path.join(out, 'fg'), { recursive: true });
  for (const p of props) {
    save(`${p.fg ? 'fg' : 'props'}/${p.id}.png`, p.url);
    meta[p.fg ? 'fg' : 'props'][p.id] = { kind: p.kind, w: p.w, h: p.h, ppt: PROP_PPT };
  }

  Object.assign(meta, await page.evaluate(() => ({
    palette: window.__hc.pal,
    camera: { x: window.__hc.scene.cx, y: window.__hc.scene.cy },
    roomSize: [window.__hc.room.w, window.__hc.room.h],
    solid: Array.from({ length: window.__hc.room.h + 6 }, (_, j) => Array.from({ length: window.__hc.room.w + 6 }, (_, i) => window.__hc.room.solid(i - 3, window.__hc.room.h + 2 - j) ? '#' : '.').join('')),
    // air with a building's back wall behind it (the look file's `interiors`): part of the structure's painting too
    inside: Array.from({ length: window.__hc.room.h + 6 }, (_, j) => Array.from({ length: window.__hc.room.w + 6 }, (_, i) => window.__hc.inside(i - 3, window.__hc.room.h + 2 - j) ? '#' : '.').join('')),
  })));
  // One composed frame per terrain window (guides/terrain_windows.json, the same list compose.py cuts by): the whole
  // scene seen through that window at 32 px per tile with the camera on its centre, so the structure sits exactly
  // where its sheet has it. The foreground stack is off; nothing else is drawn in front of the structure.
  // These are still pictures from fixed eyes, not game frames (RoomScene.place): the room's eye for everything out of
  // doors and each building's own for its insides, whichever window is shown. So every window is a piece of one
  // picture of the room, and the paintings made over them join.
  const wf = path.join(out, 'terrain_windows.json');
  const windows = fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, 'utf8')) : [];
  for (const f of fs.readdirSync(out)) if (/^scene_\d+\.png$/.test(f)) fs.unlinkSync(path.join(out, f));
  for (const [i, w] of windows.entries()) {
    const [x0, y0, x1, y1] = w.rect, tw = x1 - x0, th = y1 - y0;
    await page.setViewportSize({ width: tw * meta.tile, height: th * meta.tile });
    await page.goto(`${base}/?guide=1&room=${roomId}&view=${tw}x${th}&cam=${(x0 + x1) / 2},${(y0 + y1) / 2}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__hc && window.__hc.scene, null, { timeout: 30000 });
    await page.evaluate(() => window.__hc.scene.setSwitch('front', false));
    await page.waitForTimeout(800);
    save(`scene_${i}.png`, await page.evaluate(() => new Promise(done => window.__game.renderer.snapshot(img => done(img.src)))));
  }
  meta.scenes = windows.map((w, i) => ({ file: `scene_${i}.png`, rect: w.rect, ppt: meta.tile }));

  // The whole room in one frame (room.png), for painting it in one go: the room with a tile of margin, grown to the
  // nearest shape an image model keeps (3:1, 21:9, 2:1, 16:9, 3:2, 4:3, 1:1 and the upright ones). Handed any other
  // shape, a model adds to the picture or stretches it to get to one of these.
  const SHAPES = [[3, 1], [7, 3], [2, 1], [16, 9], [3, 2], [4, 3], [1, 1], [3, 4], [2, 3], [9, 16], [1, 2]];
  const w0 = meta.roomSize[0] + 2, h0 = meta.roomSize[1] + 2;
  const [sw, sh] = SHAPES.map(([a, b]) => { const k = Math.max(Math.ceil(w0 / a), Math.ceil(h0 / b)); return [a * k, b * k]; }).sort((p, q) => p[0] * p[1] - q[0] * q[1])[0];
  const R = [-1 - Math.floor((sw - w0) / 2), -1 - Math.floor((sh - h0) / 2), 0, 0]; R[2] = R[0] + sw; R[3] = R[1] + sh;
  if (R[0] < -3 || R[1] < -3 || R[2] > meta.roomSize[0] + 3 || R[3] > meta.roomSize[1] + 3) console.warn(`room.png reaches past the 3 tiles of structure drawn around the room: ${R}`);
  await page.setViewportSize({ width: (R[2] - R[0]) * meta.tile, height: (R[3] - R[1]) * meta.tile });
  await page.goto(`${base}/?guide=1&room=${roomId}&view=${R[2] - R[0]}x${R[3] - R[1]}&cam=${(R[0] + R[2]) / 2},${(R[1] + R[3]) / 2}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__hc && window.__hc.scene, null, { timeout: 30000 });
  await page.evaluate(() => window.__hc.scene.setSwitch('front', false));
  await page.waitForTimeout(800);
  save('room.png', await page.evaluate(() => new Promise(done => window.__game.renderer.snapshot(img => done(img.src)))));
  meta.roomSheet = { file: 'room.png', rect: R, ppt: meta.tile };

  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(`wrote ${layers.length} layers, ${props.length} props, keyart.png, ${windows.length} terrain frames, room.png and meta.json to ${path.relative(process.cwd(), out)}`);
  await browser.close();
})();

import * as Phaser from 'phaser';
import { TILE, W, H, VIEW_TW, VIEW_TH, BIOME, ROOM, MOVE, CAM, GUIDE, PIXEL, APRON, SCENE, WANT_SCENE, useScene, QUERY, SHOT_CAM, f, reopen } from '../config.js';
import { Room } from '../room.js';
import { Hero } from '../hero.js';
import { HeroView, preloadHero } from '../heroView.js';
import { Dummy } from '../dummy.js';
import { Bolts } from '../gun.js';
import { demoAnchors, AnchorView } from '../grapple.js';
import { makeInput } from '../input.js';
import { palette, num, biomeIds, biomeInfo } from '../look/palette.js';
import { layer, addTexture, lightTextures, PROPS, propColours, box, poly, disc, registry } from '../look/draw.js';
import { buildTerrain } from '../look/terrain.js';
import { buildInteriors, insideCells, roofedCells } from '../look/structure.js';
import { buildBackdrop, buildSky, STREET_Z } from '../look/backdrop.js';
import { RainSheet, Splashes } from '../fx/rain.js';
import { Mirror, surfaces, roadOf } from '../fx/mirror.js';
import { Street } from '../fx/street.js';
import { pixelize, setPalette, shrink } from '../look/pixelize.js';
import { rooms, roomIds, painted } from '../rooms/index.js';

const look = rooms[ROOM] || rooms.R12, roomJson = look.grid;
const PLACE = BIOME || roomJson.zone || 'trunkways';   // whose accent and weather the room wears

const ADD = Phaser.BlendModes.ADD;
const SLICES = 6, SLICE_STEP = 0.5;      // the structure is 3 tiles deep behind the play plane
const FRONT_BLACK = 13;                  // a foreground layer this far in front of the play plane is a pure silhouette
export const frontShade = z => Math.pow(Math.max(0, Math.min(1, 1 + z / FRONT_BLACK)), 1.25);

export class RoomScene extends Phaser.Scene {
  constructor() { super('room'); }

  // Paintings are optional: if public/paint/<room>/manifest.json exists, its pictures replace the matching placeholders.
  preload() {
    preloadHero(this);
    if (GUIDE || QUERY.get('paint') === '0' || !painted.includes(roomJson.id)) return;
    this.load.json('paint', `paint/${roomJson.id}/manifest.json`);
    this.load.once('filecomplete-json-paint', (key, type, m) => {
      const base = `paint/${m.room}/`;
      if (WANT_SCENE && m.scene?.length) {                             // the paintings are the scene: only what stands in front of it is still loaded
        useScene();
        m.scene.forEach((s, i) => this.load.image('paint_scene_' + i, base + s.file));
        for (const [id, p] of Object.entries(m.props || {})) if (id.startsWith('fg')) this.load.image('paint_prop_' + id, base + p.file);
        return;
      }
      for (const [id, b] of Object.entries(m.bands || {})) this.load.image('paint_band_' + id, base + b.file);
      (m.terrain || []).forEach((t, i) => this.load.image('paint_terrain_' + i, base + t.file));
      for (const [id, p] of Object.entries(m.props || {})) this.load.image('paint_prop_' + id, base + p.file);
    });
  }

  // A placeholder and its painting share one switch: whichever is current follows the group's visibility.
  pair(placeholders, paintings) {
    const scene = this, o = {
      vis: true,
      setVisible(v) { this.vis = v; for (const x of placeholders) x.setVisible(v && !scene.usePaint); for (const x of paintings) x.setVisible(v && scene.usePaint); return this; },
    };
    this.pairs.push(o); return o.setVisible(true);
  }

  create() {
    const pal = this.pal = palette(PLACE), room = this.room = new Room(roomJson);
    const paint = this.paint = this.cache.json.get('paint') || null;
    const has = key => this.textures.exists(key);
    this.usePaint = !!paint; this.pairs = [];
    this.groups = { rain: [], wet: [], glow: [], depth: [], front: [], city: [], grid: [], veil: [], actor: [] };
    this.floorLights = []; this.fades = []; this.fgReport = [];
    // Still pictures (paint guides) are drawn from fixed eyes, not from the camera: see `place`. The room has one eye
    // for everything out of doors. A building has its own, at the same height, for its depth and its insides, and
    // owns the strip of the picture it stands in (`eyes` in the look file); what lies between belongs to the room's.
    this.eye = look.eye || [room.w / 2, VIEW_TH / 2];
    this.strips = null;
    if (SHOT_CAM) {
      const own = [...(look.eyes || [])].sort((a, b) => a.x[0] - b.x[0]); let at = -1e6; this.strips = [];
      for (const e of own) { if (e.x[0] > at) this.strips.push({ x0: at, x1: e.x[0], ex: this.eye[0] }); this.strips.push({ x0: e.x[0], x1: e.x[1], ex: e.eye }); at = e.x[1]; }
      this.strips.push({ x0: at, x1: 1e6, ex: this.eye[0] });
    }
    // A room with no eyes of its own gets a softer rule for its depth: the structure's sides and the walls inside it
    // are seen as if from nearly in front of each one (`soft` of the way toward the room's eye), so a wall at the
    // far end of a wide room does not show five tiles of its side. Up and down stay true to the one horizon.
    this.soft = SHOT_CAM && !look.eyes ? look.soft ?? 0.3 : null;
    const softK = z => 1 - this.soft * (1 - f(z));
    const stripAt = x => this.strips.find(s => x >= s.x0 && x < s.x1) || this.strips[this.strips.length - 1];
    this.eyeAt = x => this.strips ? stripAt(x).ex : null;
    // the part of a picture `tiles` wide, laid from tile x0 at depth factor k, that falls in a strip: [first, last) in tiles
    const inStrip = (s, x0, tiles, k) => [Math.max(x0, s.ex + (s.x0 - s.ex) / k), Math.min(x0 + tiles, s.ex + (s.x1 - s.ex) / k)];
    lightTextures(this);
    // the street: the ground level with the most floor. The buildings behind stand on it and the road runs to the
    // camera. Only a room whose look file describes a street has one; `ground` is where the backdrop stands.
    const street = look.street ? roomStreet(room) : null, ground = look.ground ?? (street ? street.y : 0), road = this.road = GUIDE || SCENE ? null : street;
    if (PIXEL) {
      // light stays smooth over hard-edged art; every painting is snapped to one palette
      for (const k of ['glow', 'cone', 'streak', 'fadeDown', 'fadeRoad']) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
      if (paint?.palette) setPalette([...paint.palette, pal.amber, pal.amberDeep, pal.red, pal.cold, pal.accent, '#020306', '#f4f6fa']);
    }

    // sky, then the city bands with a veil of haze over each
    const sky = this.add.image(0, 0, buildSky(this, pal, W, H)).setOrigin(0).setScrollFactor(0).setDisplaySize(W, H).setDepth(0);
    buildBackdrop(this, room, pal, ground, SHOT_CAM && this.eye, look.backdrop).forEach((b, i) => {
      const d = 10 + i * 10;
      const band = this.place(this.add.image(0, 0, b.key).setOrigin(0, 0).setDepth(d), b.rect[0], b.rect[3], b.z);
      const pk = 'paint_band_' + b.id;
      if (has(pk)) {
        const r = paint.bands[b.id].rect, k = f(b.z), w = Math.round((r[2] - r[0]) * TILE * k), h = Math.round((r[3] - r[1]) * TILE * k);
        const pb = this.place(this.add.image(0, 0, PIXEL ? this.pixelTex(pk, w, h, { hard: b.id !== 'far', dither: b.id === 'far' ? 2 : 4, sharpen: b.id === 'far' ? 0.3 : 0.5 }) : pk).setOrigin(0, 0).setDepth(d), r[0], r[3], b.z);
        if (!PIXEL) pb.setDisplaySize(w, h);
        this.groups.city.push(this.pair(b.id === 'far' ? [band, sky] : [band], [pb]));
      } else this.groups.city.push(band);
      if (b.id === 'near') {                                           // under the street there is only ground
        const k = f(b.z), below = this.place(this.add.image(0, 0, 'px').setOrigin(0, 0).setDepth(d + 0.5).setTint(num(pal.dark)), b.rect[0], ground, b.z);
        below.setDisplaySize((b.rect[2] - b.rect[0]) * TILE * k, 40 * TILE * k);
      }
      for (const l of b.lights) this.groups.city.push(this.addLight(l, d + 1));
      const veil = this.add.image(0, 0, 'px').setOrigin(0).setScrollFactor(0).setDisplaySize(W, H).setDepth(d + 2).setTint(num(pal.haze)).setAlpha([0.14, 0.12, 0.16][i]);
      this.groups.city.push(veil); this.groups.veil.push(veil);
    });

    // back walls of the rooms cut into buildings, at the far end of the structure's depth
    const wallZ = SLICES * SLICE_STEP, mid = r => (r[0] + r[2]) / 2;
    const soft = this.soft != null, bounds = [-4, -4, room.w + 4, room.h + 4];
    const wallLight = (x, y, color, r, a, it) => this.addLight({ x, y, z: wallZ, color, r, a, eye: soft ? null : this.eyeAt(mid(it.rect)), soft }, 49.5);
    const view = soft ? { ex: this.eye[0], ey: this.eye[1], kx: softK(wallZ), k: f(wallZ) } : null;
    for (const w of buildInteriors(this, pal, look.interiors, wallZ, wallLight, { bounds, view })) {
      const q = TILE * f(wallZ), s = this.strips && stripAt(mid(w.rect));
      const im = this.add.image(0, 0, w.key).setOrigin(0, 0).setDepth(49);
      if (soft) { this.place(im.setScale(softK(wallZ) / f(wallZ), 1), w.full[0], w.full[3], wallZ, null, true); continue; }   // drawn to its openings already
      this.place(im, w.full[0], w.full[3], wallZ, s && s.ex);
      // In the game a wall ends where its building ends. In a still picture it is seen from its building's eye and
      // fills that building's strip of the picture, which takes a little more wall than the building is wide (`over`).
      const [a, b] = s ? inStrip(s, w.full[0], w.full[2] - w.full[0], f(wallZ)) : [w.rect[0], w.rect[2]], [lo, hi] = s ? [w.full[1], w.full[3]] : [w.rect[1], w.rect[3]];
      im.setCrop((a - w.full[0]) * q, (w.full[3] - hi) * q, (b - a) * q, (hi - lo) * q);
    }

    // the structure: stacked depth slices, then the collision-exact face
    for (const c of buildTerrain(this, room, pal, look.parts)) {
      for (let k = look.flat ? 0 : SLICES; k >= 1; k--) {             // a flat room shows no tops or sides in depth
        const z = k * SLICE_STEP, t = k / SLICES, g = Math.round(150 + 105 * t);
        const slice = () => this.add.image(0, 0, c.band).setOrigin(0, 0).setScale(f(z)).setDepth(56 - k).setTint(g << 16 | g << 8 | Math.min(255, g + 8));
        if (!this.strips) { this.groups.depth.push(this.place(slice(), c.x0, c.y1, z)); continue; }
        if (soft) { this.groups.depth.push(this.place(slice().setScale(softK(z), f(z)), c.x0, c.y1, z, null, true)); continue; }
        for (const s of this.strips) {                                 // a still picture: each strip from its own eye
          const [a, b] = inStrip(s, c.x0, c.x1 - c.x0, f(z)); if (b <= a) continue;
          const img = this.place(slice(), c.x0, c.y1, z, s.ex);
          this.groups.depth.push(img.setCrop(Math.floor((a - c.x0) * TILE), 0, Math.ceil((b - a) * TILE) + 1, img.height));
        }
      }
      this.add.image(c.x0 * TILE, (room.h - c.y1) * TILE, c.face).setOrigin(0, 0).setDepth(100);
    }
    (paint?.terrain || []).forEach((t, i) => {
      if (!has('paint_terrain_' + i)) return;
      const [x0, y0, x1, y1] = t.rect, w = (x1 - x0) * TILE, h = (y1 - y0) * TILE;
      const im = this.add.image(x0 * TILE, (room.h - y1) * TILE, PIXEL ? this.pixelTex('paint_terrain_' + i, w, h, { dither: 6, sharpen: 0.3 }) : 'paint_terrain_' + i).setOrigin(0, 0).setDepth(101);
      this.pair([], [PIXEL ? im : im.setDisplaySize(w, h)]);
    });

    // The paintings as the scene: one picture of the room on the play plane, in front of everything built above. With
    // the "painted" switch off it steps aside and the placeholder room behind it shows.
    if (SCENE) {
      const parts = paint.scene.map((s, i) => ({ ...s, img: this.textures.get('paint_scene_' + i).getSourceImage() }));
      if (PIXEL) {                                                    // redrawn as pixel art in one go, so the pieces share one grid
        const X0 = Math.min(...parts.map(s => s.rect[0])), X1 = Math.max(...parts.map(s => s.rect[2])), [, Y0, , Y1] = parts[0].rect;
        const q = parts[0].img.height / (Y1 - Y0), whole = document.createElement('canvas');
        whole.width = Math.round((X1 - X0) * q); whole.height = parts[0].img.height;
        const g = whole.getContext('2d');
        for (const s of parts) g.drawImage(s.img, Math.round((s.rect[0] - X0) * q), 0);
        this.textures.addCanvas('scene_px', pixelize(whole, (X1 - X0) * TILE, (Y1 - Y0) * TILE, { dither: 5, sharpen: 0.4 }));
        this.pair([], [this.add.image(X0 * TILE, (room.h - Y1) * TILE, 'scene_px').setOrigin(0, 0).setDepth(102)]);
      } else this.pair([], parts.map((s, i) => {
        const [x0, y0, x1, y1] = s.rect;
        return this.add.image(x0 * TILE, (room.h - y1) * TILE, 'paint_scene_' + i).setOrigin(0, 0).setDepth(102).setDisplaySize((x1 - x0) * TILE, (y1 - y0) * TILE);
      }));
    }

    if (road) this.street = new Street(this, room, road, pal, { back: STREET_Z, kerbFar: STREET_Z - 3, holeBack: SLICES * SLICE_STEP, ...(look.street || {}) },
      Phaser.Math.Clamp(road.y + CAM.LIFT, VIEW_TH / 2 - APRON, room.h - VIEW_TH / 2) - road.y);

    // dressing
    this.lookProps = look.props;
    look.props.forEach((p, i) => this.addProp(p, i));

    // hero
    this.hero = new Hero(room, ...look.spawn);
    for (const pose of ['a', 'b', 'j']) heroTexture(this, pal, 'hero_' + pose, pose);
    this.heroView = new HeroView(this, this.hero, { a: 'hero_a', b: 'hero_b', j: 'hero_j' });
    this.groups.actor.push(...this.heroView.objects);
    // a training post on the first flat ground to the right of where she starts
    this.dummies = []; this.hitstop = 0; this.bolts = new Bolts();
    for (let dx = 5; dx < 14 && !this.dummies.length; dx++) {
      const x = Math.floor(look.spawn[0]) + dx;
      for (let y = Math.ceil(look.spawn[1]) + 1; y >= Math.floor(look.spawn[1]) - 3; y--) {
        if (room.solid(x, y - 1) && !room.solid(x, y) && !room.solid(x, y + 1) && room.solid(x - 1, y - 1) && room.solid(x + 1, y - 1)) { this.dummies.push(new Dummy(this, x + 0.5, y)); break; }
      }
    }
    for (const d of this.dummies) this.groups.actor.push(...d.objects);
    // anchors for the grapple: the room's own if its look file lists any, else a few hung up for the look test
    this.hero.anchors = (look.anchors || demoAnchors(room, look.spawn)).map(a => Array.isArray(a) ? { x: a[0], y: a[1] } : a);
    this.anchorView = new AnchorView(this, this.hero.anchors);
    this.groups.actor.push(...this.anchorView.objects);

    // weather. A room under a roof with the weather `beyond` keeps only the far sheet: rain seen through its openings.
    const beyond = look.weather === 'beyond';
    this.rain = [new RainSheet(this, { count: 240, z: 14, depth: SCENE ? 103 : 40, alpha: 0.22 })];
    if (!beyond) this.rain.push(
      new RainSheet(this, { count: 260, z: 1.5, depth: SCENE ? 104 : 90, alpha: 0.42 }),
      new RainSheet(this, { count: 60, z: -5, depth: 185, alpha: 0.34, len: 1.5 }),
    );
    const roofed = look.interiors ? (x, y) => !room.solid(Math.floor(x), Math.floor(y)) && roofedCells(look.interiors, x, y) : null;
    this.splashes = new Splashes(this, room, 112, beyond ? 0 : 70, roofed);
    this.dryAt = !beyond && roofed && ((sx, sy) => roofed((this.cameras.main.scrollX + sx) / TILE, room.h - (this.cameras.main.scrollY + sy) / TILE));
    this.groups.rain.push(...this.rain.slice(0, 2), this.splashes);
    if (!beyond) this.groups.front.push(this.rain[2]);

    // wet floors. A scene picture has its own painted into it.
    if (!SCENE) {
      this.mirror = new Mirror(this, room, 150, { roadDepth: 58, roadZ: SLICES * SLICE_STEP, streetZ: STREET_Z, lipAlpha: this.usePaint ? 0.4 : 0.95, road, lights: this.floorLights });
      this.groups.wet.push(this.mirror);
    }

    // collision overlay, off by default
    const grid = this.add.graphics().setDepth(195).setVisible(false);
    grid.lineStyle(1, 0x35e0ff, 0.6);
    for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) if (room.solid(x, y)) grid.strokeRect(x * TILE, (room.h - 1 - y) * TILE, TILE, TILE);
    this.groups.grid.push(grid);

    hudTexture(this, pal);
    this.groups.actor.push(this.add.image(14 * TILE / 32, 12 * TILE / 32, 'hud').setOrigin(0).setScrollFactor(0).setDepth(200));

    // lens: bloom from the bright pixels, then a vignette
    const cam = this.cameras.main;
    cam.setBackgroundColor(pal.skyTop);
    if (!GUIDE) try {
      const pf = cam.filters.internal.addParallelFilters();
      pf.top.addThreshold(0.42, 0.95);
      pf.top.addBlur(1, 2, 2, 1.4, 0xffffff, 4);
      pf.blend.blendMode = ADD; pf.blend.amount = 0.75;
      this.bloom = pf;
      const grade = cam.filters.internal.addColorMatrix();
      grade.colorMatrix.brightness(1.12).saturate(0.12, true);
      cam.filters.external.addVignette(0.5, 0.5, 0.86, 0.32);
    } catch (e) { console.warn('lens filters unavailable', e); }

    this.input2 = makeInput(this);
    this.acc = 0;
    const t = this.camTarget();
    this.cx = t.x; this.cy = t.y; this.lookX = 0;
    this.applyCamera(0);
    this.buildChips();
    const bi = biomeInfo(PLACE);                                      // weather follows the biome plan, unless the room says
    if (look.weather ? !['rain', 'beyond'].includes(look.weather) : bi.sky && bi.sky !== 'open') { this.setSwitch('rain', false); for (const r of this.rain) r.setVisible(false); }
    if ((bi.wet ?? 1) < 0.5) this.setSwitch('wet', false);
    if (GUIDE) {                                                      // layout only: no weather, light, haze or actors
      for (const id of ['rain', 'wet', 'glow']) this.setSwitch(id, false);
      for (const r of this.rain) r.setVisible(false);
      for (const o of [...this.groups.veil, ...this.groups.actor]) o.setVisible(false);
      this.groups.city = this.groups.city.filter(o => !this.groups.veil.includes(o));
      document.getElementById('chips').style.display = 'none'; document.getElementById('help').style.display = 'none';
    }
    if (PIXEL) for (const key of this.textures.getTextureKeys()) if (key.startsWith('paint_') && !key.includes('@')) this.textures.remove(key);
    if (this.fgReport.length) console.info('foreground pieces grown past the frame edge:', this.fgReport.join(', '));
    window.__hc = { scene: this, hero: this.hero, registry, room, roomId: roomJson.id, pal, PROPS, propColours, layer, inside: (x, y) => !room.solid(x, y) && insideCells(look.interiors, x, y) };
  }

  // Put an object at a real position in space. Scale is handled by the caller (textures are drawn at their depth's
  // pixel density, or scaled by f). In the game the camera does the perspective. A paint guide through a window is a
  // still picture, so the object is pinned where a fixed eye sees it: the room's eye, or the eye at `eyeX` (a
  // building's own, for its depth, its insides and what stands in them). Every eye is at the room's eye height, so
  // the whole picture has one horizon, and any window onto it is a piece of the same picture.
  place(obj, x, y, z, eyeX = null, soft = false) {
    const k = f(z), wx = x * TILE, wy = (this.room.h - y) * TILE;
    if (this.strips) {
      const px = (eyeX ?? this.eye[0]) * TILE, py = (this.room.h - this.eye[1]) * TILE;
      const kx = soft && this.soft != null ? 1 - this.soft * (1 - k) : k;   // the structure's own depth, in a room without eyes
      return obj.setScrollFactor(1).setPosition(px + (wx - px) * kx, py + (wy - py) * k);
    }
    return obj.setScrollFactor(k).setPosition(W / 2 + (wx - W / 2) * k, H / 2 + (wy - H / 2) * k);
  }

  addLight(l, depth) {
    const k = f(l.z), col = this.pal[l.color] || l.color;
    const g = this.place(this.add.image(0, 0, 'glow').setBlendMode(ADD).setDepth(depth).setTint(num(col)).setAlpha(l.a ?? 0.8), l.x, l.y, l.z, l.eye, l.soft);
    const s = l.r * 2 * TILE * k / 128;
    g.setScale(s * (l.sx || 1), s);
    if (l.blink) this.tweens.add({ targets: g, alpha: 0.05, duration: l.blink, delay: l.phase || 0, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
    this.groups.glow.push(g);
    return g;
  }

  addProp(p, i) {
    const k = f(p.z), front = p.z < 0;
    const L = layer(`prop_${i}_${p.kind}`, [0, 0, p.w, p.h], TILE * k);
    PROPS[p.kind](L.g, p.w, p.h, propColours(this.pal, p.z), p);
    const pk = `paint_prop_${p.kind}_${p.w}x${p.h}`, painted = this.textures.exists(pk);
    const dw = p.w * TILE * k, dh = p.h * TILE * k, iw = Math.max(2, Math.round(dw)), ih = Math.max(2, Math.round(dh));
    // `exact` pictures were made at the size they are shown, so they are not resampled again
    const put = (key, exact, y = p.y) => {
      const im = this.place(this.add.image(0, 0, key).setOrigin(0, 1).setDepth(front ? 170 - p.z : 80 - p.z), p.x, y, p.z, p.inside ? this.eyeAt(p.x) : null, !!p.inside);
      return exact ? im : im.setDisplaySize(dw, dh);
    };
    if (front) {
      // Foreground: darker the nearer it is to the camera, down to a silhouette against the lens.
      // A foreground piece never shows its loose end. One that stands has its bottom below the frame even at the
      // lowest camera; one that hangs (`hang`) has its top above the frame at the highest camera it is seen from.
      // A piece placed short of that is grown past the frame edge by repeating its last rows. `tied` pieces are
      // fixed to another piece and are left alone.
      const half = VIEW_TH / 2 / k, lowCam = VIEW_TH / 2 - APRON, highCam = p.seen ? p.seen[1] + 1.3 : this.room.h - VIEW_TH / 2;
      const down = GUIDE || p.hang || p.tied ? 0 : Math.max(0, p.y - (lowCam - half - 0.5));
      const up = GUIDE || !p.hang ? 0 : Math.max(0, highCam + half + 0.5 - (p.y + p.h));
      const grow = [Math.ceil(up * TILE * k), Math.ceil(down * TILE * k)], y = p.y - grow[1] / (TILE * k);
      if (grow[0] || grow[1]) this.fgReport.push(`${p.kind}@${p.x},${p.z} ${grow[0] ? 'up ' + up.toFixed(1) : 'down ' + down.toFixed(1)}`);
      const base = put(this.bakeFront(`fgA_${i}`, L.c, p, iw, ih, grow), true, y), over = painted ? [put(this.bakeFront(`fgB_${i}`, this.textures.get(pk).getSourceImage(), p, iw, ih, grow), true, y)] : [];
      this.groups.front.push(painted ? this.pair([base], over) : base);
      if (p.seen) this.fades.push({ objs: [base, ...over], lo: p.seen[0], hi: p.seen[1] });
      return;
    }
    const img = put(addTexture(this, L), PIXEL);
    if (painted) this.pair([img], [PIXEL ? put(this.pixelTex(pk, iw, ih), true) : put(pk)]);
    if (!p.light) return;
    const l = p.light, lx = p.x + l.dx, ly = p.y + l.dy, col = num(this.pal[l.color]);
    this.addLight({ x: lx, y: ly, z: p.z, color: l.color, r: l.r, a: l.a, sx: l.sx, blink: l.blink, phase: l.phase, eye: p.inside ? this.eyeAt(p.x) : null, soft: !!p.inside }, 82);
    if (l.cone) {
      const c = this.place(this.add.image(0, 0, 'cone').setOrigin(0.5, 0).setBlendMode(ADD).setDepth(82).setTint(col).setAlpha(l.cone[2] ?? 0.26), lx, ly, p.z, p.inside ? this.eyeAt(p.x) : null, !!p.inside);
      c.setDisplaySize(l.cone[0] * TILE * k, l.cone[1] * TILE * k); this.groups.glow.push(c);
    }
    if (l.floor !== undefined) {                                      // light lying on the wet road under it
      this.floorLights.push({ x: lx, y: l.floor, z: p.z, color: col, a: l.a, w: (l.sx || 1) * 1.3, blink: l.blink, phase: l.phase });
      const pool = this.place(this.add.image(0, 0, 'glow').setBlendMode(ADD).setDepth(60).setTint(col).setAlpha((l.a ?? 0.8) * 0.7), lx, l.floor, p.z, p.inside ? this.eyeAt(p.x) : null, !!p.inside);
      pool.setDisplaySize(l.r * (l.sx || 1) * 1.7 * TILE * k, 0.7 * TILE * k);
      const streak = this.place(this.add.image(0, 0, 'streak').setOrigin(0.5, 0).setBlendMode(ADD).setDepth(60).setTint(col).setAlpha((l.a ?? 0.8) * 0.75), lx, l.floor, p.z, p.inside ? this.eyeAt(p.x) : null, !!p.inside);
      streak.setDisplaySize((l.sx || 1) * 1.1 * TILE * k, 3.4 * TILE);
      this.groups.glow.push(pool, streak);
      if (l.blink) this.tweens.add({ targets: [pool, streak], alpha: 0.02, duration: l.blink, delay: l.phase || 0, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
    }
  }

  // A painting redrawn as pixel art at exactly w x h screen pixels (see look/pixelize.js). Cached per size.
  pixelTex(srcKey, w, h, opts) {
    const key = `${srcKey}@${w}x${h}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, pixelize(this.textures.get(srcKey).getSourceImage(), w, h, opts));
    return key;
  }

  // A foreground picture, redrawn for its depth: shaded toward black as it nears the camera. In the painted look it
  // is also drawn with fewer pixels so it goes soft, like something out of focus close to the lens; pixel art stays crisp.
  bakeFront(key, src, p, iw, ih, [up, down] = [0, 0]) {
    const shade = GUIDE ? 1 : frontShade(p.z);
    if (this.textures.exists(key)) this.textures.remove(key);
    let out;
    if (PIXEL) out = pixelize(src, iw, ih, { shade, dither: 5 });
    else {
      const soft = GUIDE ? 1 : 1 + Math.max(0, -p.z - 3) * 0.55;
      const c = shrink(src, Math.max(2, Math.round(iw / soft)), Math.max(2, Math.round(ih / soft))), g = c.getContext('2d');
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(2,3,6,${(1 - shade).toFixed(3)})`; g.fillRect(0, 0, c.width, c.height);
      out = document.createElement('canvas'); out.width = iw; out.height = ih;
      const og = out.getContext('2d'); og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high'; og.drawImage(c, 0, 0, iw, ih);
    }
    if (up || down) {                                                  // grow past the frame edge: repeat a row near the end
      const tall = document.createElement('canvas'); tall.width = iw; tall.height = ih + up + down;
      const tg = tall.getContext('2d'); tg.imageSmoothingEnabled = false;
      tg.drawImage(out, 0, up);
      if (up) tg.drawImage(out, 0, Math.round(ih * 0.3), iw, 1, 0, 0, iw, up);
      if (down) tg.drawImage(out, 0, ih - 1 - Math.round(ih * 0.03), iw, 1, 0, up + ih, iw, down);
      out = tall;
    }
    this.textures.addCanvas(key, out);
    return key;
  }

  camTarget() {
    if (SHOT_CAM) return { x: SHOT_CAM[0], y: SHOT_CAM[1] };          // a paint guide holds the camera on one point
    const h = this.hero, r = this.room, hx = VIEW_TW / 2, hy = VIEW_TH / 2;
    return {
      x: Phaser.Math.Clamp(h.x + (this.lookX || 0), hx, r.w - hx),
      y: Phaser.Math.Clamp(h.y + CAM.LIFT - (this.lookY || 0), hy - APRON, r.h - hy),
    };
  }

  applyCamera(dt) {
    const cam = this.cameras.main, sx = this.cx * TILE - W / 2, sy = (this.room.h - this.cy) * TILE - H / 2;
    const dsx = sx - cam.scrollX, dsy = sy - cam.scrollY;
    const k = this.heroView ? this.heroView.fx.shakeOffset() : { x: 0, y: 0 };      // effects throw the view about a little
    cam.setScroll(sx + k.x, sy + k.y);
    for (const r of this.rain || []) r.update(dt, dt ? dsx : 0, dt ? dsy : 0, this.dryAt);
    if (this.street) this.street.update(sx, sy);
    if (this.mirror) this.mirror.update(sx, sy, this.cy, dt);
    for (const fd of this.fades || []) {                              // pieces that belong to one camera height
      const out = Math.max(fd.lo - this.cy, this.cy - fd.hi, 0), al = Math.max(0, 1 - out / 1.2);
      for (const o of fd.objs) o.setAlpha(al);
    }
    if (this.splashes) this.splashes.update(dt, this.cx, this.cy, VIEW_TW / 2, VIEW_TH / 2);
  }

  respawn() {
    this.hero.reset(); this.heroView.reset(); this.bolts.reset(); this.lookY = 0; this.acc = 0;
    const t = this.camTarget(); this.cx = t.x; this.cy = t.y;
    this.cameras.main.fadeIn(260, 2, 3, 5);
  }

  update(time, delta) {
    const dt = Math.min(delta, 100) / 1000, h = this.hero, inp = this.input2;
    if (inp.respawn) { inp.respawn = false; this.respawn(); }
    this.acc += dt;
    while (this.acc >= MOVE.DT) {
      this.acc -= MOVE.DT;
      if (this.hitstop > 0) { this.hitstop--; continue; }          // a landed hit holds everything still for a moment
      h.step(inp.sample());
      const box = h.hitbox();
      for (const d of this.dummies) {
        d.step();
        if (d.take(box)) {
          const m = box.m, ang = m.name === 'riser' ? -Math.PI / 2 + box.dir * 0.3 : m.name === 'dive' ? Math.PI / 2 - box.dir * 0.5 : box.dir > 0 ? -0.25 : Math.PI + 0.25;
          const hx = Phaser.Math.Clamp(h.x + box.dir * 0.6, d.x - d.hw, d.x + d.hw) * TILE, hy = (this.room.h - Phaser.Math.Clamp((box.y0 + box.y1) / 2, d.y + 0.3, d.y + d.h)) * TILE;
          this.heroView.fx.hit(hx, hy, ang, m.power); h.landedHit(m); this.hitstop = m.hitstop;
        }
      }
      // what she fired, and the bolts already in flight
      const v = this.heroView;
      for (const s of h.shots) this.bolts.spawn(s);
      h.shots.length = 0;
      this.bolts.step(this.room, this.dummies, {
        fly: b => v.boltFly(b), wall: b => v.boltEnd(b, 'wall'), fade: b => v.boltEnd(b, 'fade'),
        hit: (b) => { v.boltEnd(b, 'hit'); this.hitstop = Math.max(this.hitstop, b.g.hitstop); },
      });
      this.heroView.step();
      if (h.exit) { this.respawn(); break; }
    }
    const a = this.acc / MOVE.DT, x = h.px + (h.x - h.px) * a, y = h.py + (h.y - h.py) * a;

    // camera: ease toward the hero, a little ahead of where they face
    this.lookX += (h.facing * CAM.LOOK_X - this.lookX) * Math.min(1, dt * 2.2);
    // a long fall pulls the view down, so the ground shows before she meets it
    this.lookY = (this.lookY || 0) + ((!h.onGround && h.vy <= -MOVE.FALL * 0.9 ? CAM.FALL_LOOK : 0) - (this.lookY || 0)) * Math.min(1, dt * 3);
    const t = this.camTarget(), e = 1 - Math.exp(-dt / CAM.DAMP), cap = CAM.MAX * dt;
    this.cx += Phaser.Math.Clamp((t.x - this.cx) * e, -cap, cap);
    this.cy += Phaser.Math.Clamp((t.y - this.cy) * e, -cap, cap);
    this.applyCamera(dt);

    this.heroView.draw(x, y, a, time);
    for (const d of this.dummies) d.draw();
    this.anchorView.draw(time, h.aim, h.grap && h.grap.phase !== 'throw' ? h.grap.a : null);
  }

  // On-screen switches (also keys 1-8) so each part of the look can be judged on its own.
  buildChips() {
    // a scene picture covers the wet floor, the depth slices and the city, so their switches are left out
    const defs = [['rain', 'rain'], ['wet', 'wet floor'], ['glow', 'glow'], ['depth', 'depth'], ['front', 'foreground'], ['city', 'city'], ['grid', 'collision'], ['smooth', 'smooth']]
      .filter(([id]) => !SCENE || !['wet', 'depth', 'city'].includes(id));
    if (this.paint) defs.push(['paint', 'painted']);
    const host = document.getElementById('chips'); host.innerHTML = '';
    const state = this.switches = { rain: true, wet: true, glow: true, depth: true, front: true, city: true, grid: false, smooth: false, paint: this.usePaint };
    const apply = id => {
      const on = state[id];
      if (id === 'paint') { this.usePaint = on; for (const p of this.pairs) p.setVisible(p.vis); this.mirror?.setLip(on ? 0.4 : 0.95); return; }
      if (id === 'smooth') document.getElementById('game').classList.toggle('smooth', on);
      else for (const o of this.groups[id]) o.setVisible(on);
      if (id === 'glow' && this.bloom) this.bloom.active = on;
    };
    const chips = {};
    defs.forEach(([id, label], i) => {
      const b = chips[id] = document.createElement('button'); b.textContent = `${i + 1} ${label}`; b.className = state[id] ? 'on' : '';
      const flip = () => { state[id] = !state[id]; b.className = state[id] ? 'on' : ''; apply(id); };
      b.addEventListener('click', flip); host.appendChild(b);
      this.input.keyboard.on('keydown-' + ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'][i], flip);
    });
    if (roomIds.length > 1) {                                         // the next room that has a look file
      const nb = document.createElement('button'); nb.textContent = `N room: ${roomJson.id}`; nb.className = 'on';
      const go = () => reopen({ room: roomIds[(roomIds.indexOf(roomJson.id) + 1) % roomIds.length], biome: '' });
      nb.addEventListener('click', go); host.appendChild(nb);
      this.input.keyboard.on('keydown-N', go);
    }
    const b = document.createElement('button'); b.textContent = `B accent: ${PLACE}`; b.className = 'on';
    const next = () => { const id = biomeIds[(biomeIds.indexOf(PLACE) + 1) % biomeIds.length]; reopen({ biome: id === roomJson.zone ? '' : id }); };
    b.addEventListener('click', next); host.appendChild(b);
    this.input.keyboard.on('keydown-B', next);
    const look = document.createElement('button'); look.textContent = `P look: ${PIXEL ? 'pixel' : 'painted'}`; look.className = 'on';
    const swap = () => reopen({ pixel: !PIXEL });
    look.addEventListener('click', swap); host.appendChild(look);
    this.input.keyboard.on('keydown-P', swap);
    if (this.paint?.scene?.length) {                                  // the paintings whole, or cut into sliding layers
      const how = document.createElement('button'); how.textContent = `L scene: ${SCENE ? 'whole paintings' : 'layers'}`; how.className = 'on';
      const flip = () => reopen({ scene: !SCENE });
      how.addEventListener('click', flip); host.appendChild(how);
      this.input.keyboard.on('keydown-L', flip);
    }
    this.setSwitch = (id, v) => { if (state[id] !== v) { state[id] = v; if (chips[id]) chips[id].className = v ? 'on' : ''; apply(id); } };
  }
}

// The room's street: the ground height with the most floor, and where it runs.
function roomStreet(room) { return roadOf(room, surfaces(room)); }

export function heroTexture(scene, pal, key, pose) {
  const L = layer(key, [0, 0, 1.25, 2.0], TILE), g = L.g;
  const legs = { a: [[0.44, 0], [0.66, 0]], b: [[0.34, 0.05], [0.76, 0]], j: [[0.4, 0.2], [0.7, 0.1]] }[pose];
  for (const [lx, ly] of legs) box(g, lx, ly, 0.17, 0.48 - ly, pal.heroDark);
  poly(g, [[0.3, 0.38], [0.96, 0.38], [0.9, 1.32], [0.38, 1.32]], pal.hero);
  poly(g, [[0.3, 0.38], [0.5, 0.38], [0.52, 1.32], [0.38, 1.32]], pal.heroShade);
  disc(g, 0.66, 1.52, 0.3, pal.hero);
  poly(g, [[0.36, 1.3], [0.92, 1.3], [0.95, 1.55], [0.4, 1.55]], pal.hero);
  poly(g, [[0.74, 1.38], [0.95, 1.38], [0.95, 1.62], [0.78, 1.66]], pal.heroDark);
  box(g, 0.36, 1.22, 0.6, 0.13, pal.scarf);
  return addTexture(scene, L);
}

function hudTexture(scene, pal) {
  const u = TILE / 32, c = document.createElement('canvas'); c.width = 120 * u; c.height = 22 * u;
  const g = c.getContext('2d'); g.scale(u, u);
  g.fillStyle = pal.accent; g.beginPath(); g.moveTo(9, 2); g.lineTo(16, 10); g.lineTo(9, 18); g.lineTo(2, 10); g.closePath(); g.fill();
  g.fillStyle = '#0a0d13'; g.beginPath(); g.moveTo(9, 6); g.lineTo(12.5, 10); g.lineTo(9, 14); g.lineTo(5.5, 10); g.closePath(); g.fill();
  for (let i = 0; i < 3; i++) { g.fillStyle = pal.hero; g.fillRect(24 + i * 15, 6, 11, 8); }
  if (scene.textures.exists('hud')) scene.textures.remove('hud');
  scene.textures.addCanvas('hud', c);
}

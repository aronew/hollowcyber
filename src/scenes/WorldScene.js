// A run through a world, one room at a time. Every room is drawn from its tile grid in the simple style
// (src/world/paint.js) in the colours and furniture of its place (src/world/biomes.js). Walk out through a gate and
// the next room is built. The rules of a run are in src/game.js; this is the screen, the clock and the camera.
// The game ships several worlds (public/world/pack-<n>.json), and each run is played in one that is not the last.
import * as Phaser from 'phaser';
import { TILE, W, H, VIEW_TW, VIEW_TH, MOVE, CAM, QUERY } from '../config.js';
import { WorldRoom, arrive } from '../room.js';
import { Hero } from '../hero.js';
import { HeroView, preloadHero } from '../heroView.js';
import { Bolts } from '../gun.js';
import { AnchorView } from '../grapple.js';
import { makeInput } from '../input.js';
import { palette, num } from '../look/palette.js';
import { heroTexture } from './RoomScene.js';
import { styleOf, backLight, enclosed, wallPlates, MIST } from '../world/biomes.js';
import { paintRoom, paintBackdrop, tintBackdrop, paintWall } from '../world/paint.js';
import { text, textWidth } from '../world/font.js';
import { Enemies, preloadEnemies, INVULN } from '../enemies.js';
import { Game, CELL, CHARGE, GOLD } from '../game.js';
import { Loot } from '../loot.js';
import { GUN } from '../gun.js';

const ADD = Phaser.BlendModes.ADD, CHUNK = 1024;
const DRESS = ['common', 'intake', 'relay-town', 'trunkways', 'fiberwood', 'saltworks', 'driftyard', 'galleria', 'coldsink', 'chargeworks', 'blackout', 'furnace-rim', 'null-core', 'proving-stack'];
const FLAGS = new URLSearchParams(location.search);
const unpack = row => row.replace(/(\d+)(\D)/g, (m, n, c) => c.repeat(+n));

// What each place has to say for itself, the first time a run reaches it.
const LORE = {
  intake: 'THE CITY WAS POURED IN HERE. NOTHING CAME BACK OUT', trunkways: 'THE LINES STILL CARRY ITS ORDERS DOWN', fiberwood: 'IT GREW ITS OWN CABLE WHEN THE CREWS STOPPED COMING',
  saltworks: 'THEY BRINED THE DEAD RACKS TO KEEP THEM QUIET', driftyard: 'WHAT THE CORE THREW AWAY, IT STILL COUNTS', galleria: 'THE SHOPS OPEN EVERY MORNING FOR NO ONE',
  coldsink: 'ALL ITS HEAT ENDS HERE. SO DID THE ENGINEERS', chargeworks: 'IT PAID ITS CREWS IN CHARGE. IT PAYS YOU THE SAME', 'furnace-rim': 'IT BURNS THE RECORDS OF WHO BUILT IT',
  blackout: 'LIGHT WAS THE FIRST THING IT LEARNED TO DO WITHOUT', 'null-core': 'IT WAS TOLD TO KEEP THE CITY RUNNING. IT NEVER STOPPED', 'proving-stack': 'IT TESTS WHATEVER COMES DOWN. NOTHING HAS PASSED',
};

export class WorldScene extends Phaser.Scene {
  constructor() { super('world'); }

  preload() {
    preloadHero(this); preloadEnemies(this);
    this.load.json('worlds', 'world/index.json');
    this.load.once('filecomplete-json-worlds', (k, t, m) => { for (const n of m.worlds) this.load.json('pack_' + n, `world/pack-${n}.json`); });
    this.load.json('dress', 'dressing/manifest.json');
    this.load.json('terrain', 'terrain/manifest.json');
    this.load.json('walls', 'walls/manifest.json');
    this.load.once('filecomplete-json-walls', (k, t, m) => { for (const p in m.places) this.load.image(`wall_${p}`, `walls/${p}.png`); for (const p of m.surfaces || []) this.load.image(`wsurf_${p}`, `walls/${p}_surface.png`); });
    this.load.json('back', 'backdrop/manifest.json');
    this.load.once('filecomplete-json-back', (k, t, m) => { for (const p of m.places) for (const l of ['far', 'mid', 'near']) this.load.image(`back_${p}_${l}`, `backdrop/${p}_${l}.png`); });
    this.load.once('filecomplete-json-terrain', (k, t, m) => { for (const n of Object.values(m.places).flat()) this.load.image('terrain_' + n, `terrain/${n}.png`); });
    for (const id of DRESS) { this.load.image('dress_' + id, `dressing/${id}.png`); this.load.image('dress_' + id + '_l', `dressing/${id}_l.png`); } }

  create() {
    this.worlds = this.cache.json.get('worlds').worlds;
    this.built = []; this.keys = []; this.lights = []; this.seen = new Set();

    const glow = document.createElement('canvas'); glow.width = glow.height = 128;
    const gg = glow.getContext('2d'), gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.6)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128); this.textures.addCanvas('w_glow', glow);
    const dark = document.createElement('canvas'); dark.width = W * 2; dark.height = H * 2;
    const dg = dark.getContext('2d'), dr = dg.createRadialGradient(W, H, TILE * 1.5, W, H, TILE * 7.5);
    dr.addColorStop(0, 'rgba(0,0,0,0)'); dr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); dr.addColorStop(1, 'rgba(0,0,0,1)');
    dg.fillStyle = dr; dg.fillRect(0, 0, W * 2, H * 2); this.textures.addCanvas('w_dark', dark);
    this.dark = this.add.image(0, 0, 'w_dark').setScrollFactor(0).setDepth(150).setVisible(false);

    this.sky = this.add.image(0, 0, '__WHITE').setOrigin(0).setScrollFactor(0).setDepth(0);
    this.far = this.add.tileSprite(0, 0, W, H, '__WHITE').setOrigin(0).setScrollFactor(0).setDepth(1);
    this.mid = this.add.tileSprite(0, 0, W, H, '__WHITE').setOrigin(0).setScrollFactor(0).setDepth(1.5).setVisible(false);
    this.near = this.add.tileSprite(0, 0, W, H, '__WHITE').setOrigin(0).setScrollFactor(0).setDepth(2);
    this.wall = this.add.tileSprite(0, 0, W, H, '__WHITE').setOrigin(0).setScrollFactor(0).setDepth(3).setVisible(false);
    const mist = document.createElement('canvas'); mist.width = 256; mist.height = 64;
    const mg = mist.getContext('2d'), mr = mg.createRadialGradient(128, 32, 0, 128, 32, 128);
    mr.addColorStop(0, 'rgba(255,255,255,0.5)'); mr.addColorStop(0.5, 'rgba(255,255,255,0.18)'); mr.addColorStop(1, 'rgba(255,255,255,0)');
    mg.setTransform(1, 0, 0, 0.25, 0, 24); mg.fillStyle = mr; mg.fillRect(0, -96, 256, 256); this.textures.addCanvas('w_mist', mist);
    this.mists = Array.from({ length: 5 }, (_, i) => this.add.image(0, 0, 'w_mist').setScrollFactor(0).setDepth(6).setBlendMode(ADD).setVisible(false));
    // the lens: bloom from the bright pixels, then a vignette (`?nolens` turns it off)
    if (!FLAGS.has('nolens')) try {
      const cam = this.cameras.main, pf = cam.filters.internal.addParallelFilters();
      pf.top.addThreshold(0.5, 1); pf.top.addBlur(1, 2, 2, 1.3, 0xffffff, 4);
      pf.blend.blendMode = ADD; pf.blend.amount = 0.55;
      cam.filters.external.addVignette(0.5, 0.5, 0.88, 0.3);
    } catch (e) { console.warn('lens filters unavailable', e); }
    this.air = this.add.graphics().setScrollFactor(0).setDepth(5);            // behind the rock, so nothing drifts across solid ground
    this.card = this.add.image(W / 2, Math.round(H * 0.3), '__WHITE').setScrollFactor(0).setDepth(210).setVisible(false);
    this.label = this.add.image(6, H - 6, '__WHITE').setOrigin(0, 1).setScrollFactor(0).setDepth(205).setVisible(false);
    this.mapG = this.add.graphics().setScrollFactor(0).setDepth(300).setVisible(false);
    this.charts = {}; this.mapMode = 0; this.mapT = this.textures.createCanvas('w_map', W, H); this.mapI = this.add.image(0, 0, 'w_map').setOrigin(0).setScrollFactor(0).setDepth(300).setVisible(false);

    const free = this.free = FLAGS.has('free') || /R\d+/.test(location.hash) || FLAGS.has('at');
    this.note = this.add.image(W / 2, Math.round(H * 0.7), '__WHITE').setScrollFactor(0).setDepth(211).setVisible(false);
    this.tip = this.add.image(W / 2, Math.round(H * 0.84), '__WHITE').setScrollFactor(0).setDepth(206).setVisible(false); this.tipText = null;
    this.play = new Game(this, free);
    this.usePack(this.play.start(this.worlds, +QUERY.get('w') || 0));
    this.room = this.roomOf(this.pack.start);
    const pal = palette('trunkways');
    this.hero = new Hero(this.room, 2, 2);
    for (const pose of ['a', 'b', 'j']) heroTexture(this, pal, 'hero_' + pose, pose);
    this.heroView = new HeroView(this, this.hero, { a: 'hero_a', b: 'hero_b', j: 'hero_j' });
    this.foes = new Enemies(this); this.loot = new Loot(this); this.purse = this.add.image(0, 0, '__WHITE').setOrigin(0, 0).setScrollFactor(0).setDepth(201).setVisible(false); this.shown = '';
    this.hud = this.add.graphics().setScrollFactor(0).setDepth(201);
    this.bolts = new Bolts(); this.hitstop = 0; this.acc = 0; this.lookX = 0; this.lookY = 0; this.ending = 0; this.fallen = false;
    this.input2 = makeInput(this);
    if (free) { this.input.keyboard.on('keydown-N', () => this.step(1)); this.input.keyboard.on('keydown-B', () => this.nextPlace(1)); }
    this.input.keyboard.on('keydown-M', () => this.toggleMap());
    this.chips(); this.fresh(); this.arriveRun();
  }

  // ---- a run begins, and ends ------------------------------------------------------------------------------------
  usePack(n) {
    const pack = this.pack = this.cache.json.get('pack_' + n);
    this.places = Object.fromEntries(pack.biomes.map(b => [b.id, b]));
    this.ids = Object.keys(pack.rooms).sort((a, b) => a.slice(1) - b.slice(1));
    this.cache2 = {}; this.charts = {}; this.zone = undefined; this.mapAt = null; this.play.attach(pack);
  }
  // What the run holds, as the screen keeps it.
  fresh() {
    const play = this.play, r = play.run;
    this.loot.taken = new Set(r.taken); this.loot.money = r.credits; this.seen = new Set(r.seen); this.hp = Math.min(r.hp, play.hpMax);
    this.foes.edge = play.edge; this.foes.over = play.overclock; this.hero.has = play.heroHas(); this.inv = 0; this.grace = 0;     // her health, ticks she cannot be hurt, ticks after a bounce that touching is forgiven
  }
  // She drops into the first relay (or, in a run picked up again, stands at the dock she last rested at).
  arriveRun() {
    const play = this.play, pack = this.pack, free = this.free, want = free ? (location.hash.match(/R\d+/) || [QUERY.get('at') || pack.start])[0] : play.run.at || pack.start;
    this.enter(pack.rooms[want] ? want : pack.start, null);
    const dock = !free && play.resumed && this.room.objects.find(o => o[0] === 'bench'); if (dock) this.putAt(dock[1], dock[2]);
    if (free || play.resumed) return;
    const m = play.meta, tools = Object.keys(m.tools).length;
    if (m.runs <= 1) this.say([['HOLLOWCYBER', 6, '#5fd0ff'], ['THE CORE BELOW IS STILL RUNNING'], ['GO DOWN. STAY ALIVE. BREAK IT'], ], 5200);
    else this.say([['RUN ' + m.runs, 5, '#5fd0ff'], [`DEEPEST ${m.best}   TOOLS ${tools}   BANK ${m.bank}` + (play.run.over ? `   OVERCLOCK ${play.run.over}` : ''), 2, '#d8dee8'], [m.bank ? 'THE UPLINKS HERE TAKE BANKED CHARGE' : 'A DIFFERENT WAY DOWN THIS TIME']], 3600);
  }
  // The run is over (she fell, or the core is dark): say what it came to, then start the next one at the top.
  endRun(lines, ms) { this.ending = ms; this.say(lines, ms - 900); this.tip.setVisible(false); this.tipText = null; this.play.hint = null; }
  newRun() { this.fallen = false; this.fading = false; this.usePack(this.play.start(this.worlds)); this.fresh(); this.heroView.sprite.setAlpha(1); this.arriveRun(); }

  // A few lines in the middle of the screen for a while (an ability, a rest, the end).
  say(lines, ms) {
    const k = Math.max(1, Math.round(TILE / 22));
    this.note.setTexture(this.plate('w_note', lines.map(([t, sz = 2, col = '#aab4c4']) => [t, sz * k, col, true]))).setVisible(true).setAlpha(0);
    this.tweens.killTweensOf(this.note); this.tweens.add({ targets: this.note, alpha: 1, duration: 250, hold: ms, yoyo: true, onComplete: () => this.note.setVisible(false) });
  }
  putAt(x, y) { const h = this.hero; h.spawn = [x, y]; this.safe = [x, y]; h.reset(); this.heroView.reset(); const t = this.camTarget(); this.cx = t.x; this.cy = t.y; }

  roomOf(id) {
    if (this.cache2[id]) return this.cache2[id];
    const p = this.pack.rooms[id];
    return this.cache2[id] = new WorldRoom({ ...p, id, grid: p.grid.map(unpack), objects: p.objects });
  }

  // ---- building a room ---------------------------------------------------------------------------------------
  enter(id, gateId) {
    const room = this.room = this.roomOf(id), S = this.style = styleOf(room.zone), place = this.places[room.zone], T = TILE;
    for (const o of this.built) o.destroy();
    for (const k of this.keys) if (this.textures.exists(k)) this.textures.remove(k);
    this.built = []; this.keys = []; this.lights = [];
    const tex = (key, canvas) => { if (this.textures.exists(key)) this.textures.remove(key); this.textures.addCanvas(key, canvas); return key; };

    // the air: a still gradient, and two strips of silhouettes that slide a little as she moves
    if (this.zone !== room.zone) {
      const sky = document.createElement('canvas'); sky.width = 4; sky.height = H;
      const sg = sky.getContext('2d'), grad = sg.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, S.haze[0]); grad.addColorStop(1, S.haze[1]); sg.fillStyle = grad; sg.fillRect(0, 0, 4, H);
      this.sky.setTexture(tex('w_sky', sky)).setDisplaySize(W, H);
      // three painted layers, tinted for the place (`?plain` or a place with none: two strips drawn by code)
      const B = this.cache.json.get('back'), painted = this.painted = !!B && !FLAGS.has('plain') && !FLAGS.has('flat') && B.places.includes(room.zone);
      if (painted) for (const l of ['far', 'mid', 'near']) this[l].setTexture(tex('w_' + l, tintBackdrop(this.textures.get(`back_${room.zone}_${l}`).getSourceImage(), S, l, B.body[l], backLight(room.zone))));
      else { this.far.setTexture(tex('w_far', paintBackdrop(S, 0, 3))); this.near.setTexture(tex('w_near', paintBackdrop(S, 1, 5))); }
      this.mid.setVisible(painted); this.backSlack = painted ? B.h - H : 0;
      this.motes = null;
      const WF = this.cache.json.get('walls'), wf = WF && !FLAGS.has('bare') && WF.places[room.zone] && this.textures.exists('wall_' + room.zone);
      this.wall.setTexture(tex('w_wall', paintWall(S, wallPlates(room.zone), 7, wf ? { img: this.textures.get('wall_' + room.zone).getSourceImage(), boxes: WF.places[room.zone], cw: WF.cw, ch: WF.ch, light: backLight(room.zone), surface: this.textures.exists('wsurf_' + room.zone) && !FLAGS.has('blocks') ? this.textures.get('wsurf_' + room.zone).getSourceImage() : null } : null)));
      const amt = MIST[room.zone] || 0;
      this.mists.forEach((m, i) => m.setVisible(amt > 0 && !FLAGS.has('nomist')).setTint(num(S.haze[0])).setAlpha(amt * (0.5 + 0.12 * i)).setDisplaySize(W * (0.9 + 0.25 * i), 60 + 26 * i));
    }
    this.wall.setVisible(!FLAGS.has('open') && !FLAGS.has('flat') && (FLAGS.has('walled') || enclosed(room.zone, room, id)));
    this.cameras.main.setBackgroundColor(S.rock);

    // the room itself, cut into pieces a graphics card will take; plain rock is one flat rectangle
    const { canvas, lights, deep } = paintRoom(room, S, T, this.places, rid => { const r = this.pack.rooms[rid]; return r && (r.relay ? r.place : r.zone); }, this.dressing(), this.terrain());      // a lift is named for the place it goes down to
    const per = CHUNK - CHUNK % T;                                    // whole tiles to a piece
    for (let y = 0, j = 0; y < canvas.height; y += per, j++) for (let x = 0, i = 0; x < canvas.width; x += per, i++) {
      const cw = Math.min(per, canvas.width - x), ch = Math.min(per, canvas.height - y);
      if (deep(x / T, y / T, (x + cw) / T, (y + ch) / T)) { this.built.push(this.add.rectangle(x, y, cw, ch, num(S.rock)).setOrigin(0).setDepth(10)); continue; }
      const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(canvas, -x, -y);
      const key = `w_room_${i}_${j}`; this.textures.addCanvas(key, c); this.keys.push(key);
      this.built.push(this.add.image(x, y, key).setOrigin(0).setDepth(10));
    }
    const unlit = room.dark, gloom = unlit ? 0.93 : S.gloom || 0;
    for (const l of lights) {
      const im = this.add.image(l.x, l.y, 'w_glow').setBlendMode(ADD).setTint(num(l.col)).setAlpha(l.a).setDisplaySize(l.r * 2, l.r * 2).setDepth(gloom ? 151 : 20);
      im.base = l.a; im.ph = (l.x * 0.37 + l.y * 0.11) % 6.28; this.built.push(im); this.lights.push(im);
    }
    this.dark.setVisible(gloom > 0).setAlpha(gloom).setScale(unlit && !this.free && this.play.has('light') ? 1.8 : 1);

    // her, where she came in
    room.seal([]); room.coat = this.play.has('swim'); const h = this.hero, at = this.arrive(room, gateId);
    h.room = room; h.spawn = [at.x, at.y]; h.anchors = room.objects.filter(o => o[0] === 'anchor').map(o => ({ x: o[1], y: o[2] }));
    h.reset(); h.facing = at.facing || 1; if (at.vy) h.vy = at.vy;
    this.safe = [at.x, at.y]; this.cameFrom = gateId; this.inv = 0; this.grace = 50;       // a second's peace as she comes in
    this.play.claim(room); this.foes.enter(room, [at.x, at.y], gloom > 0, QUERY.get('foe'), this.play.dead(room)); this.loot.enter(room, S.glow, gloom > 0); this.seen.add(room.id); this.play.enter(room, gateId);
    this.heroView.reset(); this.bolts.reset(); this.acc = 0; this.hitstop = 0; this.lookY = 0;
    if (this.anchorView) for (const o of this.anchorView.objects) o.destroy();
    this.anchorView = new AnchorView(this, h.anchors);
    const t = this.camTarget(); this.cx = t.x; this.cy = t.y;
    this.cameras.main.fadeIn(220, 0, 0, 0);

    // where she is: a card when the place changes, a label in the corner always
    const fresh = this.zone !== room.zone; this.zone = room.zone;
    this.setLabel(this.places[room.place] || place, room);
    if (fresh) this.showCard(this.places[room.place] || place, room);
    if (this.free) try { history.replaceState(null, '', '#' + id); } catch (e) { /* a hosted frame may not allow it */ }
    for (const b of document.querySelectorAll('#chips button[data-zone]')) b.classList.toggle('on', b.dataset.zone === room.zone);
    if (this.mapMode) this.drawMap();
    window.__hc = { scene: this, hero: h, room, roomId: id, style: S, foes: this.foes };
  }

  // Where she stands when she comes in through a gate (or starts in a room with no gate named).
  arrive(room, gateId) { return arrive(room, gateId); }

  // ---- the corner label, the place card, the map and the chips ---------------------------------------------------
  plate(key, lines) {                                                // lines: [text, scale, colour]
    const pad = 4, w = Math.max(...lines.map(([s, k]) => textWidth(s, k))) + pad * 2, hgt = lines.reduce((a, [, k]) => a + 5 * k + 3, 0) + pad * 2 - 3;
    const c = document.createElement('canvas'); c.width = w; c.height = hgt; const g = c.getContext('2d');
    let y = pad;
    for (const [s, k, col, centre] of lines) { text(g, s, centre ? Math.round((w - textWidth(s, k)) / 2) + 1 : pad + 1, y + 1, k, 'rgba(0,0,0,0.7)'); text(g, s, centre ? Math.round((w - textWidth(s, k)) / 2) : pad, y, k, col); y += 5 * k + 3; }
    if (this.textures.exists(key)) this.textures.remove(key);
    this.textures.addCanvas(key, c); return key;
  }

  setLabel(place, room) {
    const k = Math.max(1, Math.round(TILE / 22)) * 2, what = room.interior ? ' SIDE ROOM' : room.relay ? ' RELAY' : room.gatehouse ? ' GATEHOUSE' : room.vault ? ' VAULT' : '';
    this.label.setTexture(this.plate('w_label', [[place.name, k, place.color], [room.id + what + '  DEPTH ' + room.depth + (room.dark ? '  UNLIT' : ''), k / 2, '#aab4c4']])).setVisible(true);
  }

  showCard(place, room) {
    const k = Math.max(1, Math.round(TILE / 22)), deepest = Math.max(...this.pack.biomes.map(b => b.depth || 0));
    const lines = room.relay ? [[place.name + ' RELAY', 4 * k, place.color, true], [`DEPTH ${room.depth} OF ${deepest}  -  ${room.home ? 'EVERY RUN STARTS HERE' : 'THE DOCK BANKS WHAT SHE CARRIES'}`, 2 * k, '#d8dee8', true]]
      : [[place.name, 6 * k, place.color, true], [`DEPTH ${room.depth} OF ${deepest}`, 2 * k, '#d8dee8', true], ...(LORE[place.id] ? [[LORE[place.id], 2 * k, '#8f9bae', true]] : [])];
    this.card.setTexture(this.plate('w_card', lines)).setVisible(true).setAlpha(0);
    this.tweens.killTweensOf(this.card);
    this.tweens.add({ targets: this.card, alpha: 1, duration: 300, hold: room.relay ? 1500 : 2400, yoyo: true, onComplete: () => this.card.setVisible(false) });
  }

  step(n) { const i = this.ids.indexOf(this.room.id); this.enter(this.ids[(i + n + this.ids.length) % this.ids.length], null); }
  firstRoom(zone) { return this.ids.find(id => this.pack.rooms[id].zone === zone && !this.pack.rooms[id].interior) || this.ids.find(id => this.pack.rooms[id].zone === zone); }
  nextPlace(n) { const b = this.pack.biomes, i = b.findIndex(x => x.id === this.room.zone); this.enter(this.firstRoom(b[(i + n + b.length) % b.length].id), null); }

  chips() {
    const el = document.getElementById('chips'); if (!el) return; el.innerHTML = '';
    for (const b of this.free ? this.pack.biomes : []) {
      const bt = document.createElement('button'); bt.textContent = b.name; bt.dataset.zone = b.id; bt.style.setProperty('--c', b.color);
      bt.onclick = () => { this.enter(this.firstRoom(b.id), null); bt.blur(); }; el.appendChild(bt);
    }
    let sure = 0; const erase = e => { if (!sure++) { e.target.textContent = 'erase tools, bank and run?'; return; } this.play.wipe(); this.play.saveRun = this.play.saveMeta = () => {}; location.hash = ''; location.reload(); }, walk = () => { location.href = location.pathname + '?free'; };
    for (const [name, fn] of this.free ? [['next room', () => this.step(1)], ['map', () => this.toggleMap()], ['play', () => { location.href = location.pathname; }]] : [['map', () => this.toggleMap()], ['walk freely', walk], ['erase everything', erase]]) { const bt = document.createElement('button'); bt.textContent = name; bt.onclick = e => { fn(e); bt.blur(); }; el.appendChild(bt); }
    const help = document.getElementById('help');
    if (help) help.innerHTML = 'move ← → / A D · jump Z / Space · dash X / Shift · attack C / J · sword E / I · grapple Q / U · shoot V / F · down S / ↓<br>walk out through a gate to change room · ↓ at a door to go in · N next room · B next place · M map (caves, then the whole world) · R back to the last safe spot<br>walk-anywhere mode: every tool held, nothing sealed, nothing kept';
    if (help && !this.free) help.innerHTML = 'move ← → / A D · jump Z / Space · attack C / J · sword E / I · shoot V / F · patch H / G · down S / ↓ · map M<br>get down and break the core · each level ends at a gatehouse: put its warden down and take a lift (↓) · kills drop charge: a relay dock banks it, the first relay spends it<br>when her health is gone the run is over and starts again from the top · tools, the bank and what it bought stay · stuck? R goes back to the last safe ground';
  }

  // M turns the map over: the caves around her, then the whole world as boxes, then away.
  // The painted dressing, if it loaded: the pieces and the two pictures of each place (`?bare` leaves it off).
  dressing() {
    const m = this.cache.json.get('dress'); if (!m || new URLSearchParams(location.search).has('bare')) return null;
    return { ...m, image: key => (this.textures.exists('dress_' + key) ? this.textures.get('dress_' + key).getSourceImage() : null) };
  }

  // The painted ground tiles, if they loaded (`?blocks` draws the edge by code instead).
  terrain() {
    const m = this.cache.json.get('terrain'); if (!m || new URLSearchParams(location.search).has('blocks')) return null;
    return { ...m, image: key => (this.textures.exists('terrain_' + key) ? this.textures.get('terrain_' + key).getSourceImage() : null) };
  }

  toggleMap() { this.mapMode = ((this.mapMode || 0) + 1) % 3; this.mapG.setVisible(this.mapMode === 2); this.mapI.setVisible(this.mapMode === 1); this.drawMap(); }
  // One room as the map shows it: half a pixel a tile, its air in the place's colour, and a mark for each thing
  // worth the walk (white a bench, blue someone to talk to or buy from, gold a cache or chest, pink a find).
  roomChart(id) {
    if (this.charts[id]) return this.charts[id];
    const r = this.pack.rooms[id], R = this.pack.rooms, rows = r.grid.map(unpack), w = Math.ceil(r.w / 2), h = Math.ceil(r.h / 2);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), col = this.places[r.zone].color;
    c.fillStyle = col; c.globalAlpha = 0.16; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    const air = (x, y) => { const row = rows[y]; return row && x < r.w && !'#pNC'.includes(row[x]); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (air(2 * x, 2 * y) || air(2 * x + 1, 2 * y) || air(2 * x, 2 * y + 1) || air(2 * x + 1, 2 * y + 1)) c.fillRect(x, y, 1, 1);
    const MARK = { bench: '#ffffff', shop: '#5fd0ff', 'map-seller': '#5fd0ff', npc: '#5fd0ff', stash: '#5fd0ff', rescue: '#5fd0ff', chest: '#ffc93c', 'currency-rock': '#ffc93c', ability: '#ff5fd0', charm: '#ff5fd0', 'health-shard': '#ff5fd0', 'energy-shard': '#ff5fd0' };
    const dot = (kind, x, y) => { if (!MARK[kind]) return; const n = kind === 'currency-rock' ? 2 : 3, px = Math.round(x / 2 - n / 2), py = Math.round((r.h - y) / 2 - n); c.fillStyle = '#04060a'; c.fillRect(px - 1, py - 1, n + 2, n + 2); c.fillStyle = MARK[kind]; c.fillRect(px, py, n, n); };
    for (const o of r.objects) dot(o[0], o[1], o[2]);
    for (const g of r.gates) if (g.side === 'D' && R[g.to]) { const o = R[g.to].objects.find(q => MARK[q[0]]); if (o) dot(o[0], (g.box[0] + g.box[2]) / 2, g.box[1] + 1); }   // what waits behind a door
    return (this.charts[id] = cv);
  }
  drawMap() {
    const R = this.pack.rooms, all = this.ids.filter(id => !R[id].interior && (this.free || this.seen.has(id) || id === this.room.id));      // a run's map is what the run has seen
    if (this.mapMode === 1) {
      const c = this.mapT.context, here = this.room.interior ? null : this.room, h = this.hero;
      if (here) this.mapAt = [here.map[0] + h.x, here.map[1] + h.y];
      const [mx, my] = this.mapAt || [R[all[0]].map[0], R[all[0]].map[1]];
      c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(4,6,10,0.93)'; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = false;
      for (const id of all) {
        const r = R[id], x = Math.round(W / 2 + (r.map[0] - mx) / 2), y = Math.round(H / 2 - (r.map[1] + r.h - my) / 2), w = Math.ceil(r.w / 2), hh = Math.ceil(r.h / 2);
        if (x > W || y > H || x + w < 0 || y + hh < 0) continue;
        c.globalAlpha = id === this.room.id ? 1 : this.seen.has(id) ? 0.8 : 0.4; c.drawImage(this.roomChart(id), x, y);
        if (id === this.room.id) { c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.strokeRect(x - 1.5, y - 1.5, w + 3, hh + 3); }
      }
      if (here) { c.globalAlpha = 1; c.fillStyle = '#04060a'; c.fillRect(W / 2 - 2, H / 2 - 4, 5, 5); c.fillStyle = '#ff3b6b'; c.fillRect(W / 2 - 1, H / 2 - 3, 3, 3); }
      this.mapT.refresh(); return;
    }
    if (this.mapMode !== 2) return;
    const g = this.mapG;
    const x0 = Math.min(...all.map(i => R[i].map[0])), x1 = Math.max(...all.map(i => R[i].map[0] + R[i].w)), y0 = Math.min(...all.map(i => R[i].map[1])), y1 = Math.max(...all.map(i => R[i].map[1] + R[i].h));
    const s = Math.min((W - 24) / (x1 - x0), (H - 24) / (y1 - y0)), ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
    g.clear(); g.fillStyle(0x04060a, 0.9); g.fillRect(0, 0, W, H);
    for (const id of all) {
      const r = R[id], c = num(this.places[r.zone].color), x = ox + (r.map[0] - x0) * s, y = oy + (y1 - r.map[1] - r.h) * s, here = id === this.room.id;
      g.fillStyle(c, here ? 1 : this.seen.has(id) ? 0.6 : 0.3); g.fillRect(x, y, Math.max(1, r.w * s - 1), Math.max(1, r.h * s - 1));
      if (here) { g.lineStyle(1, 0xffffff, 1); g.strokeRect(x - 1.5, y - 1.5, r.w * s + 2, r.h * s + 2); }
    }
  }

  // ---- every frame ---------------------------------------------------------------------------------------------
  camTarget() {
    const h = this.hero, r = this.room, hx = VIEW_TW / 2, hy = VIEW_TH / 2;
    return { x: Phaser.Math.Clamp(h.x + this.lookX, hx, r.w - hx), y: Phaser.Math.Clamp(h.y + CAM.LIFT - this.lookY, hy, r.h - hy) };
  }

  // Something hurt her: one health, a shove away from it, and a moment in which nothing else can.
  hurt(dir) {
    const h = this.hero;
    this.hp--; this.inv = INVULN; this.hitstop = 6; this.cameras.main.flash(110, 255, 70, 70); this.heroView.fx.shake(0.5, dir > 0 ? 0 : Math.PI);
    h.atk = null; h.dashing = 0; h.grap = null; h.charge = 0; h.vy = Math.max(h.vy, 9); h.recoilT = 7; h.recoilDir = dir;
  }
  // Out of health: the run is over. (Walking freely, she is put back where she came into the room.)
  die() {
    const h = this.hero; this.cameras.main.flash(260, 255, 40, 60);
    if (this.free) { this.hp = this.play.hpMax; return this.enter(this.room.id, this.cameFrom); }
    this.fallen = true; this.hp = 0; this.foes.burst(h.x, h.y + 0.8, '#ff5fa8', 40); this.foes.burst(h.x, h.y + 0.8, '#ffffff', 16); this.heroView.fx.shake(1);
    this.endRun(this.play.fell(), 4200);
  }

  respawn() {
    const h = this.hero; h.spawn = this.safe.slice(); h.reset(); this.heroView.reset(); this.bolts.reset(); this.lookY = 0; this.acc = 0;
    const t = this.camTarget(); this.cx = t.x; this.cy = t.y; this.cameras.main.fadeIn(200, 0, 0, 0);
  }

  update(time, delta) {
    const dt = Math.min(delta, 100) / 1000, h = this.hero, inp = this.input2, room = this.room;
    if (this.mapMode === 1 && (this.mapTick = (this.mapTick || 0) + 1) % 12 === 0) this.drawMap();
    if (inp.respawn) { inp.respawn = false; if (!this.fallen) this.respawn(); }
    if (this.ending) {
      this.ending -= delta; if (!this.fallen) this.inv = 50;
      if (this.ending < 520 && !this.fading) { this.fading = true; this.cameras.main.fadeOut(480, 0, 0, 0); }
      if (this.ending <= 0) { this.ending = 0; this.newRun(); return; }
    }
    this.acc += dt;
    while (this.acc >= MOVE.DT) {
      this.acc -= MOVE.DT;
      if (this.hitstop > 0) { this.hitstop--; continue; }
      const s = inp.sample(), wasDown = this.wasDown; this.wasDown = s.down;
      if (this.fallen) { this.foes.step(h); continue; }               // she is down: the room goes on without her until the run restarts
      if (s.healPressed) this.play.patch();
      h.step(s);
      const v = this.heroView;
      for (const b of h.shots) this.bolts.spawn(b);
      h.shots.length = 0;
      // a lunge stops at a body instead of carrying her into it
      if (h.atk && h.onGround && h.atk.m.lunge) for (const e of this.foes.list) {
        const eb = e.box(), edge = h.facing > 0 ? eb.x0 - 0.3 : eb.x1 + 0.3;
        if (e.dead || e.hidden || e.st === 'hide' || h.y + h.ht < eb.y0 || h.y > eb.y1) continue;
        if ((h.px - edge) * h.facing <= 0.05 && (h.x - edge) * h.facing > 0) h.x = edge;
      }
      // her blows and her bolts meet the enemies
      const box = h.hitbox();
      if (box) for (const e of this.foes.list) {
        const got = e.take(box); if (!got) continue;
        const m = box.m, eb = e.box(), ang = m.name === 'riser' ? -Math.PI / 2 + box.dir * 0.3 : m.name === 'dive' ? Math.PI / 2 - box.dir * 0.5 : box.dir > 0 ? -0.25 : Math.PI + 0.25;
        v.fx.hit(Phaser.Math.Clamp(h.x + box.dir * 0.6, eb.x0, eb.x1) * TILE, (room.h - Phaser.Math.Clamp((box.y0 + box.y1) / 2, eb.y0, eb.y1)) * TILE, ang, got === 'block' ? 0 : m.power);
        h.landedHit(m); this.hitstop = Math.max(this.hitstop, got === 'block' ? 2 : m.hitstop);
        if (m.name === 'dive') { this.grace = 14; if (e.brain === 'bounce') h.vy = 18; }
        if (got === 'block') { h.recoilT = 5; h.recoilDir = -box.dir; }
      }
      if (box) for (const o of this.loot.targets()) if (o.take(box)) { h.landedHit(box.m); this.hitstop = Math.max(this.hitstop, 2); }
      this.bolts.step(room, this.foes.list.concat(this.loot.targets()), { fly: b => v.boltFly(b), wall: b => v.boltEnd(b, 'wall'), fade: b => v.boltEnd(b, 'fade'), hit: b => { v.boltEnd(b, 'hit'); this.hitstop = Math.max(this.hitstop, b.g.hitstop); } });
      v.step();
      // and they meet her
      const hit = this.foes.step(h);
      if (this.foes.bounty) { if (!this.free) this.play.run.charge += this.foes.bounty; this.foes.bounty = 0; }      // what a kill spills is charge
      if (this.foes.fell.length) { for (const e of this.foes.fell) this.play.kill(room, e); this.foes.fell.length = 0; }
      if (this.foes.killed) { this.foes.killed = 0; this.hitstop = Math.max(this.hitstop, 5); this.heroView.fx.shake(0.3); }      // a kill lands: a held frame and a shake
      for (const kind of this.loot.step(h)) { if (kind === 'health-shard') { this.hp = this.play.hpMax; this.cameras.main.flash(160, 255, 120, 150); } else if (kind === 'energy-shard') h.cell = GUN.cell; else if (kind === 'charm' && !this.free) { this.play.run.charge += CELL; this.say([[`A CELL: ${CELL} CHARGE`, 3, CHARGE], ['BANK IT AT A DOCK']], 1600); } }
      if (this.inv > 0) this.inv--;
      if (this.grace > 0) this.grace--;
      if (hit && !this.inv && !this.grace && !(h.atk && h.atk.m.name === 'dashSlash')) { this.hurt(hit.dir); if (this.hp <= 0) { this.die(); break; } }
      this.play.step(h, s.down && !wasDown && h.onGround);
      if (h.exit) { if (h.exit.to) this.enter(h.exit.to, h.exit.entry); else this.respawn(); break; }
      // a hazard sends her back to the last safe ground
      let hurt = false;
      for (let y = Math.floor(h.y + 0.15); y <= Math.floor(h.y + h.ht - 0.1) && !hurt; y++) for (let x = Math.floor(h.x - MOVE.HW); x <= Math.floor(h.x + MOVE.HW); x++) if (room.hazard(x, y)) { hurt = true; break; }
      if (hurt) { this.cameras.main.flash(120, 255, 80, 80); if (--this.hp <= 0) this.die(); else { this.respawn(); this.inv = INVULN; } break; }
      if (h.onGround && !h.dashing && !room.hazard(Math.floor(h.x), Math.floor(h.y)) && !room.hazard(Math.floor(h.x) - 2, Math.floor(h.y) - 1) && !room.hazard(Math.floor(h.x) + 2, Math.floor(h.y) - 1)) this.safe = [h.x, h.y];
      // a door to a side room: stand at it and press down
      if (s.down && !wasDown && h.onGround) {
        const dgate = room.gates.find(g => g.side === 'D' && h.x >= g.box[0] - 0.3 && h.x <= g.box[2] + 0.3 && Math.abs(h.y - g.box[1]) < 0.6);
        const why = dgate && this.play.door(dgate);
        if (why) this.say([[why[0], 2, why[1]]], 1400); else if (dgate) { this.enter(dgate.to, dgate.entry); break; }
      }
    }
    this.seen.add(room.id);
    const a = this.acc / MOVE.DT, x = h.px + (h.x - h.px) * a, y = h.py + (h.y - h.py) * a;
    this.lookX += (h.facing * CAM.LOOK_X - this.lookX) * Math.min(1, dt * 2.2);
    this.lookY += ((!h.onGround && h.vy <= -MOVE.FALL * 0.9 ? CAM.FALL_LOOK : 0) - this.lookY) * Math.min(1, dt * 3);
    const t = this.camTarget(), e = 1 - Math.exp(-dt / CAM.DAMP), cap = CAM.MAX * dt;
    this.cx += Phaser.Math.Clamp((t.x - this.cx) * e, -cap, cap);
    this.cy += Phaser.Math.Clamp((t.y - this.cy) * e, -cap, cap);
    const cam = this.cameras.main, sx = Math.round(this.cx * TILE - W / 2), sy = Math.round((room.h - this.cy) * TILE - H / 2), k = this.heroView.fx.shakeOffset();
    const dsx = sx - (this.psx ?? sx), dsy = sy - (this.psy ?? sy); this.psx = sx; this.psy = sy;
    cam.setScroll(sx + k.x, sy + k.y);
    if (this.wall.visible) this.wall.setTilePosition(Math.round(sx * 0.94), Math.round(sy * 0.94));
    this.mists.forEach((m, i) => { if (!m.visible) return; const span = W * 2.4, x = (((time / 1000 * (5 + 3 * i) * (i % 2 ? -1 : 1) - sx * (0.5 + 0.1 * i) + i * 331) % span) + span) % span - W * 0.7; m.setPosition(Math.round(x), Math.round(H * (0.52 + 0.11 * i) + Math.sin(time / 2600 + i * 2) * 6)); });
    if (this.painted) {           // each layer slides sideways at its own speed; up and down they share the little the painting has to spare
      const fy = Phaser.Math.Clamp(sy / Math.max(1, room.h * TILE - H), 0, 1) * this.backSlack;
      this.far.setTilePosition(Math.round(sx * 0.1), Math.round(fy * 0.55 + this.backSlack * 0.45));
      this.mid.setTilePosition(Math.round(sx * 0.24) + 213, Math.round(fy * 0.8 + this.backSlack * 0.2));
      this.near.setTilePosition(Math.round(sx * 0.42) + 427, Math.round(fy));
    } else {
      this.far.setTilePosition(Math.round(sx * 0.18), Math.round(sy * 0.18));
      this.near.setTilePosition(Math.round(sx * 0.4) + 137, Math.round(sy * 0.4) + 61);
    }
    for (const l of this.lights) l.setAlpha(l.base * (0.9 + 0.1 * Math.sin(time / 420 + l.ph)));
    if (this.dark.visible) this.dark.setPosition(x * TILE - sx, (room.h - y - 0.8) * TILE - sy);
    this.weather(dt, Math.abs(dsx) > W ? 0 : dsx, Math.abs(dsy) > H ? 0 : dsy, time);

    this.heroView.draw(x, y, a, time);
    this.heroView.sprite.setAlpha(this.fallen ? 0 : this.inv > 0 && !this.ending && Math.floor(this.inv / 3) % 2 ? 0.3 : 1);
    this.foes.draw(a, time); this.loot.draw(time); this.play.draw(time);
    const tipNow = this.play.hint ? this.play.hint.join('|') : null;
    if (tipNow !== this.tipText) { this.tipText = tipNow; if (tipNow) this.tip.setTexture(this.plate('w_tip', [[this.play.hint[0], 2 * Math.max(1, Math.round(TILE / 22)), this.play.hint[1], true]])); this.tip.setVisible(!!tipNow); }
    // her health: a row of pips under the gun's, then her patches; under them, the credits and the charge she carries
    const g = this.hud, p = Math.max(2, Math.round(TILE / 22 * 2)), run = this.play.run, bank = this.play.meta.bank, key = [this.loot.money, run.charge, bank, this.free].join(); g.clear();
    if (this.shown !== key) { this.shown = key; this.purse.setTexture(this.plate('w_purse', this.free ? [[String(this.loot.money), p, GOLD]] : [[String(this.loot.money), p, GOLD], [String(run.charge) + (bank ? '   BANK ' + bank : ''), p, CHARGE]])).setPosition(p * 8, p * 14 - 4).setVisible(true); }
    g.fillStyle(0xe9c46a, 1); g.fillTriangle(p * 4, p * 18, p * 7, p * 18, p * 5.5, p * 14.5);
    if (!this.free) { g.fillStyle(0x7ae8ff, 1); g.fillRect(p * 4.25, p * 21.5, p * 2.5, p * 2.5); g.fillStyle(0xffffff, 1); g.fillRect(p * 5, p * 22.25, p, p); }
    for (let k = 0; k < this.play.hpMax; k++) {
      const x0 = p * 4 + k * p * 5, y0 = p * 9;
      g.fillStyle(0x05060a, 0.7); g.fillRect(x0 - p / 2, y0 - p / 2, p * 5, p * 4);
      g.fillStyle(k < this.hp ? (this.inv > INVULN - 12 ? 0xff5a5a : 0xf2f5ff) : 0x3a3344, 1); g.fillRect(x0, y0, p * 4, p * 3);
    }
    for (let k = 0; k < (this.free ? 0 : this.play.patchMax); k++) {      // patches: a green cross each, dark when used
      const x0 = p * 6 + this.play.hpMax * p * 5 + k * p * 4.5, y0 = p * 9;
      g.fillStyle(0x05060a, 0.7); g.fillRect(x0 - p / 2, y0 - p / 2, p * 4, p * 4);
      g.fillStyle(k < run.patches ? 0x7dffb0 : 0x2a3a34, 1); g.fillRect(x0 + p, y0, p, p * 3); g.fillRect(x0, y0 + p, p * 3, p);
    }
    this.anchorView.draw(time, h.aim, h.grap && h.grap.phase !== 'throw' ? h.grap.a : null);
  }

  // What drifts through the air of each place. It lives on the screen and slides against the camera.
  weather(dt, dsx, dsy, time) {
    const f = this.style.fx, g = this.air, u = Math.max(1, Math.round(TILE / 22)); g.clear();
    if (!f || (f.kind === 'rain' && this.wall.visible)) return;          // no rain under a roof
    if (!this.motes) this.motes = Array.from({ length: f.n }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 6.28, s: 0.6 + Math.random() * 0.8, i }));
    const K = { rain: [-50, 520, 0.42], mote: [6, f.up ? -9 : 5, 0.75], ember: [10, -42, 0.9], dust: [150, 12, 0.4], flake: [-8, 26, 0.8], spark: [0, 60, 1], drip: [0, 380, 0.6], scan: [0, 22, 0.1] }[f.kind];
    const col = num(f.col), q = TILE / 22;
    for (const m of this.motes) {
      const wob = f.kind === 'mote' || f.kind === 'flake' || f.kind === 'ember' ? Math.sin(time / 900 * m.s + m.p) * 14 : 0;
      m.x += (K[0] * m.s + wob) * q * dt - dsx * 0.8; m.y += K[1] * m.s * q * dt - dsy * 0.8;
      m.x = ((m.x % W) + W) % W; m.y = ((m.y % H) + H) % H;
      const tw = 0.6 + 0.4 * Math.sin(time / 300 * m.s + m.p), X = Math.round(m.x), Y = Math.round(m.y);
      if (f.kind === 'rain') { g.fillStyle(col, K[2] * m.s * 0.7); g.fillRect(X, Y, u, 7 * u); g.fillRect(X - u, Y + 7 * u, u, 5 * u); }
      else if (f.kind === 'drip') { if (m.i % 2) { g.fillStyle(col, K[2]); g.fillRect(X, Y, u, 5 * u); } }
      else if (f.kind === 'dust') { g.fillStyle(col, K[2] * tw); g.fillRect(X, Y, (3 + (m.i % 4)) * u, u); }
      else if (f.kind === 'spark') { if (Math.sin(time / 130 + m.p * 9) > 0.86) { g.fillStyle(col, 1); g.fillRect(X, Y, 2 * u, 2 * u); g.fillRect(X + 2 * u, Y + 2 * u, u, 3 * u); } }
      else if (f.kind === 'scan') { g.fillStyle(col, K[2]); g.fillRect(0, Y, W, u); }
      else { g.fillStyle(col, K[2] * tw); g.fillRect(X, Y, (m.i % 3 === 0 ? 2 : 1) * u, (m.i % 3 === 0 ? 2 : 1) * u); }
    }
  }
}

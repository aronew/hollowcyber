'use strict';
// Where a world's files are. The game ships several worlds, so that one run is not laid out like the last; each is
// built from its own seed (`seeds` in design/biomes.json). World 1 lives in world/, world N in world/wN/, and they
// are packed for the game as public/world/pack-1.json, pack-2.json, ...
// The tools take `--world N` (or HC_WORLD=N in the environment); with neither they work on world 1.
const path = require('path');
const root = path.join(__dirname, '..');
function worldNo() { const i = process.argv.indexOf('--world'); const n = +(i > 0 ? process.argv[i + 1] : process.env.HC_WORLD || 1); if (!Number.isInteger(n) || n < 1) throw new Error('--world takes a number from 1'); return n; }
const worldDir = (n = worldNo()) => (n === 1 ? path.join(root, 'world') : path.join(root, 'world', 'w' + n));
const packFile = (n = worldNo()) => path.join(root, 'public', 'world', `pack-${n}.json`);
module.exports = { root, worldNo, worldDir, packFile };

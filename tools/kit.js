'use strict';
// Finds the interconnected-metroidvania-kit skill on this machine.
// Set METROIDVANIA_KIT to the skill folder (the one that holds scripts/ and data/) to override the search.
const fs = require('fs'), path = require('path'), os = require('os');

function find() {
  const env = process.env.METROIDVANIA_KIT;
  if (env) {
    if (fs.existsSync(path.join(env, 'scripts', 'world.js'))) return env;
    throw new Error(`METROIDVANIA_KIT=${env} has no scripts/world.js`);
  }
  const tail = path.join('interconnected-metroidvania-kit', 'skills', 'interconnected-metroidvania-kit');
  const roots = [path.join(os.homedir(), '.claude', 'plugins'), path.join(os.homedir(), '.claude', 'skills')];
  const seen = [];
  const walk = (dir, depth) => {
    if (depth > 4) return null;
    let names; try { names = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
    const hit = path.join(dir, tail);
    if (fs.existsSync(path.join(hit, 'scripts', 'world.js'))) return hit;
    for (const n of names) if (n.isDirectory() && !n.name.startsWith('.')) { const r = walk(path.join(dir, n.name), depth + 1); if (r) return r; }
    return null;
  };
  for (const r of roots) { seen.push(r); const hit = walk(r, 0); if (hit) return hit; }
  throw new Error('interconnected-metroidvania-kit not found under ' + seen.join(', ') + '. Set METROIDVANIA_KIT to its skill folder.');
}

const dir = find();
module.exports = {
  dir,
  world: () => require(path.join(dir, 'scripts', 'world.js')),
  data: f => JSON.parse(fs.readFileSync(path.join(dir, 'data', f), 'utf8')),
};

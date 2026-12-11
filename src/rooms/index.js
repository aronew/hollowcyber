// Every room that has a look file. A look file hands over its own tile grid (`grid`), so a new room is one file here.
// `painted` lists the rooms that have paintings in public/paint (tools/paint/apply.py keeps it).
import painted from './painted.json';
const files = import.meta.glob('./*.look.js', { eager: true });
export const rooms = {};
for (const [path, look] of Object.entries(files)) rooms[path.match(/(R\d+)\.look\.js$/)[1]] = look;
export const roomIds = Object.keys(rooms).sort((a, b) => a.slice(1) - b.slice(1));
export { painted };

// Sanity checks for the data and the offline cache list. Run: node scripts/check.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const { COUNTRIES, BREEDS } = new Function(read('breeds.js') + ';return {COUNTRIES,BREEDS}')();
const WORLD = new Function(read('world.js') + ';return WORLD')();
const { TRAITS, NOTES, SPREAD, REGIONS } = new Function(read('traits.js') + ';return {TRAITS,NOTES,SPREAD,REGIONS}')();
const HISTORY = new Function(read('history.js') + ';return HISTORY')();
const errors = [];
const bad = m => errors.push(m);

const ids = new Set(COUNTRIES.map(c => c.id));
if (ids.size !== COUNTRIES.length) bad('duplicate country id');
const slugs = new Set();
for (const b of BREEDS) {
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slugs.has(slug)) bad(`duplicate breed link: ${slug}`);
  if (['about', 'all', 'quiz', 'saved'].includes(slug)) bad(`breed link clashes with a page: ${slug}`);
  slugs.add(slug);
  if (!ids.has(b.c)) bad(`${b.name}: unknown country "${b.c}"`);
  for (const f of ['where', 'coat', 'weight', 'life', 'about', 'fur', 'eye']) if (!b[f]) bad(`${b.name}: missing ${f}`);
  if (!Array.isArray(b.temper) || b.temper.length !== 3) bad(`${b.name}: needs exactly 3 temperament words`);
}
for (const b of BREEDS) {
  const t = TRAITS[b.name];
  if (!t) { bad(`${b.name}: no entry in traits.js`); continue; }
  if (!['s', 'm', 'l'].includes(t[0])) bad(`${b.name}: bad size`);
  if (!['n', 's', 'l', 'b'].includes(t[1])) bad(`${b.name}: bad coat`);
  for (const i of [2, 3, 4]) if (![1, 2, 3].includes(t[i])) bad(`${b.name}: bad trait value at ${i}`);
  if (!['n', 'd', 'h'].includes(t[5])) bad(`${b.name}: bad type`);
  if (!t[6]) bad(`${b.name}: no Wikipedia title`);
}
for (const n of Object.keys(TRAITS)) if (!BREEDS.some(b => b.name === n)) bad(`traits.js has unknown breed ${n}`);
for (const n of [...Object.keys(NOTES), ...Object.keys(SPREAD)]) if (!BREEDS.some(b => b.name === n)) bad(`notes/journeys name unknown breed ${n}`);
for (const [n, trip] of Object.entries(SPREAD)) for (const [to] of trip) if (!ids.has(to)) bad(`${n}: journey to unknown country ${to}`);
for (const [r, [, list]] of Object.entries(REGIONS)) for (const id of list || []) if (!ids.has(id)) bad(`region ${r}: unknown country ${id}`);
const inRegion = new Set(Object.values(REGIONS).flatMap(([, l]) => l || []));
for (const c of COUNTRIES) if (!inRegion.has(c.id)) bad(`${c.name} is in no region`);
for (const b of BREEDS) {
  const h = HISTORY[b.name];
  if (!h) { bad(`${b.name}: no entry in history.js`); continue; }
  if (!['a', 'b', 'c', 'd', 'e'].includes(h.era)) bad(`${b.name}: bad era`);
  if (!h.story || h.story.length < 80) bad(`${b.name}: story missing or too short`);
  if (!h.then || h.then.length < 40) bad(`${b.name}: 'what it looked like' missing or too short`);
  if (!Array.isArray(h.tl) || h.tl.length < 2 || h.tl.some(x => x.length !== 2 || !x[0] || !x[1])) bad(`${b.name}: timeline needs 2+ [year, text] entries`);
}
for (const n of Object.keys(HISTORY)) if (!BREEDS.some(b => b.name === n)) bad(`history.js has unknown breed ${n}`);
const used = new Set(BREEDS.map(b => b.c));
for (const c of COUNTRIES) {
  if (!used.has(c.id)) bad(`${c.name}: country has no breeds`);
  if (!WORLD.pins[c.id]) bad(`${c.name}: no pin in world.js (re-run the map generator)`);
  if (c.map && !WORLD.countries.some(x => x[0] === c.map)) bad(`${c.name}: "${c.map}" not found in map data`);
}
const sw = read('sw.js');
const listed = new Set([...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
for (const f of ['index.html', 'styles.css', 'version.js', 'breeds.js', 'traits.js', 'history.js', 'world.js', 'app.js', 'manifest.webmanifest', 'og.png']) {
  if (!listed.has(f)) bad(`sw.js does not cache ${f}`);
}
for (const f of listed) if (f !== './' && !fs.existsSync(path.join(root, f))) bad(`sw.js lists missing file ${f}`);
const html = read('index.html');
for (const m of html.matchAll(/(?:src|href)="([^":#]+)"/g)) if (!fs.existsSync(path.join(root, m[1]))) bad(`index.html references missing ${m[1]}`);

console.log(`${BREEDS.length} breeds, ${COUNTRIES.length} countries, ${listed.size} cached files`);
if (errors.length) { console.error('\nProblems:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log('All checks passed.');

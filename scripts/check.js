// Sanity checks for the data and the offline cache list. Run: node scripts/check.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const { COUNTRIES, BREEDS } = new Function(read('breeds.js') + ';return {COUNTRIES,BREEDS}')();
const WORLD = new Function(read('world.js') + ';return WORLD')();
const errors = [];
const bad = m => errors.push(m);

const ids = new Set(COUNTRIES.map(c => c.id));
if (ids.size !== COUNTRIES.length) bad('duplicate country id');
const slugs = new Set();
for (const b of BREEDS) {
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slugs.has(slug)) bad(`duplicate breed link: ${slug}`);
  if (['about', 'all'].includes(slug)) bad(`breed link clashes with a page: ${slug}`);
  slugs.add(slug);
  if (!ids.has(b.c)) bad(`${b.name}: unknown country "${b.c}"`);
  for (const f of ['where', 'coat', 'weight', 'life', 'about', 'fur', 'eye']) if (!b[f]) bad(`${b.name}: missing ${f}`);
  if (!Array.isArray(b.temper) || b.temper.length !== 3) bad(`${b.name}: needs exactly 3 temperament words`);
}
const used = new Set(BREEDS.map(b => b.c));
for (const c of COUNTRIES) {
  if (!used.has(c.id)) bad(`${c.name}: country has no breeds`);
  if (!WORLD.pins[c.id]) bad(`${c.name}: no pin in world.js (re-run the map generator)`);
  if (c.map && !WORLD.countries.some(x => x[0] === c.map)) bad(`${c.name}: "${c.map}" not found in map data`);
}
const sw = read('sw.js');
const listed = new Set([...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
for (const f of ['index.html', 'styles.css', 'version.js', 'breeds.js', 'world.js', 'app.js', 'manifest.webmanifest', 'og.png']) {
  if (!listed.has(f)) bad(`sw.js does not cache ${f}`);
}
for (const f of listed) if (f !== './' && !fs.existsSync(path.join(root, f))) bad(`sw.js lists missing file ${f}`);
const html = read('index.html');
for (const m of html.matchAll(/(?:src|href)="([^":#]+)"/g)) if (!fs.existsSync(path.join(root, m[1]))) bad(`index.html references missing ${m[1]}`);

console.log(`${BREEDS.length} breeds, ${COUNTRIES.length} countries, ${listed.size} cached files`);
if (errors.length) { console.error('\nProblems:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log('All checks passed.');

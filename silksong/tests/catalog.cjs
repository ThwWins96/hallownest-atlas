// Run with Node from any working directory. No dependencies.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = ['world.js', 'finds.js', 'icons.js']
  .map(name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8')).join('\n');
const {areas, quests, bells, groups, finds, routes, glyphs} = vm.runInNewContext(
  source + '\n;({areas,quests,bells,groups,finds,routes,glyphs})'
);
const all = [...areas, ...quests, ...bells, ...finds];
const by = new Map(all.map(item => [item.id, item]));
assert.equal(by.size, all.length);
for (const item of finds) {
  const {id, g, title, x, y, a, area, quest, ic} = item;
  assert.ok(groups[g] && glyphs[ic], id);
  assert.ok(x > 0 && x < 1280 && y > 0 && y < 725.3125, id);
  assert.ok([1, 2, 3].includes(a) && a >= by.get(area).a, id);
  assert.ok(!quest || quests.some(q => q.id === quest), id);
  assert.ok(title.length === 2 && title.every(s => s && !/["<>]/.test(s)), id);
  if (['mask', 'spool'].includes(g)) assert.ok(routes[id]?.every(Boolean), id);
}
for (const g of Object.keys(groups)) assert.ok(finds.some(d => d.g === g), g);
for (const [g, n] of Object.entries({mask:20, spool:18, locket:23, flea:30, journal:265, reelbug:60})) {
  assert.equal(finds.filter(item => item.g === g).length, n, g);
}
assert.ok(JSON.stringify({atlas:1,done:[...by.keys()]}).length < 50000);
console.log(finds.length, 'finds in', Object.keys(groups).length, 'categories checked.');

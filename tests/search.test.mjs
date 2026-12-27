// The search of the gallery and the configurator: every design has its words, and real questions find the right thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { designs, CATEGORIES } from '../configurator/js/designs/index.js';
import { makeSearch, fold, slug, distance } from '../configurator/js/app/search.js';
import { SEARCH_WORDS, CATEGORY_WORDS } from '../configurator/js/app/searchWords.js';

const LANGUAGES = ['en', 'nl', 'sv'];
const names = Object.fromEntries(['nl', 'sv'].map((l) => {
  const { ui, designs: own, model } = JSON.parse(fs.readFileSync(new URL(`../configurator/i18n/${l}.json`, import.meta.url), 'utf8'));
  return [l, { ...model, ...own, ...ui }];
}));
const search = makeSearch(designs);
const found = (question) => search(question).map((o) => o.id);

test('every design has search words in all three languages, and no words are left over', () => {
  for (const o of designs) for (const l of LANGUAGES) assert.ok(SEARCH_WORDS[o.id]?.[l]?.trim(), `searchWords.js: ${o.id} has no words in ${l}`);
  assert.deepEqual(Object.keys(SEARCH_WORDS).filter((id) => !designs.some((o) => o.id === id)), []);
});

test('every category has a name and words in all three languages', () => {
  assert.deepEqual(Object.keys(CATEGORY_WORDS).sort(), [...CATEGORIES].sort());
  for (const c of CATEGORIES) {
    for (const l of LANGUAGES) assert.ok(CATEGORY_WORDS[c][l], `${c}: ${l}`);
    for (const l of ['nl', 'sv']) assert.ok(names[l][c], `${c}: no ${l} name`);
  }
  assert.equal(new Set(CATEGORIES.map(slug)).size, CATEGORIES.length, 'every category its own name in the address');
});

test('the name in every language finds the design, also on an English page', () => {
  const lost = [];
  for (const o of designs) for (const name of [o.name, o.sv, names.nl[o.name], names.sv[o.name]]) {
    const at = found(name).indexOf(o.id);
    if (at < 0 || at > 2) lost.push(`${o.id}: ${name} (place ${at + 1}); add the words of this name to searchWords.js`);
  }
  assert.deepEqual(lost, []);
});

/** question → the design that has to come first */
const FIRST = {
  // Dutch
  kippen: 'henHouse', kippenhok: 'henHouse', schutting: 'fence', picknicktafel: 'picnicTable', zandbak: 'sandpit', hondenhok: 'dogHouse',
  nestkast: 'nestBox', boekenkast: 'bookcase', werkbank: 'workbench', kas: null, moestuinbak: 'planter', fietsenrek: 'bikeRack',
  schoenenrek: 'shoeCabinet', stapelbed: 'bunkBed', hottub: null, brievenbus: 'mailboxStand', wasmachine: 'laundrySurround',
  // Swedish, with and without accents
  bastu: 'saunaHouse', hönshus: 'henHouse', honshus: 'henHouse', hundkoja: 'dogHouse', vedförråd: 'logStore', sandlåda: 'sandpit',
  sandlada: 'sandpit', lekstuga: 'playhouse', växthus: 'greenhouse', VÄXTHUS: 'greenhouse', friggebod: 'gardenHouse',
  komposten: 'compostBin', gungstol: 'rockingChair', trädgårdsbänk: 'gardenBench', tvättstuga: 'laundrySurround',
  // English
  'picnic table': 'picnicTable', 'hen house': 'henHouse', chickens: 'henHouse', 'coffee table': 'coffeeTable', shed: null,
  'bunk bed': 'bunkBed', 'raised bed': 'planter', carport: 'carport', 'cat tree': 'catTree', gazebo: 'gardenPavilion',
  'log store': 'logStore', 'bird house': 'nestBox',
  // small typing errors and halves of words
  boekenkst: 'bookcase', picnik: 'picnicTable', 'schomel bank': 'swingBench', wadrobe: 'wardrobe', 'coffe table': 'coffeeTable',
  kipp: 'henHouse', 'green house': 'greenhouse',
};

test('real questions: the expected design comes first', () => {
  const wrong = [];
  for (const [question, id] of Object.entries(FIRST)) if (id && found(question)[0] !== id) wrong.push(`${question} → ${found(question).slice(0, 4).join(', ') || 'nothing'} (expected ${id})`);
  assert.deepEqual(wrong, []);
});

test('real questions: these are among the first', () => {
  for (const [question, ids] of [['sauna', ['saunaHouse', 'saunaBench']], ['bänk', ['gardenBench']], ['shed', ['shed', 'gardenHouse']],
    ['kas', ['greenhouse']], ['hottub', ['hotTubSurround']], ['dieren', ['henHouse', 'dogHouse', 'rabbitHutch']], ['hek', ['fence', 'farmGate']]]) {
    const all = found(question);
    for (const id of ids) assert.ok(all.slice(0, question === 'bänk' || question === 'dieren' ? all.length : 8).includes(id), `${question}: ${id} missing in ${all.slice(0, 10).join(', ')}`);
  }
});

test('every word has to fit; nonsense and an empty question find nothing', () => {
  for (const question of ['', '   ', 'qqqq', 'trampoline', 'bench qqqq', '!!']) assert.deepEqual(found(question), [], question);
  assert.ok(found('bench garden').every((id) => found('bench').includes(id)));
  assert.deepEqual(found('een bank voor de tuin'), found('bank tuin'), 'small words say nothing');
});

test('a guess only shows when nothing fits properly', () => {
  assert.ok(!found('wine').includes('workbench'));
  assert.ok(found('bookcsae').includes('bookcase'));
});

test('names in the language of the page count', () => {
  const dutch = makeSearch(designs.map((o) => ({ ...o, local: names.nl[o.name] })));
  assert.equal(dutch('salontafel')[0].id, 'coffeeTable');
});

test('folding and typing errors', () => {
  assert.equal(fold("Å ä Ö ë é – Children's"), 'a a o e e childrens');
  assert.equal(slug("Bedroom & kids' room"), 'bedroom-kids-room');
  assert.equal(distance('bench', 'bnech', 2), 1, 'two letters swapped are one error');
  assert.equal(distance('bench', 'table', 2), 3);
});

test('the gallery page holds exactly the registered designs, under their category (npm run gallery -- --page)', () => {
  const html = fs.readFileSync(new URL('../gallery/index.html', import.meta.url), 'utf8');
  const listed = [...html.matchAll(/<section data-category="([^"]+)">([\s\S]*?)<\/section>/g)]
    .flatMap(([, category, inside]) => [...inside.matchAll(/data-id="([^"]+)"/g)].map((m) => `${m[1]} · ${category.replace(/&amp;/g, '&').replace(/&#39;/g, "'")}`));
  assert.deepEqual(listed.sort(), designs.map((o) => `${o.id} · ${o.category}`).sort());
});

// What people kept from the Dutch version (version 1): share links and browser settings open with the same result.
// links-v1.json was made with that version: every design with its defaults, random settings and every choice once.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { designs, runDesign } from '../tools/lib.mjs';
import { digest } from '../tools/digest.mjs';
import { readParams, writeParams } from '../configurator/js/app/params.js';
import { migrateStorage, readLink, readSearch, writeLink } from '../configurator/js/app/migrate.js';
import { DESIGNS_V1 } from '../configurator/js/app/names-v1.js';
import { defaultParams } from '../configurator/js/calculate.js';

const links = JSON.parse(fs.readFileSync(new URL('./fixtures/links-v1.json', import.meta.url), 'utf8'));
// settings that no longer exist: these two were redesigned (chair: fixed timber sizes, rear leg and back in one piece)
const GONE = { chair: ['topType', 'topSheet', 'topSection', 'topDirection', 'topGap', 'topRipping', 'topDowels', 'leg', 'apron', 'lowerBoard'], firewoodRack: ['upright'] };
const open = (link) => { const { id, query } = readLink(link); const o = designs.find((x) => x.id === id); return { o, p: o && readParams(o, query), n: [...query.keys()].filter((k) => !GONE[id]?.includes(k)).length }; };

test('links of version 1 give the same geometry, fastenings, checks and price', () => {
  assert.equal(new Set(links.map((l) => l.link.slice(1).split('?')[0])).size, 116);
  const wrong = [];
  for (const { link, ...expected } of links) {
    const { o, p, n } = open(link);
    // a name missing from the tables would silently give the default
    if (!o || Object.keys(p).length !== n || JSON.stringify(digest(runDesign(o, p).r)) !== JSON.stringify(expected)) wrong.push(link);
  }
  assert.deepEqual(wrong, []);
});

test('a link of version 1 rewritten as a link of today opens the same settings', () => {
  for (const { link } of links) {
    const { o, p } = open(link), all = { ...defaultParams(o), ...p };
    const again = open(writeLink(o.id, writeParams(all, defaultParams(o))));
    assert.deepEqual({ ...defaultParams(again.o), ...again.p }, all, link);
  }
});

test('odd links do not fail', () => {
  assert.equal(readLink('').id, '');
  assert.equal(readLink('#shed').id, 'shed');
  assert.equal(readLink('#constructor?toString=1').id, 'constructor');
  assert.equal(readLink('#shed?v=2&breedte=5').query.get('breedte'), '5');   // version 2: no Dutch names any more
  assert.equal(readLink('#berghok?v=x&breedte=5').query.toString(), 'width=5');
});

test('every design of version 1 still exists', () => {
  assert.deepEqual(Object.values(DESIGNS_V1).filter((id) => !designs.some((o) => o.id === id)), []);
});

const store = (o) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, all: () => Object.fromEntries([...m].filter(([k]) => k.startsWith('buildplans.'))) }; };

test('browser settings of version 1 are copied once', () => {
  const s = store({
    'meubelconf.taal': '"nl"', 'meubelconf.valuta': '"EUR"', 'meubelconf.koers': '11.25', 'meubelconf.voorraad': '"45x95 1200, 800"',
    'meubelconf.verkoop': '{"uurtarief":200,"opslag":10,"slijtage":5,"efficientie":60}', 'meubelconf.beheer': 'true',
  });
  migrateStorage(s);
  assert.deepEqual(s.all(), {
    'buildplans.language': '"nl"', 'buildplans.currency': '"EUR"', 'buildplans.rate': '11.25', 'buildplans.stock': '"45x95 1200, 800"',
    'buildplans.sales': '{"hourlyRate":200,"markup":10,"wear":5,"efficiency":60}', 'buildplans.admin': 'true', 'buildplans.version': '2',
  });
  s.setItem('buildplans.stock', '""');
  migrateStorage(s);
  assert.equal(s.getItem('buildplans.stock'), '""');
});
test('unreadable or missing settings give the defaults', () => {
  const s = store({ 'meubelconf.koers': '{oops', 'buildplans.stock': '"x"', 'meubelconf.voorraad': '"y"' });
  migrateStorage(s);
  assert.deepEqual(s.all(), { 'buildplans.stock': '"x"', 'buildplans.version': '2' });
});

test('language and administrator mode in the address, old and new names', () => {
  assert.deepEqual(readSearch('?taal=sv&beheer=aan'), { language: 'sv', admin: true });
  assert.deepEqual(readSearch('?lang=nl&admin=off'), { language: 'nl', admin: false });
  assert.deepEqual(readSearch(''), { language: null, admin: null });
});

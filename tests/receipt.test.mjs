// Reading receipts. The receipts here and in fixtures/receipts are invented, in the style of Dutch and Swedish DIY stores: they
// show what the reader understands, not how well it does on real receipts.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cat } from '../tools/lib.mjs';
import { parseReceipt } from '../configurator/js/app/stock/receipt.js';
import { readLine } from '../configurator/js/app/stock/receiptLines.js';
import { findPaper, slope } from '../configurator/js/app/stock/receiptImage.js';
import { missing, setLanguage, t } from '../configurator/js/language.js';
import { clean } from '../configurator/js/app/stock/items.js';
import { title } from '../configurator/js/app/stock/names.js';
import { faults } from '../configurator/js/app/stock/receiptDialog.js';

const receipt = (name) => parseReceipt(fs.readFileSync(new URL(`fixtures/receipts/${name}.txt`, import.meta.url), 'utf8'), cat, { rate: 10 });
const one = (text) => { const { lines } = parseReceipt(text, cat, { rate: 10 }); assert.equal(lines.length, 1, `${text}: ${lines.length} lines`); return lines[0]; };
/** The item without what does not matter here. */
const short = (i) => [i.id ?? i.group ?? null, i.size ?? null, i.width ?? null, i.length ?? null, i.count];

test('a Swedish receipt: quantity below the article, metres, thousands, nothing after the total', () => {
  const r = receipt('byggmax-se');
  assert.deepEqual(r.lines.map((l) => [...short(l.items[0]), l.items[0].price, l.sure]), [
    ['structural', '45x95', null, 4200, 3, 387.45, true],
    ['deckingBoards', '28x120', null, 4800, 12, 1238.4, true],
    ['structural', '45x70', null, 2500, 1, 65.88, true],
    ['panel', '20x95', null, 2700, 8, 284.04, false],   // 21.6 m: which lengths is not on the receipt
    ['deckScrew', null, null, 55, 250, 149, true],
    ['plywood', '12', 1200, 2500, 2, 798, true],
    ['batten', '28x70', null, 3600, 4, 138.24, true],
    ['woodOil', null, null, null, 3, 149, true]]);
  assert.equal(r.total, 3159.01); assert.equal(r.currency, 'SEK');
  assert.deepEqual(r.lines[3].candidates.slice(0, 2).map((i) => [i.length, i.count]), [[3600, 6], [5400, 4]]);
  assert.equal(r.lines[4].items[0].group, 'hotDipGalvanised');
});

test('a Dutch receipt: prices to SEK, sizes in cm, discounts and payment left out', () => {
  const r = receipt('gamma-nl');
  assert.equal(r.currency, 'EUR'); assert.equal(r.total, 2570.3);
  assert.deepEqual(r.lines.map((l) => (l.items[0] ? [...short(l.items[0]), l.items[0].price] : l.raw.trim().split(/\s{2}/)[0])), [
    ['structural', '45x95', null, 2400, 4, 339.6], ['plywood', '15', 1220, 2440, 1, 649.5], ['woodScrew', null, null, 40, 200, 99.9],
    '2x HANGSLOT 40MM', ['woodOil', null, null, null, 2.5, 299.5], ['deckingBoards', '28x145', null, 3600, 6, 1077], 'KOFFIE']);
  assert.deepEqual(r.lines.filter((l) => !l.items.length).map((l) => [l.sure, l.candidates[0].note, l.candidates[0].count]), [[false, 'HANGSLOT 40MM', 2], [false, 'KOFFIE', 1]]);
});

test('columns, and an order confirmation with the price below', () => {
  assert.deepEqual(receipt('hornbach-se').lines.map((l) => [...short(l.items[0]), l.sure]), [
    ['gluedPanel_pine', '18', 400, 2000, 2, true], ['padlock', null, null, null, 1, true], ['structuralScrew6', null, null, 120, 50, true],
    ['footingAnchor40', null, null, null, 4, false], ['plasterboard', '13', 900, 2500, 3, true], ['planed', '21x95', null, 3000, 2, true]]);
  assert.deepEqual(receipt('mail-nl').lines.map((l) => [...short(l.items[0]), l.items[0].price]), [
    ['douglas', '120x120', null, 3000, 4, 1318], ['panel', '22x145', null, 2400, 10, 649], ['filmFacedPlywood', '21', 1200, 2500, 1, 899.5]]);
});

test('sizes that the catalogue does not have are read and marked', () => {
  const r = receipt('praxis-nl');
  assert.deepEqual(r.lines.map((l) => [l.sure, l.why.join()]), [[false, 'size'], [true, ''], [false, 'size'], [false, 'count'], [false, 'unknown'], [true, '']]);
  assert.deepEqual(short(r.lines[0].items[0]), [null, '38x89', null, 3000, 3]);
  assert.deepEqual(r.lines[1].items[0], { kind: 'hardware', count: 4, price: 64.9, unit: 'pcs', group: 'galvanised', id: 'carriageBolt', size: 'M10', length: 120 });
});

test('the same board in many notations', () => {
  for (const s of ['REGEL 45x95x2400 79,00', 'Regel 45X95 2,4M  79,00', 'regel 45*95 L=2400   79.00', 'Regel 45 x 95 mm lengte 2,4 m  79,00 kr', 'REGEL 95x45 240CM 79,00', 'Regel 4,5x9,5x240cm 79:-', 'REGEL 45×95×2400  79:00', '1 st Regel 45x95 2400   79,00 SEK', 'Regel 45x95x2400\n79,00']) {
    const l = one(s);
    assert.deepEqual([...short(l.items[0]), l.items[0].price], ['structural', '45x95', null, 2400, 1, 79], s); assert.ok(l.sure, s);
  }
  for (const s of ['2 x 45x95x2400 regel  158,00', '2x Regel 45x95x2400  158,00', 'Regel 45x95x2400 2 st  158,00', 'Regel 45x95x2400  2  79,00  158,00', 'Regel 45x95x2400\n2 st x 79,00  158,00', '2 x 79,00\nRegel 45x95x2400  158,00', 'Regel 45x95x2400   79,00  158,00', 'Regel 45x95x2400  4,8 m x 32,92  158,00']) {
    const l = one(s);
    assert.deepEqual([l.items[0].count, l.items[0].price, l.sure], [2, 158, true], s);
  }
});

test('not certain: no kind of wood, no length, no price, a letter in a size, a price that does not fit', () => {
  const why = (s) => { const l = one(s); assert.ok(!l.sure, s); return l.why.join(); };
  assert.equal(why('45x95x2400  79,00'), 'group'); assert.equal(one('45x95x2400  79,00').items[0].group, undefined);
  assert.equal(why('Regel 45x95  79,00'), 'length'); assert.equal(why('Regel 45x95x2437  79,00'), 'length');
  assert.equal(why('Regel 45x95x2400'), 'noprice');
  assert.equal(why('Regel 45X9Sx2400  79,00'), 'read'); assert.equal(one('Regel 45X9Sx2400  79,00').items[0].size, '45x95');
  assert.equal(why('Regel 45x95x2400  790,00'), 'price');
  assert.equal(why('3 Regel 45x95x2400  79,00'), 'count');   // the 3 can be a speck beside the paper
  assert.equal(why('OSB 18x1220x2440  229,00'), 'unknown');
});

test('hardware is not timber, and is found by its name in the language of the page', () => {
  assert.notEqual(one('Balksko 45x95  29,00').items[0]?.kind, 'timber');
  setLanguage('nl', JSON.parse(fs.readFileSync(new URL('../configurator/i18n/nl.json', import.meta.url), 'utf8')));
  const l = parseReceipt('Hangslot 40mm weerbestendig  7,95', cat, { t }).lines[0];
  setLanguage('en');
  assert.ok([...l.items, ...l.candidates].some((i) => i.id === 'padlock'), JSON.stringify(l));
});

test('no card, customer or article number in what comes out', () => {
  const secret = ['Klant: Jan Voorbeeld  12,00', 'KAARTNR 123456  12,00', 'VISA ************1234  257,03', 'Kundnummer 88123  1,00', 'jan@example.com 1,00', 'Jan Voorbeeld'];
  assert.deepEqual(parseReceipt(secret.join('\n'), cat).lines, []);
  assert.deepEqual(parseReceipt('Regel 45x95x2400  79,00\nTOTALT  79,00\nRegel 45x95x3000 Jan  99,00', cat).lines.length, 1);
  assert.equal(one('8711234567890 Regel 45x95x2400  79,00').raw, 'Regel 45x95x2400  79,00');
  for (const f of ['gamma-nl', 'praxis-nl', 'byggmax-se', 'hornbach-se', 'mail-nl']) assert.doesNotMatch(JSON.stringify(receipt(f)), /Voorbeeld|1234|BANK|\d{8}/, f);
});

test('prices and quantities on a line', () => {
  const q = (s) => { const r = readLine(s); return [r.body, r.prices, r.count, r.metres]; };
  assert.deepEqual(q('TRALL  12 x 103,20   1 238,40'), ['TRALL', [103.2, 1238.4], 12, null]);
  assert.deepEqual(q('Skruv € 1.299,00 B'), ['Skruv', [1299], null, null]);
  assert.deepEqual(q('Gipsskiva  3 118,00 354,00'), ['Gipsskiva', [118, 354], 3, null]);   // not 3118
  assert.equal(readLine('Korting  10,00-').minus, true); assert.equal(readLine('Korting  -10,00').minus, true);
});

test('fields that are wrong before they are booked', () => {
  assert.deepEqual(faults({ kind: 'timber', count: 1 }), ['size', 'length']);
  assert.deepEqual(faults({ kind: 'sheet', size: '12', width: 1200, length: NaN, count: 0 }), ['length', 'count']);
  assert.deepEqual(faults({ kind: 'hardware', note: 'x', count: 2, price: NaN }), ['price']);
});

test('a photo: the paper is found, and the slope of the lines', () => {
  const w = 400, h = 500, data = new Uint8ClampedArray(w * h).fill(60), tan = Math.tan(5 * Math.PI / 180);
  for (let y = 50; y < 450; y++) for (let x = 80; x < 320; x++) data[y * w + x] = Math.round(y - x * tan) % 20 < 8 && x % 9 < 6 ? 30 : 230;
  const p = findPaper({ w, h, data }, 0);
  for (const [is, want] of [[p.x, 0.2], [p.y, 0.1], [p.w, 0.6], [p.h, 0.8]]) assert.ok(Math.abs(is - want) < 0.02, JSON.stringify(p));
  const text = new Uint8ClampedArray(w * h).map((_, i) => (data[i] === 30 ? 0 : 255));
  assert.ok(Math.abs(slope({ w, h, data: text }).flat - 5) <= 0.5);
});

test('the stock takes every item that is sure just as it is, and has a name for it in every language', () => {
  const more = '\nBricka M10 50 st  49,00\nMutter M10 50 st  49,00\nTrälim D3 750ml  79,00\nSliprondell 125mm P80 25 st  199,00';
  const lines = ['gamma-nl', 'praxis-nl', 'byggmax-se', 'hornbach-se', 'mail-nl'].flatMap((f) => receipt(f).lines).concat(parseReceipt(more, cat).lines).filter((l) => l.sure);
  assert.ok(lines.length >= 25, `${lines.length}`);
  for (const l of lines) for (const i of l.items) assert.deepEqual(clean(i), i, l.raw);
  for (const c of ['nl', 'sv']) {
    setLanguage(c, JSON.parse(fs.readFileSync(new URL(`../configurator/i18n/${c}.json`, import.meta.url), 'utf8')));
    for (const l of lines) title(l.items[0], cat);
    const lacking = missing(); setLanguage('en');
    assert.deepEqual(lacking, [], c);
  }
});

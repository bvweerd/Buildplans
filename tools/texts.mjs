// Divides the dictionaries (configurator/i18n/<language>.json, where the translations are written) into what the page needs at
// once and what belongs to a design, so a visitor does not fetch the texts of every design. Part of `npm run register`.
//   configurator/i18n/<language>/common.json       the page, the catalogue, and texts of many designs
//   configurator/i18n/<language>/<design file>.json the other texts of the designs in that file
// Which design a text belongs to follows from the source: the text (between its numbers) is in a module that the design needs.
// That can miss a text that is put together from pieces; the page then loads the whole dictionary (app/translate.js).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
import { WEB, closure } from './imports.mjs';
import { textsFile } from '../configurator/js/app/translate.js';

/** Texts in more design files than this go to common.json. */
const MANY = 15;
/** Texts of at most this many words can be put together from pieces in one design and be written out in another. */
const SHORT = 3;
/** Longer texts for which that holds too; `node tools/translationgaps.mjs nl --divided` finds them. */
const PIECES = new Set([
  'Window ({0} kg, {1} wide, hinges {2} apart) pulls with {3} N on the top hinge, the screws ({4} × {5} × {6}) hold {7} N.',
  'Choose narrower doors (more columns or bays), put the hinges further apart or use heavier hinges.',
  'Greenhouse film over the sill plate', 'Greenhouse film along the sill plate', 'Clamp profile sill plate',
  'Narrow between the benches', 'check that the front door opens all the way, or choose low walls without benches.',
  'a foot of at least {0} × {1} mm', 'cast in one with the tube',
  'a foot of at least {0} × {1} mm, cast in one with the tube (bearing capacity of the ground {2} kN/m²), concrete with the soil on it together at least {3} kg',
  'records', 'high with the cushion', 'a push of {0} kg against the rim of a full barrel', 'in a hole Ø{0}',
  'corner posts with {0} short side boards', 'upper {0} deep at {1} mm, lower {2} deep at {3} mm, {4} trusses',
]);
const LANGUAGES = ['nl', 'sv'];

const words = (s) => s.match(/[\p{L}\d]+/gu) ?? [];
const plain = (s) => s.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(['"`\\])/g, '$1').toLowerCase();
/** The longest piece of a key between its placeholders. */
const piece = (key) => key.toLowerCase().split(/\{\w+\}/).map((x) => x.trim()).sort((a, b) => b.length - a.length)[0];

/** @param {Set<string>} page modules of the page @param {string[]} sources files of the designs @returns {Map<string, string>} file → content */
export function dividedTexts(page, sources) {
  const catalogue = fs.readdirSync(path.join(ROOT, 'catalogue')).filter((f) => f.endsWith('.yaml')).map((f) => path.join(ROOT, 'catalogue', f));
  const needs = new Map(sources.map((f) => [f, [...closure(f)].filter((x) => !page.has(x))]));
  const shared = new Set([...page, ...catalogue]), files = [...shared, ...new Set([...needs.values()].flat())];
  const text = new Map(files.map((f) => [f, plain(fs.readFileSync(f, 'utf8'))]));
  /** @type {Map<string, string[]>} word → files, so not every file is searched for every text */
  const having = new Map();
  const wordsIn = new Map(files.map((f) => [f, new Set(words(text.get(f)))]));
  for (const f of files) for (const w of wordsIn.get(f)) (having.get(w) ?? having.set(w, []).get(w)).push(f);
  const vocabulary = new Map(sources.map((f) => [f, new Set([...closure(f), ...shared].flatMap((x) => [...wordsIn.get(x) ?? []]))]));

  /** The design files that can show this text; null = the page itself. */
  const usersOf = (key) => {
    if (PIECES.has(key)) return null;
    // not the single letters: 'Ø' before a number is part of the word 'ø60' in the source
    const p = piece(key), rarest = words(p).filter((w) => w.length > 1).map((w) => having.get(w) ?? []).sort((a, b) => a.length - b.length)[0] ?? [];
    const found = new Set(rarest.filter((f) => text.get(f).includes(p)));
    if ([...found].some((f) => shared.has(f))) return null;
    const users = new Set(sources.filter((f) => needs.get(f).some((x) => found.has(x))));
    // a design can also put it together from pieces ('Wall' + 'left'): every design that has all its words, or else most of them
    const own = [...new Set(words(key.toLowerCase()).filter((w) => w.length >= 4))];
    if (!own.length) return null;
    const count = new Map(sources.map((f) => [f, own.reduce((t, w) => t + Number(vocabulary.get(f).has(w)), 0)]));
    const enough = users.size ? own.length : Math.max(...count.values());
    if (users.size && words(key).length > SHORT) return [...users];
    for (const f of sources) if (count.get(f) >= enough) users.add(f);
    return [...users];
  };

  const out = new Map(), users = new Map();
  for (const l of LANGUAGES) {
    const { model, pages: _, ...rest } =   // pages: only for tools/pages.mjs
      JSON.parse(fs.readFileSync(path.join(WEB, 'i18n', `${l}.json`), 'utf8'));
    const common = Object.assign({}, ...Object.values(rest)), own = new Map(sources.map((f) => [f, {}]));
    for (const [key, value] of Object.entries(model)) {
      if (key.startsWith('//') || !value) continue;
      if (!users.has(key)) users.set(key, usersOf(key));
      const u = users.get(key);
      if (!u || u.length > MANY) common[key] ??= value; else for (const f of u) own.get(f)[key] = value;
    }
    const put = (name, texts) => out.set(path.join(WEB, 'i18n', l, name), `${JSON.stringify(texts, null, 0).replace(/","/g, '",\n"')}\n`);
    put('common.json', common);
    for (const [f, texts] of own) put(textsFile(path.relative(path.join(WEB, 'js/designs'), f).split(path.sep).join('/')), texts);
  }
  return out;
}

/** Files in the folders of the divided texts that no longer belong there. @param {Map<string, string>} wanted */
export const leftOver = (wanted) => LANGUAGES.map((l) => path.join(WEB, 'i18n', l)).filter((d) => fs.existsSync(d))
  .flatMap((d) => fs.readdirSync(d).map((f) => path.join(d, f))).filter((f) => !wanted.has(f));

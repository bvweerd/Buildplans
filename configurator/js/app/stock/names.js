// How things in stock are called on the screen: the names of the shopping list, from the catalogue. Pure.
import { NUTS } from '../../analysis/lists.js';
import { dec, m, section, short, t } from '../markup.js';

/** @typedef {import('./items.js').Item} Item */
export const kinds = () => [['timber', t('Timber')], ['sheet', t('Sheets')], ['hardware', t('Fasteners and hardware')], ['finish', t('Finish')]];

/** English name of hardware or a finish, as the lists of a design give it. @param {Item} i @param {any} cat */
function rawName(i, cat) {
  const id = i.id ?? '', { screws, hardware, other } = cat.fix, [kind, at] = id.split('.');
  if (i.kind === 'finish') return (id === 'sandpaper' ? cat.fin.sandpaper : cat.fin.finishes[id] ?? cat.fin.steel?.[kind]?.[at])?.name;
  if (Object.hasOwn(screws, id)) return i.length ? `${screws[id].name} ${screws[id].diameter}×${i.length}` : screws[id].name;
  if (id === 'carriageBolt') return `Carriage bolt ${i.size ?? ''}×${i.length ?? ''}`;
  if (id === 'washer') return `Washer ${i.size ?? ''} (large)`;
  if (Object.hasOwn(NUTS, id)) return `${NUTS[id]} ${i.size ?? ''}`;
  return (hardware[id] ?? other[id])?.name;
}

/** @param {Item} i @param {any} cat @returns {string} translated */
export function title(i, cat) {
  if (i.kind === 'timber') return `${section(i.size ?? '')} · ${m(i.length ?? 0)}`;
  if (i.kind === 'sheet') return `${t(cat.sheet(i.id)?.name ?? i.id)} · ${i.size} × ${i.width} × ${i.length} mm`;
  const name = rawName(i, cat);
  return name ? t(name) : i.note ?? i.id ?? '';
}

/** The wood, the material of a screw, or what somebody wrote with it. @param {Item} i @param {any} cat */
export function detail(i, cat) {
  const of = i.kind === 'timber' ? cat.group(i.group) && cat.nameGroup(i.group) : cat.fix.materials[i.group ?? '']?.name;
  return [of && short(t(of)), i.note !== title(i, cat) && i.note].filter(Boolean).join(' · ');
}

/** @param {Item} i */
export const quantity = (i) => (i.unit === 'pcs' ? `${dec(i.count)} ×` : `${dec(i.count)} ${{ l: 'l', m2: 'm²', m: 'm' }[i.unit]}`);

/** How much of a line of the shopping list is in stock. @param {Item[]} items @param {any} cat @param {string} name @param {string} mat English, as in the list */
export function inStock(items, cat, name, mat) {
  return items.filter((i) => (i.kind === 'hardware' || i.kind === 'finish') && (rawName(i, cat) ?? i.note) === name && (!mat || !i.group || cat.fix.materials[i.group]?.name === mat))
    .reduce((s, i) => s + i.count, 0);
}

/** Everything of the catalogue that can be chosen by name. @param {any} cat @returns {{ name: string, item: Omit<Item, 'count'> }[]} */
export function articles(cat) {
  const { screws, bolts, hardware, other } = cat.fix, out = [], put = (/** @type {any} */ x) => { const item = { kind: 'hardware', unit: 'pcs', ...x }; out.push({ name: title(item, cat), item }); };
  for (const [id, s] of Object.entries(screws)) for (const length of s.lengths) put({ id, length });
  for (const d of bolts.carriageBolt.diameters) {
    for (const length of bolts.carriageBolt.lengths) put({ id: 'carriageBolt', size: `M${d}`, length });
    for (const id of ['washer', ...Object.keys(NUTS)]) put({ id, size: `M${d}` });
  }
  for (const id of Object.keys(hardware)) put({ id });
  for (const [id, a] of Object.entries(other)) if (a.name) put({ id, unit: a.content_ml ? 'l' : 'pcs' });
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

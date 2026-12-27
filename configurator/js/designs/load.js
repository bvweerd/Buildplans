// Loads the code of one design when somebody asks for it: the page itself knows only list.js. Tools and tests use index.js.
import { LIST, MODULES, NEEDS } from './list.js';

/** @param {string} id @returns {import('./list.js').Entry | undefined} */
export const entryOf = (id) => LIST.find((x) => x.id === id);

const asked = new Set();
/** Lets the browser fetch all modules of a file at once, instead of finding them import by import. @param {string} file */
function preload(file) {
  if (typeof document === 'undefined') return;
  for (const f of NEEDS[file].map((i) => MODULES[i])) {
    if (asked.has(f)) continue;
    asked.add(f);
    const link = document.createElement('link');
    link.rel = 'modulepreload'; link.href = new URL(f, import.meta.url).href;
    document.head.append(link);
  }
}

/** Rejects when the design does not exist or cannot be fetched. @param {string} id @returns {Promise<import('../types').Design>} */
export async function loadDesign(id) {
  const entry = entryOf(id);
  if (!entry) throw new Error(`Unknown design: ${id}`);
  preload(entry.file);
  const module = await import(new URL(entry.file, import.meta.url).href);
  const design = Object.values(module).flat().find((x) => x?.id === id && typeof x.build === 'function');
  if (!design) throw new Error(`${entry.file} has no design ${id}`);
  return design;
}

// Shared helpers of the review tools: load the catalogue, calculate a design, make random but reproducible settings.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load } from 'js-yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);

const { Catalogue } = await imp('configurator/js/core/catalogue.js');
const { calculate, defaultParams } = await imp('configurator/js/calculate.js');
export const { designs } = await imp('configurator/js/designs/index.js');
export { defaultParams, calculate };

const read = (f) => load(fs.readFileSync(path.join(ROOT, 'catalogue', f), 'utf8'));
export const cat = new Catalogue(read('timber_se.yaml'), read('fastening_se.yaml'), read('finish_se.yaml'), read('steel_se.yaml'));

export const search = (id) => {
  const o = designs.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown design: ${id}`);
  return o;
};

/** Calculates a design; returns { messages, model } or { exception }. */
export function runDesign(o, p = {}) {
  const ce = console.error; console.error = () => {};      // calculate logs exceptions itself; they come through the messages
  try {
    const r = calculate(o, p, cat, {});
    return { messages: r.model.messages, model: r.model, r };
  } catch (e) {
    return { exception: e };
  } finally { console.error = ce; }
}

/** Reproducible random generator (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Random settings within the limits of the parameters (the extremes come up more often). */
export function random(o, r) {
  const p = {};
  for (const q of o.parameters) {
    if (q.type === 'number') {
      const x = r(), step = q.step ?? 1;
      const v = x < 0.1 ? q.min : x > 0.9 ? q.max : q.min + Math.round((r() * (q.max - q.min)) / step) * step;
      p[q.id] = Math.min(q.max, Math.max(q.min, v));
    } else if (q.type === 'tick') p[q.id] = r() < 0.5;
    else if (q.options?.length) { const at = q.options[Math.floor(r() * q.options.length)]; p[q.id] = at.value ?? at; }
  }
  return p;
}

/** Codes of technical errors: checks, exceptions and material that is not for sale (see Builder.message). */
const TECHNICAL = new Set(['buildUp.exception', 'material.section', 'material.sheetType', 'material.sheetThickness', 'material.length', 'material.bolt', 'material.sawLength']);
/** Fallback for messages without a code (recognises the text). */
const TECHNICAL_TEXT = /^(Check:|The design could not|Section .* not a standard|Sheet type|.*thickness .* not in the catalogue|.*longer than the longest standard length|No carriage bolt|Piece .* does not fit)/;
/** Check messages that point to an error in the design (not: the design rejects the setting itself). */
export const isVerifyError = (m) => m.type === 'error' && (m.code ? m.code.startsWith('verify.') || TECHNICAL.has(m.code) : TECHNICAL_TEXT.test(m.text));
export const key = (t) => t.replace(/\d+([.,]\d+)?/g, '#').replace(/\(pos #\)/g, '').slice(0, 160);

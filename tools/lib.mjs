// Gedeelde hulpfuncties voor de review-tools: catalogus laden, ontwerp doorrekenen,
// willekeurige (maar reproduceerbare) instellingen maken.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load } from 'js-yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);

const { Catalogue } = await imp('configurator/js/core/catalogue.js');
const { calculate, defaultParams } = await imp('configurator/js/calculate.js');
export const { designs } = await imp('configurator/js/designs/index.js');
export { defaultParams };

const read = (f) => load(fs.readFileSync(path.join(ROOT, 'catalogue', f), 'utf8'));
export const cat = new Catalogue(read('timber_se.yaml'), read('fastening_se.yaml'), read('finish_se.yaml'));

export const search = (id) => {
  const o = designs.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown design: ${id}`);
  return o;
};

/** Rekent een ontwerp door; geeft { meldingen, model } of { exceptie }. */
export function runDesign(o, p = {}) {
  const ce = console.error; console.error = () => {};      // bereken logt excepties zelf; die komen via de meldingen
  try {
    const r = calculate(o, p, cat, {});
    return { messages: r.model.messages, model: r.model, r };
  } catch (e) {
    return { exception: e };
  } finally { console.error = ce; }
}

/** Reproduceerbare toevalsgenerator (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Willekeurige instellingen binnen de grenzen van de parameters (uitersten komen vaker voor). */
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

/** Codes van technische fouten: controle, excepties en niet-koopbaar materiaal (zie Bouwer.melding). */
const TECHNICAL = new Set(['buildUp.exception', 'material.section', 'material.sheetType', 'material.sheetThickness', 'material.length', 'material.bolt', 'material.sawLength']);
/** Terugval voor meldingen zonder code (oude tekstherkenning). */
const TECHNICAL_TEXT = /^(Check:|The design could not|Section .* not a standard|Sheet type|.*thickness .* not in the catalogue|.*longer than the longest standard length|No carriage bolt|Piece .* does not fit)/;
/** Controle-meldingen die op een fout in het ontwerp wijzen (niet: het ontwerp keurt de instelling zelf af). */
export const isVerifyError = (m) => m.type === 'error' && (m.code ? m.code.startsWith('verify.') || TECHNICAL.has(m.code) : TECHNICAL_TEXT.test(m.text));
export const key = (t) => t.replace(/\d+([.,]\d+)?/g, '#').replace(/\(pos #\)/g, '').slice(0, 160);

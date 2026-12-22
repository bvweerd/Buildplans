// Gedeelde hulpfuncties voor de review-tools: catalogus laden, ontwerp doorrekenen,
// willekeurige (maar reproduceerbare) instellingen maken.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load } from 'js-yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);

const { Catalogus } = await imp('configurator/js/kern/catalogus.js');
const { bereken, standaardParams } = await imp('configurator/js/bereken.js');
export const { ontwerpen } = await imp('configurator/js/ontwerpen/index.js');
export { standaardParams };

const lees = (f) => load(fs.readFileSync(path.join(ROOT, 'catalogus', f), 'utf8'));
export const cat = new Catalogus(lees('virke_se.yaml'), lees('bevestiging_se.yaml'), lees('afwerking_se.yaml'));

export const zoek = (id) => {
  const o = ontwerpen.find((x) => x.id === id);
  if (!o) throw new Error(`Onbekend ontwerp: ${id}`);
  return o;
};

/** Rekent een ontwerp door; geeft { meldingen, model } of { exceptie }. */
export function draai(o, p = {}) {
  const ce = console.error; console.error = () => {};      // bereken logt excepties zelf; die komen via de meldingen
  try {
    const r = bereken(o, p, cat, {});
    return { meldingen: r.model.meldingen, model: r.model, r };
  } catch (e) {
    return { exceptie: e };
  } finally { console.error = ce; }
}

/** Reproduceerbare toevalsgenerator (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Willekeurige instellingen binnen de grenzen van de parameters (uitersten komen vaker voor). */
export function willekeurig(o, r) {
  const p = {};
  for (const q of o.parameters) {
    if (q.type === 'getal') {
      const x = r(), stap = q.stap ?? 1;
      const v = x < 0.1 ? q.min : x > 0.9 ? q.max : q.min + Math.round((r() * (q.max - q.min)) / stap) * stap;
      p[q.id] = Math.min(q.max, Math.max(q.min, v));
    } else if (q.type === 'vink') p[q.id] = r() < 0.5;
    else if (q.opties?.length) { const op = q.opties[Math.floor(r() * q.opties.length)]; p[q.id] = op.waarde ?? op; }
  }
  return p;
}

/** Codes van technische fouten: controle, excepties en niet-koopbaar materiaal (zie Bouwer.melding). */
const TECHNISCH = new Set(['opbouw.exceptie', 'materiaal.doorsnede', 'materiaal.plaatsoort', 'materiaal.plaatdikte', 'materiaal.lengte', 'materiaal.bout', 'materiaal.zaaglengte']);
/** Terugval voor meldingen zonder code (oude tekstherkenning). */
const TECHNISCH_TEKST = /^(Controle|Ontwerp kon niet|Doorsnede .* niet standaard|Plaatsoort|.*dikte .* niet in catalogus|.*langer dan de langste standaardlengte|Geen slotbout|Stuk .* past niet)/;
/** Controle-meldingen die op een fout in het ontwerp wijzen (niet: het ontwerp keurt de instelling zelf af). */
export const isControleFout = (m) => m.type === 'fout' && (m.code ? m.code.startsWith('controle.') || TECHNISCH.has(m.code) : TECHNISCH_TEKST.test(m.tekst));
export const sleutel = (t) => t.replace(/\d+([.,]\d+)?/g, '#').replace(/\(pos #\)/g, '').slice(0, 160);

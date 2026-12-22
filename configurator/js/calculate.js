// Koppelt een ontwerp + parameters aan model, lijsten, controle en kosten.
import { Builder, everyShapes } from './core/model.js';
import { limits } from './core/geo.js';
import { makePartsList, makeCutPlan, makeFasteningList, makeFinish, makeCosts, parseStock } from './analysis/lists.js';
import { checkUp, glueSeams } from './analysis/verify.js';
import { doubleUpScrews, hideScrews } from './analysis/corrections.js';
import { weight, checkTipping, checkHinges } from './analysis/stability.js';
import { makeSales } from './analysis/sales.js';

export function defaultParams(design) {
  return Object.fromEntries(design.parameters.map((p) => [p.id, p.defaultValue]));
}

/**
 * @param {import('./types').Design} design
 * @param {Record<string, any>} params   instellingen (ontbrekende krijgen de standaardwaarde)
 * @param {import('./core/catalogue.js').Catalogue} cat
 * @param {object} [options]
 * @param {string} [options.stock]  tekst met eigen reststukken, bv. "45x95 1200, 800"
 * @param {any} [options.sales]   {uurtarief, opslag, slijtage, efficientie} (zie analyse/verkoop.js)
 */
export function calculate(design, params, cat, options = {}) {
  const p = { ...defaultParams(design), ...params };
  const b = new Builder(cat, {
    groups: design.groups(p),
    fixMat: p.fixMat ?? design.fixMat?.(p) ?? 'stainless_a2',
    outside: !!design.outside,
  });
  try {
    design.build(p, b);
  } catch (e) {
    b.message('error', `The design could not be built: ${e.message}`, 'buildUp.exception');
    console.error(e);
  }
  b.closeBuildUp();
  b.doubled = doubleUpScrews(b);                // regel: min. 2 schroeven per kruising bij brede planken (vangnet)
  b.hidden = hideScrews(b);                   // regel: geen schroefkoppen in zichtvlakken
  b.deriveAssemblies();                           // deeltekeningen, na de correcties (met hun schroeven)
  b.glueSeams = glueSeams(b);                          // voor de tekeningen
  const partsList = makePartsList(b.parts);
  const cutPlan = makeCutPlan(partsList, cat, parseStock(options.stock));
  for (const s of cutPlan.sections) for (const pl of s.boards) if (pl.too_long) b.message('error', `Piece ${s.section} does not fit in a length you can buy.`, 'material.sawLength');
  const fastening = makeFasteningList(b.fastening, cat, { glueLine: b.glueLine ?? 0, outside: design.outside, other: b.other });
  const finish = makeFinish(b.parts, cat, p.finish);
  const costs = makeCosts({ cutPlan, fastening, finish });
  const res = { design, params: p, cat, model: b, partsList, cutPlan, fastening, finish, costs, limits: limits(everyShapes(b).filter((d) => !d.hole)) };
  res.weight = weight(b);
  if (b.parts.length) b.infoLine('Weight', `approx. ${Math.round(res.weight)} kg`);
  checkTipping(b, res.weight);
  checkHinges(b);
  res.verify = checkUp(res);
  for (const m of res.verify.messages) b.message(m.type, m.text, m.code);
  res.sales = makeSales(res, options.sales);
  return res;
}

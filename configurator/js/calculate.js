// Connects a design + parameters to model, lists, checks and costs.
import { Builder, everyShapes, isSteel } from './core/model.js';
import { limits } from './core/geo.js';
import { makePartsList, makeCutPlan, makeFasteningList, makeFinish, makeCosts, parseStock } from './analysis/lists.js';
import { verify, glueSeams } from './analysis/verify.js';
import { clearBolts, doubleUpScrews, hideScrews } from './analysis/corrections.js';
import { spreadScrews } from './analysis/spread.js';
import { bracketScrews } from './analysis/bracketScrews.js';
import { weight, checkTipping, checkHinges } from './analysis/stability.js';
import { makeSales } from './analysis/sales.js';

export function defaultParams(design) {
  return Object.fromEntries(design.parameters.map((p) => [p.id, p.defaultValue]));
}

/**
 * Only the model as the design builds it: no corrections, lists or checks. Quick; for pictures and for measuring what a
 * setting changes (app/influence.js).
 * @param {import('./types').Design} design @param {Record<string, any>} params @param {import('./core/catalogue.js').Catalogue} cat
 */
export function buildModel(design, params, cat) {
  const p = { ...defaultParams(design), ...params };
  const b = new Builder(cat, {
    groups: design.groups(p),
    fixMat: p.fixMat ?? design.fixMat?.(p) ?? 'stainless_a2',
    outside: !!design.outside,
  });
  if (p.pulls && p.pulls !== 'steel') b.pulls = p.pulls;
  try {
    design.build(p, b);
  } catch (e) {
    b.message('error', `The design could not be built: ${e.message}`, 'buildUp.exception');
    console.error(e);
  }
  return b;
}

/**
 * @param {import('./types').Design} design
 * @param {Record<string, any>} params   settings (missing ones get the default)
 * @param {import('./core/catalogue.js').Catalogue} cat
 * @param {object} [options]
 * @param {string | (import('./analysis/lists.js').StockBoard | import('./analysis/lists.js').StockSheet)[]} [options.stock]  what is there: a list, or text like "45x95 1200, 800"
 * @param {any} [options.sales]   {hourlyRate, markup, wear, efficiency} (see analysis/sales.js)
 */
export function calculate(design, params, cat, options = {}) {
  const p = { ...defaultParams(design), ...params }, b = buildModel(design, p, cat);
  b.closeAssemblies();
  b.doubled = doubleUpScrews(b);                // rule: at least 2 screws per crossing in wide boards (safety net)
  b.hidden = hideScrews(b);                   // rule: no screw heads in visible faces
  const moved = clearBolts(b);                // rule: no screw runs into a bolt (safety net)
  if (moved) b.moved = moved;
  spreadScrews(b);                            // two joints that want the same spot: one screw a few mm aside
  b.deriveAssemblies();                           // part drawings, after the corrections (with their screws)
  bracketScrews(b);
  b.glueSeams = glueSeams(b);                          // for the drawings
  const partsList = makePartsList(b.parts);
  const cutPlan = makeCutPlan(partsList, cat, typeof options.stock === 'object' ? options.stock : parseStock(options.stock));
  for (const s of cutPlan.sections) for (const pl of s.boards) if (pl.too_long) b.message('error', `Piece ${s.section} does not fit in a length you can buy.`, 'material.sawLength');
  const fastening = makeFasteningList(b.fastening, cat, { glueLine: b.glueLine ?? 0, glueName: b.glueName, outside: b.wetGlue || (design.wetGlue ?? design.outside), other: b.other });
  const finish = makeFinish(b.parts, cat, p.finish, p.steelFinish);
  const costs = makeCosts({ cutPlan, fastening, finish });
  const res = { design, params: p, cat, model: b, partsList, cutPlan, fastening, finish, costs, limits: limits(everyShapes(b).filter((d) => !d.hole)) };
  const steel = b.parts.filter(isSteel).length;
  /** What the material list is called: 'Timber' unless there is steel in it. */
  res.material = !steel ? 'Timber' : steel === b.parts.length ? 'Steel' : 'Timber and steel';
  res.weight = weight(b);
  if (b.parts.length) b.infoLine('Weight', `approx. ${Math.round(res.weight)} kg`);
  checkTipping(b, res.weight);
  checkHinges(b);
  res.verify = verify(res);
  for (const m of res.verify.messages) b.message(m.type, m.text, m.code);
  res.sales = makeSales(res, options.sales);
  return res;
}

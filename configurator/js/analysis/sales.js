// Estimate of working time and suggested price (as a hobby). The times are rules of thumb for one person with a mitre saw,
// cordless drill and sander; adjust them to your own experience.
import { woodParts } from '../core/model.js';


export const DEFAULT_VALUE_SALES = { hourlyRate: 150, markup: 15, wear: 15, efficiency: 100 };

const MIN = {
  setup: 30,          // fetch material, set up, clear up
  markOut: 1.5,     // per part
  squareCut: 1,     // per cut
  mitreCut: 3,    // per cut (setting + test cut)
  ripping: 4,          // per metre of ripping
  bolt: 6,            // drill Ø11, knock in, tighten
  screw: 0.8,       // including pilot holes where needed
  pocket: 1.5,        // drill pocket hole + screw
  glueLine: 1,            // per joint
  sandingPerM2: 15,   // grit 80 + 120, round the edges
  finishingPerM2PerLayer: 8,
  mountingSurcharge: 0.2, // 20 % extra for fitting, squaring, clamping
};

export function estimateHours(res) {
  let m = MIN.setup;
  const lines = [];
  const add = (label, min) => { if (min > 0.5) lines.push({ label, min }); m += min; };
  const parts = woodParts(res.model);
  const cuts = parts.reduce((t, d) => t + (Math.abs(d.angleA) > 0.05 ? 0 : 1) + (Math.abs(d.angleB) > 0.05 ? 0 : 1), 0);
  const bevelled = parts.reduce((t, d) => t + (Math.abs(d.angleA) > 0.05 ? 1 : 0) + (Math.abs(d.angleB) > 0.05 ? 1 : 0), 0);
  add(`Mark out ${parts.length} parts`, parts.length * MIN.markOut);
  add(`Sawing: ${cuts} square + ${bevelled} angled cuts`, cuts * MIN.squareCut + bevelled * MIN.mitreCut);
  const fix = res.model.fastening;
  const nb = fix.filter((b) => b.kind === 'bolt').length;
  const np = fix.filter((b) => b.type === 'skewScrew').length;
  const ns = fix.length - nb - np;
  add(`${nb} bolts`, nb * MIN.bolt);
  add(`${ns} screws`, ns * MIN.screw);
  add(`${np} pocket holes`, np * MIN.pocket);
  add('Gluing', Math.min(res.model.glueLine ?? 0, 40) * MIN.glueLine);
  const ripM = parts.reduce((t, d) => t + (d.rip ? (d.length / 1000) * (d.ripCuts ?? 1) : 0), 0);
  add(`Rip ${ripM.toFixed(1)} m on the table saw`, ripM * MIN.ripping);
  for (const x of res.model.extraTime ?? []) add(x.label, x.min);
  const mounting = (m - MIN.setup) * MIN.mountingSurcharge;
  add('Fitting, clamps, set square', mounting);
  const m2 = res.finish.m2;
  add(`Sanding ${m2.toFixed(1)} m²`, m2 * MIN.sandingPerM2);
  const fin = res.cat.fin.finishes[res.params.finish];
  if (fin && res.params.finish !== 'none') add(`Finish ${fin.layers} coats`, m2 * fin.layers * MIN.finishingPerM2PerLayer);
  lines.unshift({ label: 'Setting up and clearing up', min: MIN.setup });
  return { minutes: m, hours: m / 60, lines };
}

const roundOff = (x, at = 50) => Math.ceil(x / at) * at;

export function makeSales(res, inst = DEFAULT_VALUE_SALES) {
  const i = { ...DEFAULT_VALUE_SALES, ...inst };
  const time = estimateHours(res);
  const hours = time.hours * (100 / Math.max(25, i.efficiency));
  const material = res.costs.total;
  const markup = material * (i.markup / 100);
  const wear = hours * i.wear;
  const labour = hours * i.hourlyRate;
  const costPrice = material + markup + wear;
  return {
    settings: i, time, hours,
    material, markup, wear, labour, costPrice,
    minimum: roundOff(costPrice),
    advice: roundOff(costPrice + labour),
    market: res.design.marketPrice ?? null,
    ...(res.design.preliminary ? { notForSale: true } : {}),
  };
}

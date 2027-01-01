// Stability after building: weight of the furniture and the tipping cases the design gave with b.tilt().
import { volume } from '../core/geo.js';
import { isWood, everyShapes } from '../core/model.js';
import { template } from '../language.js';

/**
 * Weight in kg: timber and sheets as volume × density from the catalogue; cladding with its own weight (shingles, glass,
 * cushions), hardware negligible.
 * @param {import('../core/model.js').Builder} model
 */
export function weight(model) {
  return everyShapes(model).reduce((t, d) => (isWood(d) ? t + volume(d) * 1e-9 * model.cat.density(d.group) : t + (d.kg ?? 0)), 0);
}

/**
 * Checks the tipping cases: G · armWeight ≥ need · P · armLoad. Error below 1, warning below `need` (1.5; 1 when the load is the
 * test load of a standard, which holds its own margin).
 * @param {import('../core/model.js').Builder} model
 * @param {number} kg  weight of the furniture
 */
export function checkTipping(model, kg) {
  for (const k of model.tiltCases ?? []) {
    const G = ((k.kg ?? kg) + (k.extraKg ?? 0)) * 9.81;
    const safety = (G * k.armWeight) / (k.P * k.armLoad), need = k.need ?? 1.5;
    if (safety < 1) model.message('error', template('Tipping risk at {load}: the furniture ({kg} kg) tips over. {advice}',
      { load: k.name, kg: Math.round(k.kg ?? kg), advice: k.advice ?? 'Smaller overhang or legs further out.' }), 'stability.tipping');
    else if (safety < need) model.message('warning', `Tipping: ${k.name} – safety ${safety.toFixed(2)} (desired ≥ ${need}).`, 'stability.tipping');
  }
}

// Hinge screws per leaf (number × Ø × length); design value for withdrawal f_ax,d ≈ 3 N/mm² × d × l (spruce, permanent
// load: f_ax,k ± 10 × k_mod 0.6 / γ_M 1.3 and some reserve for screws close to the end grain).
/** @type {Record<string, { n: number, d: number, l: number, extra: number, Rd?: number }>} */
const HINGE_SCREWS = {
  hinge75: { n: 3, d: 3.5, l: 16, extra: 100 },          // furniture door 21 mm: short screws; 10 kg on the open door
// concealed hinge: with the door open the pull runs along the side panel, so the two screws of the mounting plate work in shear:
  // thin plate, 0.4 · f_h (24 N/mm²) · 17 · 4 = 650 N, × 0.9 / 1.3 (someone leaning on it: short) = 450 N each
  cupHinge: { n: 2, d: 4, l: 17, extra: 100, Rd: 900 },
  windowHinge: { n: 3, d: 4, l: 30, extra: 0 },          // window: own weight only
  exteriorHinge: { n: 4, d: 4, l: 40, extra: 400 },           // building door: EN 1192 class 1, 40 kg at the free corner
  teeHinge: { n: 4, d: 5, l: 40, extra: 400 },
};
const FAX = 3;

/**
 * Sagging of doors and windows (hinges with a vertical axis): the leaf hangs on the top hinge, which is pulled outwards with
 * H = G · e / a (e = distance from centre of gravity to hinge axis, a = distance between the highest and lowest hinge);
 * the bottom one pushes. A load is added at the free corner (building door 40 kg, EN 1192 class 1: someone hangs on the
 * open door; furniture door 10 kg; window none). Checked against withdrawal of the screws of the top hinge.
 * The leaf = the assembly in which the hinges were set (door, window).
 * @param {import('../core/model.js').Builder} model
 */
export function checkHinges(model) {
  const groups = new Map();
  for (const s of model.hardwareItems ?? []) {
    if (!s.hingeAxis || Math.abs(s.hingeAxis[2]) < 0.95 || !HINGE_SCREWS[s.id]) continue;
    const asm = s.leafId ?? s.part.assembly?.at(-1);   // leafId: assembly of the leaf when the hinge was set outside it
    if (asm == null) continue;
    (groups.get(s.group) ?? groups.set(s.group, { asm, list: [] }).get(s.group)).list.push(s);
  }
  const out = [];
  for (const { asm, list } of groups.values()) {
    if (list.length < 2) continue;
    const shapes = everyShapes(model).filter((d) => d.assembly?.includes(asm) && !d.hardware);
    let m = 0, mx = 0, my = 0, xmax = 0;
    const pin = list[0].pin;
    const distance = (p) => { const v = [p[0] - pin[0], p[1] - pin[1]]; return Math.hypot(v[0], v[1]); };
    for (const d of shapes) {
      const kg = isWood(d) ? volume(d) * 1e-9 * model.cat.density(d.group) : d.kg ?? 0;
      const pts = [...d.lower, ...d.upper], c = [0, 1].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length);
      m += kg; mx += kg * c[0]; my += kg * c[1];
      for (const p of pts) xmax = Math.max(xmax, distance(p));
    }
    if (!(m > 0)) continue;
    const e = distance([mx / m, my / m, 0]), zs = list.map((s) => s.pos[2]), a = Math.max(...zs) - Math.min(...zs);
    if (a < 50) continue;
    const door = list[0].id !== 'windowHinge';
    const sch = HINGE_SCREWS[list[0].id], extra = sch.extra, Rd = sch.Rd ?? sch.n * FAX * sch.d * sch.l;
    const H = (1.35 * m * 9.81 * e + 1.5 * extra * xmax) / a;
    const name = model.buildGroups?.find((g) => g.id === asm)?.name ?? (door ? 'door' : 'window');
    const r = { name, kg: m, e, a, wide: xmax, extra, H, Rd, screws: `${sch.n} × ${sch.d} × ${sch.l}`, door, ok: H <= Rd };
    out.push(r);
    const text = `${door ? 'Door' : 'Window'} (${Math.round(m)} kg, ${Math.round(xmax)} wide, hinges ${Math.round(a)} apart)`;
    if (H > Rd) model.message('error', `Sagging: ${text} pulls with ${Math.round(H)} N on the top hinge, the screws (${sch.n} × ${sch.d} × ${sch.l}) hold ${Math.round(Rd)} N. Choose narrower doors (more columns or bays), put the hinges further apart or use heavier hinges.`, 'strength.hinge');
    else if (H > 0.8 * Rd) model.message('warning', `Sagging: ${text} loads the top hinge to ${Math.round((100 * H) / Rd)} % – use the longest screws that fit the hinge.`, 'strength.hinge');
  }
  if (out.length) model.hingeCheck = out;
}

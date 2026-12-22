// Stabiliteit na de opbouw: gewicht van het meubel en de kantelgevallen die het ontwerp met b.kantel() opgaf.
import { volume } from '../core/geo.js';
import { isWood, everyShapes } from '../core/model.js';

/**
 * Gewicht in kg: hout en plaat als volume × dichtheid uit de catalogus; bekleding met haar eigen gewicht (shingles,
 * glas, kussens), ijzerwaren verwaarloosbaar.
 * @param {import('../core/model.js').Builder} model
 */
export function weight(model) {
  return everyShapes(model).reduce((t, d) => (isWood(d) ? t + volume(d) * 1e-9 * model.cat.density(d.group) : t + (d.kg ?? 0)), 0);
}

/**
 * Kantelgevallen toetsen: G · armGewicht ≥ 1,5 · P · armLast. Meldt een fout onder 1 en een waarschuwing onder 1,5.
 * @param {import('../core/model.js').Builder} model
 * @param {number} kg  gewicht van het meubel
 */
export function checkTipping(model, kg) {
  for (const k of model.tiltCases ?? []) {
    const G = (kg + (k.extraKg ?? 0)) * 9.81;
    const safety = (G * k.armWeight) / (k.P * k.armLoad);
    if (safety < 1) model.message('error', `Tipping risk at ${k.name}: the furniture (${Math.round(kg)} kg) tips over. ${k.advice ?? 'Smaller overhang or legs further out.'}`, 'stability.tipping');
    else if (safety < 1.5) model.message('warning', `Tipping: ${k.name} – safety ${safety.toFixed(2)} (desired ≥ 1.5).`, 'stability.tipping');
  }
}

// Scharnierschroeven per blad (aantal × Ø × lengte); rekenwaarde uittrekken f_ax,d ≈ 3 N/mm² × d × l (vuren,
// permanente last: f_ax,k ± 10 × k_mod 0,6 / γ_M 1,3 en wat reserve voor schroeven dicht bij de kopse kant).
const HINGE_SCREWS = {
  hinge75: { n: 3, d: 3.5, l: 16, extra: 100 },          // meubeldeur 21 mm: korte schroefjes; 10 kg aan de open deur
  windowHinge: { n: 3, d: 4, l: 30, extra: 0 },          // raam: alleen eigen gewicht
  exteriorHinge: { n: 4, d: 4, l: 40, extra: 400 },           // gebouwdeur: EN 1192 klasse 1, 40 kg aan de vrije hoek
  teeHinge: { n: 4, d: 5, l: 40, extra: 400 },
};
const FAX = 3;

/**
 * Uitzakken van deuren en ramen (scharnieren met een verticale draaias): het blad hangt aan het bovenste scharnier,
 * dat naar buiten getrokken wordt met H = G · e / a (e = afstand zwaartepunt–draaias, a = afstand tussen het hoogste en
 * het laagste scharnier); het onderste drukt. Aan de vrije hoek komt er een last bij (gebouwdeur 40 kg, EN 1192
 * klasse 1: iemand hangt aan de open deur; meubeldeur 10 kg; raam niets). Getoetst tegen het uittrekken van de schroeven van het bovenste scharnier.
 * Het blad = de samenstelling waarin de scharnieren gezet zijn (deur, raam).
 * @param {import('../core/model.js').Builder} model
 */
export function checkHinges(model) {
  const groups = new Map();
  for (const s of model.hardwareItems ?? []) {
    if (!s.hingeAxis || Math.abs(s.hingeAxis[2]) < 0.95 || !HINGE_SCREWS[s.id]) continue;
    const asm = s.leafId ?? s.part.assembly?.at(-1);   // blad: samenstelling van het blad als het scharnier erbuiten gezet is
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
    const sch = HINGE_SCREWS[list[0].id], extra = sch.extra, Rd = sch.n * FAX * sch.d * sch.l;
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

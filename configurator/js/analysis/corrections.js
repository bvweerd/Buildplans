// Correcties op het model na de opbouw (muteren het model; draaien vóór de controle):
//  - verdubbelSchroeven: regel 6 (min. 2 schroeven per kruising bij planken ≥ 70 mm) als vangnet;
//  - verbergSchroeven: geen schroefkoppen in zichtvlakken (omdraaien, klos of pocket hole).

import { dot, sub, add, mul, cross, norm, len, inside, protrusion, spaceIndex } from '../core/geo.js';
import { woodParts } from '../core/model.js';

/**
 * Regel 6 automatisch toepassen: elke kruising waar een plank ≥ 70 mm breed met maar
 * één schroef vastzit, krijgt een tweede schroef ernaast – dwars over de plank
 * (± 22 % van de breedte), of anders in de lengte (± 35 mm) – als beide schroeven
 * met kop en punt goed in hout vallen. Pocket-schroeven en bouten blijven ongemoeid.
 */
export function doubleUpScrews(model) {
  const parts = woodParts(model), idx = spaceIndex(parts);   // index: zelfde uitkomst, sneller
  const ok = (f, pos, head, recv) => {
    const p1 = add(pos, mul(f.dir, 1)), pE = add(pos, mul(f.dir, f.L - 1));
    if (!inside(head, p1) || !inside(recv, pE)) return false;
    // zijwaarts min. 4 mm van elke rand (geen schroef op een naad tussen twee delen)
    for (const o of [head.U, head.V]) for (const s of [4, -4]) if (!inside(head, add(p1, mul(o, s))) || !inside(recv, add(pE, mul(o, s)))) return false;
    // niet door een derde onderdeel heen
    for (let k = 2; k < f.L - 1; k += 3) { const p = add(pos, mul(f.dir, k)); if (idx.candidates(p, -0.5).some((x) => x !== head && x !== recv && inside(x, p, -0.5))) return false; }
    // geen 2 schroeven op dezelfde plek en niet in een boorgat (oogbout, doorvoer)
    if (model.fastening.some((g) => g !== f && len(sub(g.pos, pos)) < 12)) return false;
    return !(model.holes ?? []).some((g) => { const q = sub(pos, g.pos), a = dot(q, g.dir), r = len(sub(q, mul(g.dir, a))); return a > -f.L && a < g.L + f.L && r < g.d / 2 + 6; });
  };
  const groups = new Map();
  const info = [];
  for (const f of model.fastening) {
    if (f.kind !== 'screw' || f.type === 'skewScrew' || /hinge/i.test(f.label)) continue;   // scharnierpen: bewust één
    const head = idx.at(add(f.pos, mul(f.dir, 1)));
    const recv = head && idx.at(add(f.pos, mul(f.dir, f.L - 1)), 0.6, head);
    if (!head || !recv || Math.abs(dot(f.dir, head.n)) < 0.9) continue;
    if (head.kind !== 'beam' || head.glued || head.works || head.t > 45 || (head.rip ?? head.w) < 70) continue;
    const k = `${parts.indexOf(head)}|${parts.indexOf(recv)}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(f);
    info.push([f, head, recv]);
  }
  let added = 0;
  for (const list of groups.values()) {
    if (list.length !== 1) continue;
    const f = list[0];
    const [, head, recv] = info.find((x) => x[0] === f);
    const w = head.rip ?? head.w;
    const candidates = [];
    for (const fr of [0.22, 0.18, 0.28]) candidates.push([mul(head.V, -fr * w), mul(head.V, fr * w)]);
    for (const d of [35, 25, 50]) candidates.push([mul(head.U, -d), mul(head.U, d)]);
    for (const d of [30, 45]) candidates.push([[0, 0, 0], mul(head.V, d)], [[0, 0, 0], mul(head.V, -d)], [[0, 0, 0], mul(head.U, d)], [[0, 0, 0], mul(head.U, -d)]);
    // krappe contactvlakken (paal 45×45, regel 43 hoog): dichter bij elkaar en diagonaal, min. 4·d uit elkaar
    for (const d of [20, 15, 12]) candidates.push([mul(head.U, -d), mul(head.U, d)], [mul(head.V, -d), mul(head.V, d)]);
    for (const d of [10, 8]) candidates.push([add(mul(head.U, -d), mul(head.V, -d)), add(mul(head.U, d), mul(head.V, d))], [add(mul(head.U, -d), mul(head.V, d)), add(mul(head.U, d), mul(head.V, -d))]);
    for (const d of [20, 15]) candidates.push([[0, 0, 0], mul(head.U, d)], [[0, 0, 0], mul(head.U, -d)], [[0, 0, 0], mul(head.V, d)], [[0, 0, 0], mul(head.V, -d)]);
    for (const [a, c2] of candidates) {
      const pa = add(f.pos, a), pc = add(f.pos, c2);
      if (!ok(f, pa, head, recv) || !ok(f, pc, head, recv) || len(sub(pa, pc)) < 4 * (f.d ?? 5)) continue;
      f.pos = pa;
      const copyOf = { ...f, pos: pc, doubled: true };
      model.fastening.push(copyOf);
      added++;
      break;
    }
  }
  return added;
}

/**
 * Geen schroefkoppen in zichtvlakken (bovenkant blad/zitting/deksel/legplank,
 * voorkant rugleuning, buitenkant zijpanelen). Zo'n schroef wordt vervangen door:
 *  1. dezelfde verbinding van de andere kant: door de regel heen in de plank
 *     (punt blijft 6 mm onder het zichtvlak), of – als dat niet kan –
 *  2. een klos (45×45) tegen de regel onder de plank: klos aan de regel geschroefd,
 *     plank van onderaf door de klos vastgezet.
 */
export function hideScrews(model) {
  const inPart = (d, p) => inside(d, p, -0.3);
  const depth = (d, p0, dir) => { let k = 0; while (k < 400 && inPart(d, add(p0, mul(dir, k + 0.5)))) k += 0.5; return k; };
  const upToDate = () => woodParts(model);
  const free = (p, ...except) => !upToDate().some((x) => !except.includes(x) && inside(x, p, -0.5));
  // 1. schroeven met de kop in een zichtvlak, gegroepeerd per kruising (plank + regel)
  const groups = new Map();
  const parts = upToDate(), idx = spaceIndex(parts);         // het model verandert pas na deze lus
  for (const f of model.fastening) {
    if (f.kind !== 'screw' || f.type === 'skewScrew' || f.hidden) continue;
    const head = idx.at(add(f.pos, mul(f.dir, 1)));
    if (!head || head.kind !== 'beam' || !head.visible) continue;
    const headFront = mul(f.dir, -1);
    if (head.visible !== 'front' && headFront[2] < 0.7) continue;   // 'boven': alleen schroeven van bovenaf
    if (Math.abs(dot(f.dir, head.n)) < 0.9) continue;
    const headT = depth(head, add(f.pos, mul(f.dir, 0.5)), f.dir) + 0.5;
    const C = add(f.pos, mul(f.dir, headT));
    const recv = idx.candidates(add(C, mul(f.dir, 2))).find((x) => x !== head && inside(x, add(C, mul(f.dir, 2))) && !inside(x, add(C, mul(f.dir, -2))));   // echt eronder, niet een buurplank
    if (!recv) continue;
    const k = `${parts.indexOf(head)}|${parts.indexOf(recv)}`;
    if (!groups.has(k)) groups.set(k, { head, recv, headT, list: [] });
    groups.get(k).list.push({ f, C });
  }
  const away = new Set(), fresh = [];
  let flipped = 0, cleats = 0, pockets = 0;
  const cleatSize = ['45x45', '45x70', '34x70', '21x69', '21x43'].find((m) => model.cat.searchSection?.(m, model.groups)) ?? '45x45';
  const { t: kt, w: kw } = (() => { const [a1, b1] = cleatSize.split('x').map(Number); return { t: a1, w: b1 }; })();
  for (const { head, recv, headT, list } of groups.values()) {
    const f0 = list[0].f, dir = f0.dir, headFront = mul(dir, -1);
    const insertion = Math.max(10, Math.min(headT - 6, 30));
    // a. omdraaien: elke schroef door de regel heen (van onderaf / van achteren)
    const plans = list.map(({ f, C }) => {
      const T = depth(recv, add(C, mul(dir, 0.5)), dir) + 0.5;
      const E = add(C, mul(dir, T));
      const pad = Array.from({ length: Math.ceil(T / 4) }, (_, i) => add(C, mul(dir, (i + 0.5) * 4)));
      const ok = T >= 15 && pad.every((p) => free(p, recv)) && free(add(E, mul(dir, 3))) && T + insertion <= 160 && inside(head, add(C, mul(headFront, insertion - 1)));
      // kies een schroef die echt in de zichtplank grijpt (≥ 8 mm) maar er niet doorheen komt (≥ 6 mm eronder)
      const types = [...(['woodScrew', 'deckScrew'].includes(f.type) ? [f.type] : []), 'structuralScrew5', 'structuralScrew6'];
      let choice = null;
      const gMin = Math.min(insertion, 15), gMax = headT - 6;
      for (const ty of types) { const l = (model.cat.fix.screws[ty]?.lengths ?? []).find((x) => x >= T + gMin && x <= T + gMax); if (l) { choice = { ty, l, cb: 0 }; break; } }
      // past geen lengte precies: kop verzinken (verzinkgat van onderaf), zodat de punt toch goed in de plank grijpt
      if (!choice) for (const ty of types) {
        const l = [...(model.cat.fix.screws[ty]?.lengths ?? [])].reverse().find((x) => x <= T + gMax && x >= T + gMin - Math.min(40, T / 2));
        if (l) { choice = { ty, l, cb: Math.max(0, T + Math.min(gMax, Math.max(gMin, 15)) - l) }; break; }
      }
      const P = choice ? add(E, mul(headFront, choice.cb)) : E, Tb = T - (choice?.cb ?? 0);
      return { ok: ok && !!choice, s: choice && { pos: P, dir: headFront, through: Tb, receive: headT, insertion: choice.l - Tb, type: choice.ty, label: `${f.label} – from below${choice.cb ? ` (head ${Math.round(choice.cb)} mm countersunk, hole Ø10)` : ''} (invisible)`, source: f } };
    });
    for (const { f } of list) away.add(f);
    if (plans.every((p) => p.ok)) { for (const p of plans) fresh.push(p.s); flipped += plans.length; continue; }
    // b. één klos naast de regel, onder de plank, over alle schroeven van deze kruising
    const U = Math.abs(dot(recv.U, dir)) < 0.9 ? recv.U : recv.V;
    const e = norm(cross(dir, U));
    const proj = list.map(({ C }) => dot(C, U));
    const Cm = list[0].C, u0 = Math.min(...proj) - dot(Cm, U), u1 = Math.max(...proj) - dot(Cm, U);
    const Lk = Math.max(70, u1 - u0 + 50), um = (u0 + u1) / 2;
    let succeeded = false;
    // eerst de kant naar het midden van het meubel proberen (klos uit het zicht, niet onder een overstek)
    const mid = (() => { const ds = upToDate(); const m = [0, 0, 0]; for (const d of ds) for (let i = 0; i < 3; i++) m[i] += d.origin[i] / ds.length; return m; })();
    const sides = dot(sub(mid, list[0].C), e) >= 0 ? [1, -1] : [-1, 1];
    for (const s of sides) {
      const es = mul(e, s);
      const w1 = depth(recv, add(Cm, mul(dir, 5)), es);
      const S = add(add(Cm, mul(es, w1)), mul(U, um));      // midden van de klos op het zijvlak van de regel, in het contactvlak
      const corners = [add(S, mul(U, -Lk / 2)), add(add(S, mul(U, -Lk / 2)), mul(es, kw)), add(add(S, mul(U, Lk / 2)), mul(es, kw)), add(S, mul(U, Lk / 2))];
      if (!inside(head, add(add(S, mul(es, kw / 2)), mul(dir, -2)))) continue;   // de plank moet boven de klos liggen
      let k;
      try { k = model.part({ name: 'Block (invisible fixing)', section: cleatSize, poly: corners, n: dir, as: U, length: Lk, remark: 'glue and screw to the rail; screw the board from below' }); } catch { continue; }
      // botst de klos ergens mee? dan weer weghalen en de andere kant proberen
      if (upToDate().some((x) => x !== k && protrusion(x, k) > 0.6)) { model.removeItem(k); continue; }
      // klos–regel: twee schroeven waarvan de punt in de regel eindigt (de regel kan korter zijn dan de klos)
      const kPos = (d2) => add(add(add(S, mul(es, kw)), mul(U, d2)), mul(dir, kt / 2));
      const hit = (d2) => inside(recv, add(kPos(d2), mul(es, -(kw + Math.min(30, w1) - 1))));
      const candidate = [-20, 20, -10, 10, 0, -30, 30].filter((d2) => Math.abs(d2) <= Lk / 2 - 12 && hit(d2));
      const d2s = candidate.length >= 2 ? [candidate[0], candidate.find((x) => Math.abs(x - candidate[0]) >= 16) ?? null] : [];
      if (d2s.length < 2 || d2s[1] == null) { model.removeItem(k); continue; }
      for (const d2 of d2s) fresh.push({ pos: kPos(d2), dir: mul(es, -1), through: kw, receive: w1 * 2, insertion: Math.min(30, w1), type: 'structuralScrew5', label: 'block–rail (+ glue)' });
      for (const { f, C } of list) fresh.push({ pos: add(add(C, mul(es, w1 + kw / 2 - dot(sub(C, Cm), es))), mul(dir, kt)), dir: headFront, through: kt, receive: headT, insertion, type: kt + insertion <= 60 ? 'woodScrew' : 'structuralScrew5', label: `${f.label} – through block (invisible)`, source: f });
      cleats++; succeeded = true; break;
    }
    if (succeeded) continue;
    // c. laatste redmiddel: pocket holes vanuit de regel
    for (const { f, C } of list) { const ins = Math.max(9, Math.min(headT - 6, 20)), dr = Math.max(15, 25 - ins); fresh.push({ pos: add(C, mul(dir, dr)), dir: headFront, through: dr, receive: headT, insertion: ins, type: 'skewScrew', label: `${f.label} – pocket hole (invisible)`, source: f }); }
    pockets += list.length;
  }
  if (!away.size) return { flipped, cleats, pockets };
  model.fastening = model.fastening.filter((g) => !away.has(g));
  for (const n of fresh) {
    const front = model.fastening.length;
    model.screw(n);
    const g = model.fastening[front]; if (!g) continue;
    g.hidden = true;
    if (n.source?.assembly) g.assembly = n.source.assembly;   // ook op de deeltekening
  }
  if (cleats) model.message('info', `Invisible fixing: ${cleats} block(s) (${cleatSize.replace('x', '×')}) under visible faces where screws could not go through the rail.`, 'correction.cleats');
  return { flipped, cleats, pockets };
}

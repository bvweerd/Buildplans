import { MAXL, kskr } from '../../blocks/beam.js';
import { greenhouseDoor } from '../../blocks/door.js';
import { WIND_QP } from '../../blocks/parameters.js';
import { inside, norm, spaceIndex } from '../../core/geo.js';
import { BX, LAT, PC_B, ZC, normFrom } from './structure.js';
import { RG, nl } from './helpers.js';

// kopgevels: voetregel, stijlen, deurposten, bovendorpel, deur, gevelbekleding
// maten van deur, luik en gevelstijlen (gedeeld door beide kopgevels en de info)
export function facadeSizes(b, p, k) {
  const { V, purlinY, supportFacade, yL, yR, ym } = k;
  const doorTop = p.doorWidth, dl = Math.round(ym - (doorTop + 4) / 2), dr = dl + doorTop + 4;
  const z0d = 80;
  // de deur moet onder de boog (en de gordingen) passen: bovendorpel 70 + 30 vrij
  const freeUpper = (y) => {
    let z = V.zInside(y);
    for (const g of purlinY) if (y >= g.y0 - 1 && y <= g.y1 + 1) z = Math.min(z, g.kink[1]);
    return z;
  };
  // deurblad zo hoog als onder de boog past, hooguit 1850 (daarboven een luik)
  const maxH = Math.floor(Math.min(freeUpper(dl - 140), freeUpper(dr + 140)) - 100 - z0d - 3);
  if (maxH < 1600) b.message('error', `The door does not fit under the arch: at most ${maxH} mm high at ${doorTop} mm wide. Make the tunnel wider or the door narrower.`);
  const doorH = Math.max(1200, Math.min(1850, maxH));
  const z1d = z0d + doorH, zo = z1d + 3;                // onderkant bovendorpel
  // luik boven de deur: kopregel 45 × 45 tegen de boog (of gording), luik tussen bovendorpel en kopregel
  let zTop = Infinity;
  // (ook boven de deurposten: de kopregel wordt door de posten geschroefd, ook als die onder een gording ingekeept zijn)
  for (let y = dl - 70; y <= dr + 70; y += 10) zTop = Math.min(zTop, freeUpper(y));
  const zK0 = Math.floor(zTop - 2 - 45), hatchH = zK0 - (zo + 70) - 4;
  const hatch = hatchH >= 200;                             // luik boven de deur als er ruimte is
  // stijlafstand: gevelstijl 45 × 70 (45 in de windrichting) op wind; deurposten dubbel
  const NB = normFrom(p), qp = (WIND_QP[p.wind] ?? 0.55) * NB.w, Hst = V.zInside(dl - 140) - 70;
  // zelfde rekenregel als b.buiging: puntlast-equivalent 0,625·q·L in het midden, factor 1,5 en L/200
  // gevelstijlen: 45 × 70 plat in de gevel of 45 × 95 op zijn kant (95 diep, naar binnen)
  const stileP = (a) => 0.625 * ((qp * NB.kfi * 0.85 * a) / 1000) * Hst;   // KFI op γ via de last
  const stileOk = (a, t, w) => (1.5 * stileP(a) * Hst) / 4 / ((w * t * t) / 6) <= 12 && (stileP(a) * Hst ** 3) / (48 * 9000 * ((w * t ** 3) / 12)) <= Hst / 200;
  const distance = (t, w) => { let a = 600; while (a > 300 && !stileOk(a, t, w)) a -= 25; return a; };
  const sp70 = distance(45, 70), sp95 = distance(95, 45);
  // de lichtste oplossing (hout per meter gevel), en 45 × 70 alleen als die het haalt
  const deep = !stileOk(sp70, 45, 70) || (95 * 45) / sp95 < (70 * 45) / sp70;
  const sp = deep ? sp95 : sp70;
  const SW = deep ? 45 : 70;                           // breedte van een gewone gevelstijl in het gevelvlak
  const stileUpper = (y0, y1) => {
    // bovenkant: onder een gording (evenwijdig aan de gording) of tegen het binnenvlak van de boog
    for (const g of purlinY) if (y1 > g.y0 + 0.5 && y0 < g.y1 - 0.5) {      // (deels) onder een gording: onder de gording door
      // de bovenkant volgt het onderste vlak van de gording boven de stijl (ligt de knik erboven: het vlak dat het
      // grootste deel bedekt; het andere ligt dan hoger), en blijft onder de boog
      const o0 = Math.max(y0, g.y0), o1 = Math.min(y1, g.y1), [vl, vr] = g.surfaces;
      const v = g.kink[0] <= o0 + 0.5 ? vr : g.kink[0] >= o1 - 0.5 ? vl : g.kink[0] - o0 > o1 - g.kink[0] ? vl : vr;
      const z = (y) => Math.min(v(y), V.zInside(y));
      return [z(y0), z(y1), true, g, z];
    }
    return [V.zInside(y0), V.zInside(y1), false];
  };
  // schuif een stijl opzij als hij half onder een gording valt
  const freeOnesY = (y) => {
    for (let k = 0; k < 40; k++) {
      const g = purlinY.find((q) => y + SW > q.y0 + 0.5 && y < q.y1 - 0.5 && !(y >= q.y0 - 0.5 && y + SW <= q.y1 + 0.5));
      if (!g) return y;
      y = y + SW / 2 < (g.y0 + g.y1) / 2 ? g.y0 - SW - 1 : g.y1 + 1;
    }
    return y;
  };
  // gevelplaten (kanaalplaat): één plaat van PC_B gecentreerd boven de deur, aan weerskanten een strook tot de boog;
  // onder elke verticale naad (H-profiel) een gevelstijl 45 × 70, naast een steunrijpaal tegen de ligger aan geschoven
  const seamStiles = [];
  if (p.cladding === 'pc') for (const d of [-1, 1]) {
    const seamG = ym + (d * (PC_B + 10)) / 2;
    let y0 = seamG - 35;
    for (const yc of supportFacade) if (y0 < yc + 92.5 && y0 + 70 > yc - 92.5) y0 = d > 0 ? yc - 92.5 - 70 : yc + 92.5;
    const freeDoor = d > 0 ? y0 > dr + 140 + 50 : y0 + 70 < dl - 140 - 50, freeFoot = d > 0 ? y0 + 70 < yR - 100 : y0 > yL + 100;
    if (freeDoor && freeFoot && y0 <= seamG - 15 && y0 + 70 >= seamG + 15) seamStiles.push(y0);
  }
  // klemlatten voor de gevelfolie: de folie tussen het hout en een lat (zoals de booglatten gerept, tl × 45) geklemd en
  // om de ± 300 mm geschroefd – zo zet je folie op een houten kader vast (First Tunnels: "trap the cover between
  // battens"). Op de eindboog ligt de lat op de buitenkant en buigt hij plat over de bocht, net als de booglatten (op de
  // gevelkant zou hij op zijn kant moeten buigen: dat kan niet); dak- en gevelfolie zitten er samen onder.
  return { Hst, NB, SW, doorTop, doorH, deep, dl, dr, hatch, hatchH, seamStiles, qp, sp, stileUpper, stileP, freeOnesY, z0d, z1d, zK0, zo };
}

// klemlatten voor de gevelfolie
function clampLaths(b, p, tl) {
  const film = p.cladding === 'film', KL = { role: 'clampLath', section: LAT, rip: tl, ripCuts: 1 }, KSCH = 300;
  /** Plekken voor de schroeven van een klemlat (a..c langs de lat): om de ± KSCH, elk verschoven tot de punt helemaal in
   *  hout zit (op de eindboog: buitenlat of klosje, niet in een gat). */
  const clampSpots = (a, c, point, dir, through) => {
    const idx = spaceIndex(b.parts), us = [];
    if (c - a < 160) us.push((a + c) / 2);
    else { const n = Math.ceil((c - a - 80) / KSCH) + 1; for (let i = 0; i < n; i++) us.push(a + 40 + ((c - a - 80) * i) / (n - 1)); }
    const wood = (pt) => idx.candidates(pt, 0).some((x) => x.role !== 'clampLath' && inside(x, pt, 0));
    const good = (pos) => [2, 6, 10, 14, 18].every((k) => wood(pos.map((v, i) => v + dir[i] * (through + k))));
    const out = [];
    for (const u of us) {
      let best = null;
      for (let d = 0; d <= Math.max(60, (c - a) / 2) && best === null; d += 5) for (const e of d ? [d, -d] : [0]) if (best === null && u + e >= a + 10 && u + e <= c - 10 && good(point(u + e))) best = u + e;
      if (best !== null && !out.some((v) => Math.abs(v - best) < 60)) out.push(best);
    }
    return out;
  };
  /** Rechte klemlat (as-parallel) in een vlak x = x1 (op de folie), tl dik naar buiten (nx); schroeven naar binnen.
   *  Vindt een kort stuk geen hout voor een schroef, dan vervalt het (de lat op de eindboog klemt daar al). */
  const clampLat = (name, x1, nx, y0, y1, z0, z1, receive = 45) => {
    if (y1 - y0 < 30 || z1 - z0 < 30) return;
    const x2 = x1 + nx * tl, screenDoor = y1 - y0 > z1 - z0, dir = [-nx, 0, 0];
    const point = (u) => (screenDoor ? [x2, u, (z0 + z1) / 2] : [x2, (y0 + y1) / 2, u]);
    const us = clampSpots(screenDoor ? y0 : z0, screenDoor ? y1 : z1, point, dir, tl + 1);
    if (!us.length) return;
    b.block({ name, ...KL, min: [Math.min(x1, x2), y0, z0], max: [Math.max(x1, x2), y1, z1], remark: `lath ${tl} × 45 (ripped), over the film, screwed every ± ${KSCH} mm` });
    for (const u of us) b.screw({ pos: point(u), dir, through: tl + 1, receive, insertion: 20, type: 'woodScrew', label: 'clamping batten–frame (film)' });
  };
  return { film, clampLat, KL, KSCH };
}

// kopgevels: voetregel, stijlen, deurposten, bovendorpel, luik, deur, gevelbekleding en klemlatten
export function endWalls(b, p, k) {
  const { L } = k, kl = clampLaths(b, p, k.tl);
  const facades = [{ xg: 0, nx: -1, name: 'Front end gable' }, { xg: L - BX, nx: 1, name: 'Rear end gable' }];
  for (const g of facades) {
    const { xg } = g, xm = xg + BX / 2, xOutside = g.nx < 0 ? 0 : L;
    const gv = { g, xg, xm, xOutside };
    facadeFrame(b, k, gv);
    facadeDoorAndHatch(b, k, gv, kl);
    facadeCladding(b, k, gv, kl);
  }
}

// regelwerk van één kopgevel: voetregel, stijlen, deurposten, bovendorpel (of kopregel voor het luik)
function facadeFrame(b, k, { g, xg, xm }) {
  const { SW, V, deep, dl, dr, h, hatch, seamStiles, atF, sp, supportFacade, stileUpper, freeOnesY, yL, yR, ym, zK0, zo } = k;
  b.begin(g.name, `bottom rail and studs ${deep ? '45 × 95 on edge' : '45 × 70'} in the plane of the end arch, double door posts 45 × 70, head jamb; studs every ≤ ${sp} mm`);
  // voetregel; langer dan een standaardlengte: twee stukken met de naad onder de binnenste deurpost links
  const seam = yR - yL > MAXL ? dl - 35 : null;
  // bij een paal van de steunrij in de gevel: de voetregel sluit aan beide kanten op de paal aan
  const limits = [yL, ...(seam ? [seam, seam] : []), ...supportFacade.flatMap((yc) => [yc - 47.5, yc + 47.5]), yR].sort((a, c) => a - c);
  const vrPieces = []; for (let i = 0; i < limits.length; i += 2) vrPieces.push([limits[i], limits[i + 1]]);
  for (const [a, c] of vrPieces) b.block({ name: 'End gable sole plate', section: RG, min: [xg, a, 0], max: [xg + BX, c, 70], remark: `on edge between the arch feet, anchored to the foundation${seam ? '; seam under the door post' : ''}` });
  for (const [y, d] of [[yL + 40, -1], [yR - 40, 1]]) b.screw({ pair: true, pos: [xm, y, 70], dir: norm([0, d * 0.8, -0.6]), through: 50, receive: h, insertion: 40, type: 'structuralScrew5', label: 'sole plate–arch foot (angled)' });
  for (const y of [dl - 70, dr + 70]) b.hardware({ id: 'footingAnchor40', pos: [xg + (g.nx < 0 ? BX : 0), y, 20], n: [-g.nx, 0, 0], as: [0, 1, 0], size: [90, 40, 2.5], label: `anchor bottom rail on ${atF}`, explanation: 'angle anchor on the inside of the bottom rail under the door post: 4 anchor screws 5 × 35, 1 concrete screw 10 × 80 in the footing' });
  // stijlen: vaste deurposten (dubbel) en daartussen gelijkmatig tot de boogvoet
  const fixed = [dl - 140, dl - 70, dr, dr + 70];
  const ys = [];
  const fill = (a, c) => { const n = Math.ceil((c - a) / sp - 1e-9); for (let q = 1; q < n; q++) ys.push(freeOnesY(a + (q * (c - a)) / n - SW / 2)); };
  // tussen boogvoet en deurposten; de paal van de steunrij (met de ligger ernaast, 185 breed) en de naadstijlen
  // (onder de verticale naden van de gevelplaten) tellen als stijl
  const occupied = [...supportFacade.map((yc) => [yc - 92.5, yc + 92.5]), ...seamStiles.map((y) => [y, y + 70])].sort((u, w) => u[0] - w[0]);
  const bays = [[yL, dl - 140], [dr + 140, yR]].flatMap(([a, c]) => {
    const out = []; let a2 = a;
    for (const [u, w] of occupied) if (u > a && w < c) { out.push([a2, u]); a2 = w; }
    return [...out, [a2, c]];
  });
  for (const [a, c] of bays) fill(a, c);
  const stile = (y, zb, name, sw = 70) => {
    const y1 = y + sw, [zg0, zg1, lowerPurlin, gd, zAt] = stileUpper(y, y1);
    let za = zg0, zc2 = zg1;
    // half onder een gording: twee convexe delen naast elkaar – onder de gording evenwijdig aan de gording, het vrije
    // deel tot de boog
    const free0 = gd && !(y >= gd.y0 - 0.5 && y1 <= gd.y1 + 0.5) ? (y < gd.y0 ? [y, gd.y0] : [gd.y1, y1]) : null;
    const free = free0 && free0[1] - free0[0] >= 15 ? free0 : null;       // een reepje < 15 mm: helemaal onder de gording
    const x0 = g.nx < 0 ? xg : xg + BX - 95;
    if (free && sw === 70) {
      const [fa, fb] = free, [ga, gb] = fa === y ? [fb, y1] : [y, fa];
      const cornerG = (Math.atan2(Math.abs(zAt(gb) - zAt(ga)), gb - ga) * 180) / Math.PI;
      const head = b.part({ name, role: 'facadeStud', section: RG, poly: [[xg, ga, zb], [xg, gb, zb], [xg, gb, zAt(gb)], [xg, ga, zAt(ga)]], n: [1, 0, 0], as: [0, 0, 1], length: Math.max(V.zInside(fa), V.zInside(fb)) - zb, angleB: Math.round(cornerG * 10) / 10, remark: `notched for the purlin (${Math.round(gb - ga)} mm wide, ${nl(cornerG, 1)}° sloped), rest sloped against the arch` });
      const st = b.part({ name, role: 'facadeStud', section: RG, poly: [[xg, fa, zb], [xg, fb, zb], [xg, fb, V.zInside(fb)], [xg, fa, V.zInside(fa)]], n: [1, 0, 0], as: [0, 0, 1], length: 1 });
      st.continuationFrom = head;
      if (fa === y) { za = V.zInside(y); zc2 = zAt(y1); } else { za = zAt(y); zc2 = V.zInside(y1); }
    } else {
      const corner = (Math.atan2(Math.abs(zc2 - za), sw) * 180) / Math.PI;
      // 45 × 95 op zijn kant: zijvlak bij y, 95 diep naar binnen, schuine bovenkant via verschuif aan de achterkant
      if (sw === 45) b.part({ name, role: 'facadeStud', section: '45x95', poly: [[x0, y, zb], [x0 + 95, y, zb], [x0 + 95, y, za], [x0, y, za]], n: [0, 1, 0], as: [0, 0, 1], translate: [[0, 0, 0], [0, 0, 0], [0, 0, zc2 - za], [0, 0, zc2 - za]], length: Math.max(za, zc2) - zb, angleB: Math.round(corner * 10) / 10, remark: `on edge (95 deep, inward), top ${nl(corner, 1)}° sloped ${lowerPurlin ? 'under the purlin' : 'against the arch'}` });
      else b.part({ name, role: 'facadeStud', section: RG, poly: [[xg, y, zb], [xg, y1, zb], [xg, y1, zc2], [xg, y, za]], n: [1, 0, 0], as: [0, 0, 1], length: Math.max(za, zc2) - zb, angleB: Math.round(corner * 10) / 10, remark: `top ${nl(corner, 1)}° sloped ${lowerPurlin ? 'under the purlin' : 'against the arch'}` });
    }
    const idx = spaceIndex(b.parts);                // voor de schroefzoeker hieronder
    // onder: van onderaf door de voetregel of bovendorpel; boven: twee schuine schroeven in boog of gording
    const lbl = zb > 100 ? 'head (top of frame)–stile' : 'sole plate–stile';
    if (zb < 100 && seam > y && seam < y1) for (const yy of [y + 17, y1 - 17]) b.screw({ pos: [xm, yy, zb - 70], dir: [0, 0, 1], through: 70, receive: 1000, insertion: 70, type: kskr(140), label: lbl });
    else b.screw({ pair: true, pos: [xm, y + sw / 2, zb - 70], dir: [0, 0, 1], through: 70, receive: 1000, insertion: 70, type: kskr(140), label: lbl });
    for (const [yy, d, zt] of [[y, 1, za], [y1, -1, zc2]]) {
                // zoek een hoogte en hoek waarbij de hele schroef in hout zit en de punt in boog of gording
      // dunne latten (stukjes lat als klosje): ook een kortere schroef proberen, de punt blijft dan in de binnenlat
      const target = new Set(['arch', 'purlin']), stiles = new Set(['facadeStud']), wood = new Set([...target, ...stiles]);
      const pad = (pos, q, n) => [...Array(n)].map((_, k) => pos.map((v, i) => v + q[i] * (3 + k * 2)));
      const at = (pt, roll, tol) => idx.candidates(pt, tol).some((x) => roll.has(x.role) && inside(x, pt, tol));
      const fits = (p0, q, n) => { const pts = pad(p0, q, n); return at(pts[pts.length - 1], target, -2) && at(pts[1], stiles, -2) && pts.every((pt) => at(pt, wood, 0.6)); };
      let pos = [xm, yy, zt - 40], dir = norm([0, d * 0.45, 0.89]), n = 38;
      const seeks = () => {
        for (const nn of [38, 28, 48]) {
          for (const dz of [40, 32, 50, 25, 60, 18]) for (const [a, c] of [[0.45, 0.89], [0.7, 0.71], [0.6, 0.8], [0.8, 0.6], [0.3, 0.95], [0.1, 0.99]]) {
            const p0 = [xm, yy, zt - dz], q = norm([0, d * a, c]);
            if (fits(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
          }
          // geen ruimte vanaf de zijkant (deels onder een gording, steile voet): schuin vanaf de binnenkant van de stijl
          for (const dy of [15, 8, 25, 4]) for (const dz of [40, 30, 50, 60, 20, 10]) for (const [a, c] of [[0.5, 0.87], [0.35, 0.94], [0.65, 0.76]]) {
            const p0 = [g.nx < 0 ? xg + BX : xg, yy + d * dy, zt - dz], q = norm([g.nx < 0 ? -a : a, 0, c]);
            if (fits(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
          }
        }
      };
      seeks();
      b.screw({ pos, dir, through: n === 48 ? 60 : n === 38 ? 46 : 36, receive: n === 48 ? 45 : n === 38 ? 45 : 30, insertion: n === 48 ? 40 : n === 38 ? 35 : 22, type: 'structuralScrew5', label: lowerPurlin ? 'stile–purlin (angled)' : 'stile–arch (angled)' });
    }
  };
  for (const y of fixed) stile(y, 70, Math.abs(y - (dl - 70)) < 0.5 || Math.abs(y - dr) < 0.5 ? 'Door post' : 'Gable stud next to the door');
  for (const y of seamStiles) stile(y, 70, 'Gable stud under sheet joint');
  for (const y of ys) stile(y, 70, 'Gable stud', SW);
  // dubbele deurposten aan elkaar
  for (const y of [dl - 140, dr + 140]) for (const z of [400, 1200, Math.min(2000, zo - 200)]) b.screw({ pos: [xm, y, z], dir: [0, y < ym ? 1 : -1, 0], through: 70, receive: 70, insertion: 50, type: kskr(120), label: 'double door post' });
  // bovendorpel tussen de deurposten, stijlen erboven tot de boog
  b.block({ name: 'Head', section: RG, min: [xg, dl, zo], max: [xg + BX, dr, zo + 70], remark: 'on edge between the door posts' });
  for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) b.screw({ pair: true, pos: [xm, y, zo + 35], dir: [0, d, 0], through: 70, receive: dr - dl, insertion: 60, type: 'structuralScrew5', label: 'door post–head (top of frame)' });
  if (!hatch) {
    const upper = [];
    { const n = Math.ceil((dr - dl) / sp - 1e-9); for (let q = 1; q < n; q++) upper.push(freeOnesY(dl + (q * (dr - dl)) / n - 35)); }
    for (const y of upper) if (Math.min(...stileUpper(y, y + 70).slice(0, 2)) - (zo + 70) > 100) stile(y, zo + 70, 'Gable stud above the door');   // kort: 45 × 70 volstaat
  } else {
    // vaste kopregel 45 × 45 tussen de deurposten, tegen de boog/gording; het luik hangt eraan
    b.block({ name: 'Hatch head rail', section: '45x45', min: [xg, dl, zK0], max: [xg + BX, dr, zK0 + 45], remark: 'between the door posts, under the arch; hatch hinges on it' });
    // de deurpost kan schuin onder boog of gording eindigen: schroef zo hoog als hij aan de buitenkant nog hout heeft
    const items = b.parts.filter((x) => x.name === 'Door post');
    for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) {
      // (onder een gording ingekeept: dan iets naar binnen beginnen, in het vrije deel van de post)
      // (de hele schacht door de post: een deels ingekeepte post is twee delen naast elkaar)
      const whole = (dy, zz) => Array.from({ length: 14 }, (_, k) => dy + 1 + k * 5).filter((u) => u < 69).every((u) => items.some((x) => inside(x, [xm, y + d * u, zz], -0.5)));
      const spot = [0, 4, 8, 12].flatMap((dy) => [22.5, 18, 14, 10, 6].map((dz) => [dy, zK0 + dz])).find(([dy, zz]) => whole(dy, zz)) ?? [0, zK0 + 22.5];
      b.screw({ pos: [xm, y + d * spot[0], spot[1]], dir: [0, d, 0], through: 70 - spot[0], receive: dr - dl, insertion: 60, type: 'structuralScrew5', label: 'door post–hatch head rail' });
    }
  }
  b.end();
}

// luik boven de deur (als er ruimte is) en de deur
function facadeDoorAndHatch(b, k, { g, xg, xm, xOutside }, { film, clampLat }) {
  const { jaw, doorTop, dl, dr, hatch, ym, z0d, z1d, zK0, zo } = k;
  if (hatch) {
    const ua = dl + 2, ub = dr - 2, za = zo + 70 + 3, zb = zK0 - 1, xIn = xOutside - g.nx * BX;
    b.begin(`Gable hatch (flap window) ${ub - ua} × ${zb - za}`, `frame 45 × 45 glued and screwed, ${jaw.wording} on the inside, hinges at the top on the head rail, stay at the bottom`);
    for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) b.block({ name: 'Hatch stile', section: '45x45', min: [xg, a, za], max: [xg + BX, c, zb] });
    for (const [name, z0] of [['Lower hatch rail', za], ['Upper hatch rail', zb - 45]]) {
      b.block({ name, section: '45x45', min: [xg, ua + 45, z0], max: [xg + BX, ub - 45, z0 + 45] });
      for (const [y, d] of [[ua, 1], [ub, -1]]) b.screw({ pos: [xm, y, z0 + 22.5], dir: [0, d, 0], through: 45, receive: 45, insertion: 35, type: 'structuralScrew5', label: 'hatch stile–hatch rail (+ glue)' });
      b.glue(2);
    }
    b.glueLineStrokeLine([xm, ua + 45, za], [xm, ua + 45, zb]); b.glueLineStrokeLine([xm, ub - 45, za], [xm, ub - 45, zb]);
    b.cladding({ name: `${jaw.name} hatch`, poly: [[xIn, ua, za], [xIn, ub, za], [xIn, ub, zb], [xIn, ua, zb]], n: [-g.nx, 0, 0], as: [0, 1, 0], t: jaw.t, colour: jaw.colour, seeThrough: jaw.seeThrough, kg: ((ub - ua) * (zb - za) * (jaw.kgM2 ?? 1)) / 1e6 });
    if (film) {                                      // folie binnen op het kader 45 × 45: klemlat over de volle breedte van de latten
      const x1 = xIn - g.nx * 1;
      for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) clampLat('Hatch clamping batten', x1, -g.nx, a, c, za, zb);
      for (const [a, c] of [[za, za + 45], [zb - 45, zb]]) clampLat('Hatch clamping batten', x1, -g.nx, ua + 45, ub - 45, a, c);
    }
    for (const y of [ua + 110, ub - 110]) b.hardware({ id: 'windowHinge', pos: [xOutside, y, zb + 1], n: [g.nx, 0, 0], as: [0, 0, 1], hingeAxis: [0, 1, 0], pin: [xOutside, y, zb + 1], size: [90, 30, 2], label: 'hatch hinge', explanation: 'outdoor, leaf on the hatch rail and the head rail' });
    b.hardware({ id: 'cabinHook', pos: [xIn, ym, za], n: [-g.nx, 0, 0], as: [0, 0, 1], size: [140, 20, 4], label: 'hatch stay (casement stay)', explanation: 'inside, hook on the hatch rail, eye on the head jamb' });
    b.end();
  }
  greenhouseDoor(b, { xOutside, nx: g.nx, dl, doorTop, z0: z0d, z1: z1d, cladding: jaw, clamp: film ? ({ ua, ub, z0, z1, xIn }) => {
    // folie binnen op het raamwerk (45 × 70): klemlat midden op stijlen en regels, van binnenuit in het raamwerk
    const x1 = xIn - g.nx * 1;
    for (const [a, c] of [[ua + 12.5, ua + 57.5], [ub - 57.5, ub - 12.5]]) clampLat('Door clamping batten', x1, -g.nx, a, c, z0 + 12.5, z1 - 12.5);
    for (const [a, c] of [[z0 + 12.5, z0 + 57.5], [z1 - 57.5, z1 - 12.5]]) clampLat('Door clamping batten', x1, -g.nx, ua + 57.5, ub - 57.5, a, c);
  } : null });
}

// gevelbekleding en (folie) de klemlatten van één kopgevel
function facadeCladding(b, k, { g, xg, xm, xOutside }, { film, clampLat, KL, KSCH }) {
  const { R, V, jaw, dl, dr, got, hatch, strips, t, tl, ym, zK0, zo } = k;
  // gevelbekleding (convexe stukken: links en rechts van de deur, boven de deur)
  const surface = (pts) => b.cladding({ name: `${jaw.name} end wall`, poly: pts.map(([y, z]) => [xOutside, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: jaw.t, colour: jaw.colour, seeThrough: jaw.seeThrough, kg: 0 });
  const archPoints = (ya, yb) => {                  // buitenkant van de boog tussen ya en yb (van links naar rechts)
    const out = []; const n = 24;
    for (let q = 0; q <= n; q++) { const y = ya + ((yb - ya) * q) / n; out.push([y, V.zOutside(y)]); }
    return out;
  };
  // folie: rand op de buitenste deurpost (de klemlat daar blijft vrij van de opengaande deur); plaat: op de deurpost
  const pa = film ? dl - 105 : dl - 35, pb = film ? dr + 105 : dr + 35, y0g = ym - R, y1g = ym + R;
  surface([[y0g, 0], [pa, 0], ...archPoints(y0g, pa).reverse(), [y0g, ZC]].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
  surface([[pb, 0], [y1g, 0], [y1g, ZC], ...archPoints(pb, y1g).reverse().slice(1)].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
  surface([[pa, hatch ? zK0 + 22.5 : zo + 35], [pb, hatch ? zK0 + 22.5 : zo + 35], ...archPoints(pa, pb).reverse()]);
  if (film) {
    b.begin(`Clamp laths ${g.name.toLowerCase()}`, `end wall film clamped under laths ${tl} × 45: bent over the outside of the end arch (with the roof film), straight along the bottom rail, the outer door posts and ${hatch ? 'the head rail of the hatch' : 'the head jamb'}`);
    // eindboog: gebogen lat op de buitenkant (over dak- en gevelfolie), in stukken ≤ 5 m (gotisch: per boogdeel)
    const dK = -1.5, toL = Array.from({ length: V.nS }, (_, s) => V.chord(s, dK - tl / 2)).reduce((a, c) => a + c, 0);
    const nSt = got ? 2 : Math.ceil(toL / 5000), limit = got ? [0, V.ridgeS, V.nS] : Array.from({ length: nSt + 1 }, (_, i) => Math.round((i * V.nS) / nSt));
    for (let k = 0; k < nSt; k++) {
      let head = null; const Lst = Math.round(Array.from({ length: limit[k + 1] - limit[k] }, (_, i) => V.chord(limit[k] + i, dK - tl / 2)).reduce((a, c) => a + c, 0));
      for (let s = limit[k]; s < limit[k + 1]; s++) {
        const [A1, C1] = V.edge(xg, s, dK), [A2, C2] = V.edge(xg, s, dK - tl), as = norm([0, C1[1] - A1[1], C1[2] - A1[2]]);
        const d = b.part({ name: 'End arch clamping batten', ...KL, poly: [A1, A2, C2, C1], n: [1, 0, 0], as, length: head ? V.chord(s, dK - tl / 2) : Lst, remark: head ? undefined : `batten ${tl} × 45 (ripped like the arch laths), cold-bent over the end arch, over roof and gable film on the outside; screwed every ± ${KSCH} mm` });
        if (head) d.continuationFrom = head; else { head = d; d.bent = true; d.strips = strips; }
        b.screw({ pos: V.atChord(xm, s, dK - tl), dir: V.outsideFacet(s, 0).nOut.map((v) => -v), through: tl + 1.5, receive: t, insertion: 12, type: 'woodScrew', label: 'clamping batten–end arch (film)' });
      }
    }
    // recht: voetregel (onder de foliegrens), buitenste deurposten (tot de boog), bovendorpel of kopregel
    const x1 = xOutside + g.nx * 1, hz = hatch ? [zK0, zK0 + 45] : [zo + 12.5, zo + 57.5];
    clampLat('Sole plate clamping batten', x1, g.nx, y0g, dl - 127.5, 12.5, 57.5);
    clampLat('Sole plate clamping batten', x1, g.nx, dr + 127.5, y1g, 12.5, 57.5);
    for (const [a, c] of [[dl - 127.5, dl - 82.5], [dr + 82.5, dr + 127.5]]) {
      const top = Math.min(V.zOutside(a), V.zOutside(c)) - 3;
      clampLat('Door post clamping batten', x1, g.nx, a, c, 12.5, hz[0]);
      clampLat('Door post clamping batten', x1, g.nx, a, c, hz[1], top);
    }
    // over de kopregel: vrij van de luikscharnieren (± 25 mm naast elk scharnier)
    const free = hatch ? [dl + 2 + 110, dr - 2 - 110] : [];
    const yy = [dl - 127.5, ...free.flatMap((y) => [y - 25, y + 25]), dr + 127.5];
    for (let i = 0; i < yy.length; i += 2) clampLat(hatch ? 'Head rail clamping batten' : 'Head jamb clamping batten', x1, g.nx, yy[i], yy[i + 1], hz[0], hz[1]);
    b.end();
  }
}

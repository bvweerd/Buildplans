import { MAXL, kskr } from '../../bouwstenen/balk.js';
import { kasdeur } from '../../bouwstenen/deur.js';
import { WIND_QP } from '../../bouwstenen/parameters.js';
import { binnen, norm, ruimteIndex } from '../../kern/geo.js';
import { BX, LAT, PC_B, ZC, normVan } from './constructie.js';
import { RG, nl } from './hulp.js';

// kopgevels: voetregel, stijlen, deurposten, bovendorpel, deur, gevelbekleding
// maten van deur, luik en gevelstijlen (gedeeld door beide kopgevels en de info)
export function gevelMaten(b, p, k) {
  const { V, gordingY, steunGevel, yL, yR, ym } = k;
  const deurBlad = p.deurBreedte, dl = Math.round(ym - (deurBlad + 4) / 2), dr = dl + deurBlad + 4;
  const z0d = 80;
  // de deur moet onder de boog (en de gordingen) passen: bovendorpel 70 + 30 vrij
  const vrijBoven = (y) => {
    let z = V.zBinnen(y);
    for (const g of gordingY) if (y >= g.y0 - 1 && y <= g.y1 + 1) z = Math.min(z, g.knik[1]);
    return z;
  };
  // deurblad zo hoog als onder de boog past, hooguit 1850 (daarboven een luik)
  const maxH = Math.floor(Math.min(vrijBoven(dl - 140), vrijBoven(dr + 140)) - 100 - z0d - 3);
  if (maxH < 1600) b.melding('fout', `De deur past niet onder de boog: hooguit ${maxH} mm hoog bij ${deurBlad} mm breed. Maak de tunnel breder of de deur smaller.`);
  const deurH = Math.max(1200, Math.min(1850, maxH));
  const z1d = z0d + deurH, zo = z1d + 3;                // onderkant bovendorpel
  // luik boven de deur: kopregel 45 × 45 tegen de boog (of gording), luik tussen bovendorpel en kopregel
  let zTop = Infinity;
  // (ook boven de deurposten: de kopregel wordt door de posten geschroefd, ook als die onder een gording ingekeept zijn)
  for (let y = dl - 70; y <= dr + 70; y += 10) zTop = Math.min(zTop, vrijBoven(y));
  const zK0 = Math.floor(zTop - 2 - 45), luikH = zK0 - (zo + 70) - 4;
  const luik = luikH >= 200;                             // luik boven de deur als er ruimte is
  // stijlafstand: gevelstijl 45 × 70 (45 in de windrichting) op wind; deurposten dubbel
  const NB = normVan(p), qp = (WIND_QP[p.wind] ?? 0.55) * NB.w, Hst = V.zBinnen(dl - 140) - 70;
  // zelfde rekenregel als b.buiging: puntlast-equivalent 0,625·q·L in het midden, factor 1,5 en L/200
  // gevelstijlen: 45 × 70 plat in de gevel of 45 × 95 op zijn kant (95 diep, naar binnen)
  const stijlP = (a) => 0.625 * ((qp * NB.kfi * 0.85 * a) / 1000) * Hst;   // KFI op γ via de last
  const stijlOk = (a, t, w) => (1.5 * stijlP(a) * Hst) / 4 / ((w * t * t) / 6) <= 12 && (stijlP(a) * Hst ** 3) / (48 * 9000 * ((w * t ** 3) / 12)) <= Hst / 200;
  const afstand = (t, w) => { let a = 600; while (a > 300 && !stijlOk(a, t, w)) a -= 25; return a; };
  const sp70 = afstand(45, 70), sp95 = afstand(95, 45);
  // de lichtste oplossing (hout per meter gevel), en 45 × 70 alleen als die het haalt
  const diep = !stijlOk(sp70, 45, 70) || (95 * 45) / sp95 < (70 * 45) / sp70;
  const sp = diep ? sp95 : sp70;
  const SW = diep ? 45 : 70;                           // breedte van een gewone gevelstijl in het gevelvlak
  const stijlBoven = (y0, y1) => {
    // bovenkant: onder een gording (evenwijdig aan de gording) of tegen het binnenvlak van de boog
    for (const g of gordingY) if (y1 > g.y0 + 0.5 && y0 < g.y1 - 0.5) {      // (deels) onder een gording: onder de gording door
      // de bovenkant volgt het onderste vlak van de gording boven de stijl (ligt de knik erboven: het vlak dat het
      // grootste deel bedekt; het andere ligt dan hoger), en blijft onder de boog
      const o0 = Math.max(y0, g.y0), o1 = Math.min(y1, g.y1), [vl, vr] = g.vlakken;
      const v = g.knik[0] <= o0 + 0.5 ? vr : g.knik[0] >= o1 - 0.5 ? vl : g.knik[0] - o0 > o1 - g.knik[0] ? vl : vr;
      const z = (y) => Math.min(v(y), V.zBinnen(y));
      return [z(y0), z(y1), true, g, z];
    }
    return [V.zBinnen(y0), V.zBinnen(y1), false];
  };
  // schuif een stijl opzij als hij half onder een gording valt
  const vrijeY = (y) => {
    for (let k = 0; k < 40; k++) {
      const g = gordingY.find((q) => y + SW > q.y0 + 0.5 && y < q.y1 - 0.5 && !(y >= q.y0 - 0.5 && y + SW <= q.y1 + 0.5));
      if (!g) return y;
      y = y + SW / 2 < (g.y0 + g.y1) / 2 ? g.y0 - SW - 1 : g.y1 + 1;
    }
    return y;
  };
  // gevelplaten (kanaalplaat): één plaat van PC_B gecentreerd boven de deur, aan weerskanten een strook tot de boog;
  // onder elke verticale naad (H-profiel) een gevelstijl 45 × 70, naast een steunrijpaal tegen de ligger aan geschoven
  const naadStijlen = [];
  if (p.bekleding === 'pc') for (const d of [-1, 1]) {
    const naadG = ym + (d * (PC_B + 10)) / 2;
    let y0 = naadG - 35;
    for (const yc of steunGevel) if (y0 < yc + 92.5 && y0 + 70 > yc - 92.5) y0 = d > 0 ? yc - 92.5 - 70 : yc + 92.5;
    const vrijDeur = d > 0 ? y0 > dr + 140 + 50 : y0 + 70 < dl - 140 - 50, vrijVoet = d > 0 ? y0 + 70 < yR - 100 : y0 > yL + 100;
    if (vrijDeur && vrijVoet && y0 <= naadG - 15 && y0 + 70 >= naadG + 15) naadStijlen.push(y0);
  }
  // klemlatten voor de gevelfolie: de folie tussen het hout en een lat (zoals de booglatten gerept, tl × 45) geklemd en
  // om de ± 300 mm geschroefd – zo zet je folie op een houten kader vast (First Tunnels: "trap the cover between
  // battens"). Op de eindboog ligt de lat op de buitenkant en buigt hij plat over de bocht, net als de booglatten (op de
  // gevelkant zou hij op zijn kant moeten buigen: dat kan niet); dak- en gevelfolie zitten er samen onder.
  return { Hst, NB, SW, deurBlad, deurH, diep, dl, dr, luik, luikH, naadStijlen, qp, sp, stijlBoven, stijlP, vrijeY, z0d, z1d, zK0, zo };
}

// klemlatten voor de gevelfolie
function klemLatten(b, p, tl) {
  const folie = p.bekleding === 'folie', KL = { rol: 'klemlat', doorsnede: LAT, rip: tl, ripSneden: 1 }, KSCH = 300;
  /** Plekken voor de schroeven van een klemlat (a..c langs de lat): om de ± KSCH, elk verschoven tot de punt helemaal in
   *  hout zit (op de eindboog: buitenlat of klosje, niet in een gat). */
  const klemPlekken = (a, c, punt, dir, door) => {
    const idx = ruimteIndex(b.delen), us = [];
    if (c - a < 160) us.push((a + c) / 2);
    else { const n = Math.ceil((c - a - 80) / KSCH) + 1; for (let i = 0; i < n; i++) us.push(a + 40 + ((c - a - 80) * i) / (n - 1)); }
    const hout = (pt) => idx.kandidaten(pt, 0).some((x) => x.rol !== 'klemlat' && binnen(x, pt, 0));
    const goed = (pos) => [2, 6, 10, 14, 18].every((k) => hout(pos.map((v, i) => v + dir[i] * (door + k))));
    const uit = [];
    for (const u of us) {
      let beste = null;
      for (let d = 0; d <= Math.max(60, (c - a) / 2) && beste === null; d += 5) for (const e of d ? [d, -d] : [0]) if (beste === null && u + e >= a + 10 && u + e <= c - 10 && goed(punt(u + e))) beste = u + e;
      if (beste !== null && !uit.some((v) => Math.abs(v - beste) < 60)) uit.push(beste);
    }
    return uit;
  };
  /** Rechte klemlat (as-parallel) in een vlak x = x1 (op de folie), tl dik naar buiten (nx); schroeven naar binnen.
   *  Vindt een kort stuk geen hout voor een schroef, dan vervalt het (de lat op de eindboog klemt daar al). */
  const klemLat = (naam, x1, nx, y0, y1, z0, z1, ontvang = 45) => {
    if (y1 - y0 < 30 || z1 - z0 < 30) return;
    const x2 = x1 + nx * tl, hor = y1 - y0 > z1 - z0, dir = [-nx, 0, 0];
    const punt = (u) => (hor ? [x2, u, (z0 + z1) / 2] : [x2, (y0 + y1) / 2, u]);
    const us = klemPlekken(hor ? y0 : z0, hor ? y1 : z1, punt, dir, tl + 1);
    if (!us.length) return;
    b.blok({ naam, ...KL, min: [Math.min(x1, x2), y0, z0], max: [Math.max(x1, x2), y1, z1], opmerking: `lat ${tl} × 45 (gerept), over de folie, om de ± ${KSCH} mm geschroefd` });
    for (const u of us) b.schroef({ pos: punt(u), dir, door: tl + 1, ontvang, inslag: 20, type: 'traskruv', label: 'klemlat–kader (folie)' });
  };
  return { folie, klemLat, KL, KSCH };
}

// kopgevels: voetregel, stijlen, deurposten, bovendorpel, luik, deur, gevelbekleding en klemlatten
export function kopgevels(b, p, k) {
  const { L } = k, kl = klemLatten(b, p, k.tl);
  const gevels = [{ xg: 0, nx: -1, naam: 'Kopgevel voor' }, { xg: L - BX, nx: 1, naam: 'Kopgevel achter' }];
  for (const g of gevels) {
    const { xg } = g, xm = xg + BX / 2, xBuiten = g.nx < 0 ? 0 : L;
    const gv = { g, xg, xm, xBuiten };
    gevelFrame(b, k, gv);
    gevelDeurEnLuik(b, k, gv, kl);
    gevelBekleding(b, k, gv, kl);
  }
}

// regelwerk van één kopgevel: voetregel, stijlen, deurposten, bovendorpel (of kopregel voor het luik)
function gevelFrame(b, k, { g, xg, xm }) {
  const { SW, V, diep, dl, dr, h, luik, naadStijlen, opF, sp, steunGevel, stijlBoven, vrijeY, yL, yR, ym, zK0, zo } = k;
  b.begin(g.naam, `voetregel en stijlen ${diep ? '45 × 95 op zijn kant' : '45 × 70'} in het vlak van de eindboog, dubbele deurposten 45 × 70, bovendorpel; stijlen om de ≤ ${sp} mm`);
  // voetregel; langer dan een standaardlengte: twee stukken met de naad onder de binnenste deurpost links
  const naad = yR - yL > MAXL ? dl - 35 : null;
  // bij een paal van de steunrij in de gevel: de voetregel sluit aan beide kanten op de paal aan
  const grenzen = [yL, ...(naad ? [naad, naad] : []), ...steunGevel.flatMap((yc) => [yc - 47.5, yc + 47.5]), yR].sort((a, c) => a - c);
  const vrStukken = []; for (let i = 0; i < grenzen.length; i += 2) vrStukken.push([grenzen[i], grenzen[i + 1]]);
  for (const [a, c] of vrStukken) b.blok({ naam: 'Voetregel kopgevel', doorsnede: RG, min: [xg, a, 0], max: [xg + BX, c, 70], opmerking: `op zijn kant tussen de boogvoeten, op de fundering verankerd${naad ? '; naad onder de deurpost' : ''}` });
  for (const [y, d] of [[yL + 40, -1], [yR - 40, 1]]) b.schroef({ paar: true, pos: [xm, y, 70], dir: norm([0, d * 0.8, -0.6]), door: 50, ontvang: h, inslag: 40, type: 'konstruktionsskruv5', label: 'voetregel–boogvoet (schuin)' });
  for (const y of [dl - 70, dr + 70]) b.beslag({ id: 'poeranker40', pos: [xg + (g.nx < 0 ? BX : 0), y, 20], n: [-g.nx, 0, 0], as: [0, 1, 0], maat: [90, 40, 2.5], label: `anker voetregel op ${opF}`, toelichting: 'hoekanker aan de binnenkant van de voetregel onder de deurpost: 4 ankerschroeven 5 × 35, 1 betonschroef 10 × 80 in de poer' });
  // stijlen: vaste deurposten (dubbel) en daartussen gelijkmatig tot de boogvoet
  const vast = [dl - 140, dl - 70, dr, dr + 70];
  const ys = [];
  const vul = (a, c) => { const n = Math.ceil((c - a) / sp - 1e-9); for (let q = 1; q < n; q++) ys.push(vrijeY(a + (q * (c - a)) / n - SW / 2)); };
  // tussen boogvoet en deurposten; de paal van de steunrij (met de ligger ernaast, 185 breed) en de naadstijlen
  // (onder de verticale naden van de gevelplaten) tellen als stijl
  const bezet = [...steunGevel.map((yc) => [yc - 92.5, yc + 92.5]), ...naadStijlen.map((y) => [y, y + 70])].sort((u, w) => u[0] - w[0]);
  const vakken = [[yL, dl - 140], [dr + 140, yR]].flatMap(([a, c]) => {
    const uit = []; let a2 = a;
    for (const [u, w] of bezet) if (u > a && w < c) { uit.push([a2, u]); a2 = w; }
    return [...uit, [a2, c]];
  });
  for (const [a, c] of vakken) vul(a, c);
  const stijl = (y, zb, naam, sw = 70) => {
    const y1 = y + sw, [zg0, zg1, onderGording, gd, zOp] = stijlBoven(y, y1);
    let za = zg0, zc2 = zg1;
    // half onder een gording: twee convexe delen naast elkaar – onder de gording evenwijdig aan de gording, het vrije
    // deel tot de boog
    const vrij0 = gd && !(y >= gd.y0 - 0.5 && y1 <= gd.y1 + 0.5) ? (y < gd.y0 ? [y, gd.y0] : [gd.y1, y1]) : null;
    const vrij = vrij0 && vrij0[1] - vrij0[0] >= 15 ? vrij0 : null;       // een reepje < 15 mm: helemaal onder de gording
    const x0 = g.nx < 0 ? xg : xg + BX - 95;
    if (vrij && sw === 70) {
      const [fa, fb] = vrij, [ga, gb] = fa === y ? [fb, y1] : [y, fa];
      const hoekG = (Math.atan2(Math.abs(zOp(gb) - zOp(ga)), gb - ga) * 180) / Math.PI;
      const kop = b.deel({ naam, rol: 'gevelstijl', doorsnede: RG, poly: [[xg, ga, zb], [xg, gb, zb], [xg, gb, zOp(gb)], [xg, ga, zOp(ga)]], n: [1, 0, 0], as: [0, 0, 1], lengte: Math.max(V.zBinnen(fa), V.zBinnen(fb)) - zb, hoekB: Math.round(hoekG * 10) / 10, opmerking: `ingekeept voor de gording (${Math.round(gb - ga)} mm breed, ${nl(hoekG, 1)}° schuin), rest schuin tegen de boog` });
      const st = b.deel({ naam, rol: 'gevelstijl', doorsnede: RG, poly: [[xg, fa, zb], [xg, fb, zb], [xg, fb, V.zBinnen(fb)], [xg, fa, V.zBinnen(fa)]], n: [1, 0, 0], as: [0, 0, 1], lengte: 1 });
      st.vervolgVan = kop;
      if (fa === y) { za = V.zBinnen(y); zc2 = zOp(y1); } else { za = zOp(y); zc2 = V.zBinnen(y1); }
    } else {
      const hoek = (Math.atan2(Math.abs(zc2 - za), sw) * 180) / Math.PI;
      // 45 × 95 op zijn kant: zijvlak bij y, 95 diep naar binnen, schuine bovenkant via verschuif aan de achterkant
      if (sw === 45) b.deel({ naam, rol: 'gevelstijl', doorsnede: '45x95', poly: [[x0, y, zb], [x0 + 95, y, zb], [x0 + 95, y, za], [x0, y, za]], n: [0, 1, 0], as: [0, 0, 1], verschuif: [[0, 0, 0], [0, 0, 0], [0, 0, zc2 - za], [0, 0, zc2 - za]], lengte: Math.max(za, zc2) - zb, hoekB: Math.round(hoek * 10) / 10, opmerking: `op zijn kant (95 diep, naar binnen), bovenkant ${nl(hoek, 1)}° schuin ${onderGording ? 'onder de gording' : 'tegen de boog'}` });
      else b.deel({ naam, rol: 'gevelstijl', doorsnede: RG, poly: [[xg, y, zb], [xg, y1, zb], [xg, y1, zc2], [xg, y, za]], n: [1, 0, 0], as: [0, 0, 1], lengte: Math.max(za, zc2) - zb, hoekB: Math.round(hoek * 10) / 10, opmerking: `bovenkant ${nl(hoek, 1)}° schuin ${onderGording ? 'onder de gording' : 'tegen de boog'}` });
    }
    const idx = ruimteIndex(b.delen);                // voor de schroefzoeker hieronder
    // onder: van onderaf door de voetregel of bovendorpel; boven: twee schuine schroeven in boog of gording
    const lbl = zb > 100 ? 'bovendorpel–stijl' : 'voetregel–stijl';
    if (zb < 100 && naad > y && naad < y1) for (const yy of [y + 17, y1 - 17]) b.schroef({ pos: [xm, yy, zb - 70], dir: [0, 0, 1], door: 70, ontvang: 1000, inslag: 70, type: kskr(140), label: lbl });
    else b.schroef({ paar: true, pos: [xm, y + sw / 2, zb - 70], dir: [0, 0, 1], door: 70, ontvang: 1000, inslag: 70, type: kskr(140), label: lbl });
    for (const [yy, d, zt] of [[y, 1, za], [y1, -1, zc2]]) {
                // zoek een hoogte en hoek waarbij de hele schroef in hout zit en de punt in boog of gording
      // dunne latten (stukjes lat als klosje): ook een kortere schroef proberen, de punt blijft dan in de binnenlat
      const doel = new Set(['boog', 'gording']), stijlen = new Set(['gevelstijl']), hout = new Set([...doel, ...stijlen]);
      const pad = (pos, q, n) => [...Array(n)].map((_, k) => pos.map((v, i) => v + q[i] * (3 + k * 2)));
      const op = (pt, rollen, tol) => idx.kandidaten(pt, tol).some((x) => rollen.has(x.rol) && binnen(x, pt, tol));
      const past = (p0, q, n) => { const pts = pad(p0, q, n); return op(pts[pts.length - 1], doel, -2) && op(pts[1], stijlen, -2) && pts.every((pt) => op(pt, hout, 0.6)); };
      let pos = [xm, yy, zt - 40], dir = norm([0, d * 0.45, 0.89]), n = 38;
      const zoekt = () => {
        for (const nn of [38, 28, 48]) {
          for (const dz of [40, 32, 50, 25, 60, 18]) for (const [a, c] of [[0.45, 0.89], [0.7, 0.71], [0.6, 0.8], [0.8, 0.6], [0.3, 0.95], [0.1, 0.99]]) {
            const p0 = [xm, yy, zt - dz], q = norm([0, d * a, c]);
            if (past(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
          }
          // geen ruimte vanaf de zijkant (deels onder een gording, steile voet): schuin vanaf de binnenkant van de stijl
          for (const dy of [15, 8, 25, 4]) for (const dz of [40, 30, 50, 60, 20, 10]) for (const [a, c] of [[0.5, 0.87], [0.35, 0.94], [0.65, 0.76]]) {
            const p0 = [g.nx < 0 ? xg + BX : xg, yy + d * dy, zt - dz], q = norm([g.nx < 0 ? -a : a, 0, c]);
            if (past(p0, q, nn)) { pos = p0; dir = q; n = nn; return; }
          }
        }
      };
      zoekt();
      b.schroef({ pos, dir, door: n === 48 ? 60 : n === 38 ? 46 : 36, ontvang: n === 48 ? 45 : n === 38 ? 45 : 30, inslag: n === 48 ? 40 : n === 38 ? 35 : 22, type: 'konstruktionsskruv5', label: onderGording ? 'stijl–gording (schuin)' : 'stijl–boog (schuin)' });
    }
  };
  for (const y of vast) stijl(y, 70, Math.abs(y - (dl - 70)) < 0.5 || Math.abs(y - dr) < 0.5 ? 'Deurpost' : 'Gevelstijl naast de deur');
  for (const y of naadStijlen) stijl(y, 70, 'Gevelstijl onder plaatnaad');
  for (const y of ys) stijl(y, 70, 'Gevelstijl', SW);
  // dubbele deurposten aan elkaar
  for (const y of [dl - 140, dr + 140]) for (const z of [400, 1200, Math.min(2000, zo - 200)]) b.schroef({ pos: [xm, y, z], dir: [0, y < ym ? 1 : -1, 0], door: 70, ontvang: 70, inslag: 50, type: kskr(120), label: 'dubbele deurpost' });
  // bovendorpel tussen de deurposten, stijlen erboven tot de boog
  b.blok({ naam: 'Bovendorpel', doorsnede: RG, min: [xg, dl, zo], max: [xg + BX, dr, zo + 70], opmerking: 'op zijn kant tussen de deurposten' });
  for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) b.schroef({ paar: true, pos: [xm, y, zo + 35], dir: [0, d, 0], door: 70, ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv5', label: 'deurpost–bovendorpel' });
  if (!luik) {
    const boven = [];
    { const n = Math.ceil((dr - dl) / sp - 1e-9); for (let q = 1; q < n; q++) boven.push(vrijeY(dl + (q * (dr - dl)) / n - 35)); }
    for (const y of boven) if (Math.min(...stijlBoven(y, y + 70).slice(0, 2)) - (zo + 70) > 100) stijl(y, zo + 70, 'Gevelstijl boven de deur');   // kort: 45 × 70 volstaat
  } else {
    // vaste kopregel 45 × 45 tussen de deurposten, tegen de boog/gording; het luik hangt eraan
    b.blok({ naam: 'Kopregel luik', doorsnede: '45x45', min: [xg, dl, zK0], max: [xg + BX, dr, zK0 + 45], opmerking: 'tussen de deurposten, onder de boog; scharnieren van het luik erop' });
    // de deurpost kan schuin onder boog of gording eindigen: schroef zo hoog als hij aan de buitenkant nog hout heeft
    const posten = b.delen.filter((x) => x.naam === 'Deurpost');
    for (const [y, d] of [[dl - 70, 1], [dr + 70, -1]]) {
      // (onder een gording ingekeept: dan iets naar binnen beginnen, in het vrije deel van de post)
      // (de hele schacht door de post: een deels ingekeepte post is twee delen naast elkaar)
      const heel = (dy, zz) => Array.from({ length: 14 }, (_, k) => dy + 1 + k * 5).filter((u) => u < 69).every((u) => posten.some((x) => binnen(x, [xm, y + d * u, zz], -0.5)));
      const plek = [0, 4, 8, 12].flatMap((dy) => [22.5, 18, 14, 10, 6].map((dz) => [dy, zK0 + dz])).find(([dy, zz]) => heel(dy, zz)) ?? [0, zK0 + 22.5];
      b.schroef({ pos: [xm, y + d * plek[0], plek[1]], dir: [0, d, 0], door: 70 - plek[0], ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv5', label: 'deurpost–kopregel luik' });
    }
  }
  b.eind();
}

// luik boven de deur (als er ruimte is) en de deur
function gevelDeurEnLuik(b, k, { g, xg, xm, xBuiten }, { folie, klemLat }) {
  const { bek, deurBlad, dl, dr, luik, ym, z0d, z1d, zK0, zo } = k;
  if (luik) {
    const ua = dl + 2, ub = dr - 2, za = zo + 70 + 3, zb = zK0 - 1, xIn = xBuiten - g.nx * BX;
    b.begin(`Gevelluik (klepraam) ${ub - ua} × ${zb - za}`, `kader 45 × 45 verlijmd en geschroefd, ${bek.omschrijving} aan de binnenkant, scharnieren boven aan de kopregel, uitzetter onder`);
    for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) b.blok({ naam: 'Luikstijl', doorsnede: '45x45', min: [xg, a, za], max: [xg + BX, c, zb] });
    for (const [naam, z0] of [['Luikregel onder', za], ['Luikregel boven', zb - 45]]) {
      b.blok({ naam, doorsnede: '45x45', min: [xg, ua + 45, z0], max: [xg + BX, ub - 45, z0 + 45] });
      for (const [y, d] of [[ua, 1], [ub, -1]]) b.schroef({ pos: [xm, y, z0 + 22.5], dir: [0, d, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'luikstijl–luikregel (+ lijm)' });
      b.lijmen(2);
    }
    b.lijmLijn([xm, ua + 45, za], [xm, ua + 45, zb]); b.lijmLijn([xm, ub - 45, za], [xm, ub - 45, zb]);
    b.bekleding({ naam: `${bek.naam} luik`, poly: [[xIn, ua, za], [xIn, ub, za], [xIn, ub, zb], [xIn, ua, zb]], n: [-g.nx, 0, 0], as: [0, 1, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: ((ub - ua) * (zb - za) * (bek.kgM2 ?? 1)) / 1e6 });
    if (folie) {                                      // folie binnen op het kader 45 × 45: klemlat over de volle breedte van de latten
      const x1 = xIn - g.nx * 1;
      for (const [a, c] of [[ua, ua + 45], [ub - 45, ub]]) klemLat('Klemlat luik', x1, -g.nx, a, c, za, zb);
      for (const [a, c] of [[za, za + 45], [zb - 45, zb]]) klemLat('Klemlat luik', x1, -g.nx, ua + 45, ub - 45, a, c);
    }
    for (const y of [ua + 110, ub - 110]) b.beslag({ id: 'fonstergangjarn', pos: [xBuiten, y, zb + 1], n: [g.nx, 0, 0], as: [0, 0, 1], draaias: [0, 1, 0], pen: [xBuiten, y, zb + 1], maat: [90, 30, 2], label: 'luikscharnier', toelichting: 'buiten, blad op de luikregel en de kopregel' });
    b.beslag({ id: 'stormhake', pos: [xIn, ym, za], n: [-g.nx, 0, 0], as: [0, 0, 1], maat: [140, 20, 4], label: 'luikuitzetter (stormhaak)', toelichting: 'binnen, haak aan de luikregel, oog op de bovendorpel' });
    b.eind();
  }
  kasdeur(b, { xBuiten, nx: g.nx, dl, deurBlad, z0: z0d, z1: z1d, bekleding: bek, klem: folie ? ({ ua, ub, z0, z1, xIn }) => {
    // folie binnen op het raamwerk (45 × 70): klemlat midden op stijlen en regels, van binnenuit in het raamwerk
    const x1 = xIn - g.nx * 1;
    for (const [a, c] of [[ua + 12.5, ua + 57.5], [ub - 57.5, ub - 12.5]]) klemLat('Klemlat deur', x1, -g.nx, a, c, z0 + 12.5, z1 - 12.5);
    for (const [a, c] of [[z0 + 12.5, z0 + 57.5], [z1 - 57.5, z1 - 12.5]]) klemLat('Klemlat deur', x1, -g.nx, ua + 57.5, ub - 57.5, a, c);
  } : null });
}

// gevelbekleding en (folie) de klemlatten van één kopgevel
function gevelBekleding(b, k, { g, xg, xm, xBuiten }, { folie, klemLat, KL, KSCH }) {
  const { R, V, bek, dl, dr, got, luik, stroken, t, tl, ym, zK0, zo } = k;
  // gevelbekleding (convexe stukken: links en rechts van de deur, boven de deur)
  const vlak = (pts) => b.bekleding({ naam: `${bek.naam} kopgevel`, poly: pts.map(([y, z]) => [xBuiten, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: bek.t, kleur: bek.kleur, doorzicht: bek.doorzicht, kg: 0 });
  const boogPunten = (ya, yb) => {                  // buitenkant van de boog tussen ya en yb (van links naar rechts)
    const uit = []; const n = 24;
    for (let q = 0; q <= n; q++) { const y = ya + ((yb - ya) * q) / n; uit.push([y, V.zBuiten(y)]); }
    return uit;
  };
  // folie: rand op de buitenste deurpost (de klemlat daar blijft vrij van de opengaande deur); plaat: op de deurpost
  const pa = folie ? dl - 105 : dl - 35, pb = folie ? dr + 105 : dr + 35, y0g = ym - R, y1g = ym + R;
  vlak([[y0g, 0], [pa, 0], ...boogPunten(y0g, pa).reverse(), [y0g, ZC]].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
  vlak([[pb, 0], [y1g, 0], [y1g, ZC], ...boogPunten(pb, y1g).reverse().slice(1)].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 0.5));
  vlak([[pa, luik ? zK0 + 22.5 : zo + 35], [pb, luik ? zK0 + 22.5 : zo + 35], ...boogPunten(pa, pb).reverse()]);
  if (folie) {
    b.begin(`Klemlatten ${g.naam.toLowerCase()}`, `gevelfolie geklemd onder latten ${tl} × 45: gebogen over de buitenkant van de eindboog (met de dakfolie), recht langs de voetregel, de buitenste deurposten en ${luik ? 'de kopregel van het luik' : 'de bovendorpel'}`);
    // eindboog: gebogen lat op de buitenkant (over dak- en gevelfolie), in stukken ≤ 5 m (gotisch: per boogdeel)
    const dK = -1.5, totL = Array.from({ length: V.nS }, (_, s) => V.koord(s, dK - tl / 2)).reduce((a, c) => a + c, 0);
    const nSt = got ? 2 : Math.ceil(totL / 5000), grens = got ? [0, V.nokS, V.nS] : Array.from({ length: nSt + 1 }, (_, i) => Math.round((i * V.nS) / nSt));
    for (let k = 0; k < nSt; k++) {
      let kop = null; const Lst = Math.round(Array.from({ length: grens[k + 1] - grens[k] }, (_, i) => V.koord(grens[k] + i, dK - tl / 2)).reduce((a, c) => a + c, 0));
      for (let s = grens[k]; s < grens[k + 1]; s++) {
        const [A1, C1] = V.rand(xg, s, dK), [A2, C2] = V.rand(xg, s, dK - tl), as = norm([0, C1[1] - A1[1], C1[2] - A1[2]]);
        const d = b.deel({ naam: 'Klemlat eindboog', ...KL, poly: [A1, A2, C2, C1], n: [1, 0, 0], as, lengte: kop ? V.koord(s, dK - tl / 2) : Lst, opmerking: kop ? undefined : `lat ${tl} × 45 (gerept als de booglatten), koud mee over de eindboog gebogen, over dak- en gevelfolie op de buitenkant; om de ± ${KSCH} mm geschroefd` });
        if (kop) d.vervolgVan = kop; else { kop = d; d.gebogen = true; d.stroken = stroken; }
        b.schroef({ pos: V.opKoord(xm, s, dK - tl), dir: V.buitenFacet(s, 0).nOut.map((v) => -v), door: tl + 1.5, ontvang: t, inslag: 12, type: 'traskruv', label: 'klemlat–eindboog (folie)' });
      }
    }
    // recht: voetregel (onder de foliegrens), buitenste deurposten (tot de boog), bovendorpel of kopregel
    const x1 = xBuiten + g.nx * 1, hz = luik ? [zK0, zK0 + 45] : [zo + 12.5, zo + 57.5];
    klemLat('Klemlat voetregel', x1, g.nx, y0g, dl - 127.5, 12.5, 57.5);
    klemLat('Klemlat voetregel', x1, g.nx, dr + 127.5, y1g, 12.5, 57.5);
    for (const [a, c] of [[dl - 127.5, dl - 82.5], [dr + 82.5, dr + 127.5]]) {
      const top = Math.min(V.zBuiten(a), V.zBuiten(c)) - 3;
      klemLat('Klemlat deurpost', x1, g.nx, a, c, 12.5, hz[0]);
      klemLat('Klemlat deurpost', x1, g.nx, a, c, hz[1], top);
    }
    // over de kopregel: vrij van de luikscharnieren (± 25 mm naast elk scharnier)
    const vrij = luik ? [dl + 2 + 110, dr - 2 - 110] : [];
    const yy = [dl - 127.5, ...vrij.flatMap((y) => [y - 25, y + 25]), dr + 127.5];
    for (let i = 0; i < yy.length; i += 2) klemLat(luik ? 'Klemlat kopregel' : 'Klemlat bovendorpel', x1, g.nx, yy[i], yy[i + 1], hz[0], hz[1]);
    b.eind();
  }
}

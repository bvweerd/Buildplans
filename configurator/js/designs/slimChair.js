// Stoel met slanke rug: de rugstijlen staan binnen de achterpoten (de rug is niet breder dan de zitting), zoals bij
// de meeste gekochte keukenstoelen; de rugplanken zijn even breed als de zitting. Naast de gewone `stoel` (rugstijlen buiten de poten).
//  - achterpoten lopen door tot de bovenkant van de zitting (kopse kant gelijk met de zitting, randen gebroken);
//  - rugstijl 45 × 45 tegen de binnenkant van de achterpoot, van buiten door de poot geschroefd (verzonken, gestopt
//    met een houtplugje) en verlijmd; bovenkant achter afgeschuind;
//  - achterzarge tussen de rugstijlen (schuin geschroefd + lijm), zij- en voorzarges met hoekklossen;
//  - zitting verlijmd op hoekbalkjes; achter een gerepte strook tussen de stijlen (de uitsparing voor de stijlen).
import { parseSize } from '../core/catalogue.js';
import { rad, norm } from '../core/geo.js';
import { axes, cornerBlock, distribution } from '../blocks/basis.js';
import { finishParameter } from '../blocks/parameters.js';

export default {
  id: 'slimChair',
  category: 'Kitchen & dining',
  name: 'Chair with slender back',
  sv: 'Köksstol',
  outside: false,
  description: 'Dining chair with the back stiles inside the rear legs: the back boards are as wide as the seat and the chair looks slimmer. Rear legs up into the seat, glued seat, angled back; no visible screws (wood plugs on the outside of the rear legs).',
  parameters: [
    { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: 400, max: 520, step: 10, defaultValue: 440 },
    { id: 'depth', label: 'Seat depth', group: 'Dimensions', type: 'number', unit: 'mm', min: 380, max: 480, step: 10, defaultValue: 420 },
    { id: 'height', label: 'Seat height', group: 'Dimensions', type: 'number', unit: 'mm', min: 420, max: 480, step: 10, defaultValue: 450 },
    { id: 'backAngle', label: 'Back angle', group: 'Dimensions', type: 'number', unit: '°', min: 95, max: 110, step: 1, defaultValue: 103, hint: 'angle between seat and back' },
    { id: 'backHeight', label: 'Backrest height', group: 'Dimensions', type: 'number', unit: 'mm', min: 250, max: 500, step: 10, defaultValue: 380, hint: 'along the back, from the seat' },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural'],
  fixMat: () => 'galvanised',

  build(p, b) {
    const A = axes(b);
    const pp = 45, leg = '45x45', apron = '21x69', tz = 21, wz = 69, recess = 5, ov = 15, tt = 21;
    const X = p.width / 2, H = p.height, hp = H - tt, zS = hp - wz;   // zS: onderkant zarges = onderkant rugstijl
    const Ys0 = -p.depth / 2, yo = p.depth / 2, Yv = Ys0 + ov;          // voorkant zitting, achterkant, voorkant voorpoot
    const beta = rad(p.backAngle - 90), tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
    const wh = pp / cb;                                                    // horizontale breedte van de schuine stijl
    const frontFace = (z) => yo - pp + (z - hp) * tb;                       // voorkant rugstijl: bij de zarge gelijk met de poot
    const kd = pp - tz - recess;                                            // hoekklos binnen de schaduw van de poot (19)
    const zk = hp - 33;                                                    // hoekklossen eindigen onder de hoekbalkjes
    const cleatExtra = { rip: kd, ripCuts: 1 };
    const xIn = X - recess - tz;                                            // binnenkant zijzarge
    // achterzarge: binnen het deel van de stijl dat over de hele zargehoogte bestaat
    const ya1 = frontFace(zS) + wh - 1, ya0 = ya1 - tz;
    if (ya0 < frontFace(hp) + 0.5) { b.message('error', 'Back angle too large for the rear apron between the stiles.'); b.abort(); return; }

    // ---- zijframes: voorpoot + achterpoot + zijzarge, rugstijl tegen de achterpoot ----
    const nr0 = 60 / cb, rp = '21x95', { t: tr, w: wr } = parseSize(rp), sp = 10;
    const nr = Math.max(2, Math.floor((p.backHeight - 60 + sp) / (wr + sp)));
    const backTop = H + (nr0 + nr * (wr + sp) - sp) * cb;
    const plugs = [];
    for (const s of [1, -1]) {
      b.begin('Side frame with back stile', 'front leg, rear leg and side apron with corner blocks; back stile inside against the rear leg (glue + wood plugs)');
      const xp = s > 0 ? X - pp : -X;
      b.block({ name: 'Front leg', section: leg, min: [xp, Yv, 0], max: [xp + pp, Yv + pp, hp], chamfer: { direction: [0, 0, -1], size: 3 }, remark: 'edges lightly rounded, bottom chamfered 3 mm all round' });
      b.block({ name: 'Rear leg', section: leg, min: [xp, yo - pp, 0], max: [xp + pp, yo, H], chamfer: [{ direction: [0, 0, -1], size: 3 }, { direction: [0, 0, 1], size: 2 }], remark: 'to the top of the seat; end grain chamfered 2 mm at the top' });
      const xz = s > 0 ? xIn : -xIn - tz;
      b.block({ name: 'Side apron', section: apron, min: [xz, Yv + pp, zS], max: [xz + tz, yo - pp, hp], remark: `${recess} mm back from the outside of the legs` });
      for (const [ya, e] of [[Yv + pp, -1], [yo - pp - 45, 1]]) {
        const xa = s > 0 ? xIn - kd : -xIn;
        cornerBlock(A, { from: [xa, ya, zS], to: [xa + kd, ya + 45, zk], extra: cleatExtra, targets: [{ dir: [s, 0, 0], thickness: tz, label: 'block–apron' }, { dir: [0, e, 0], thickness: pp, label: 'block–leg' }] });
      }
      // rugstijl binnen tegen de achterpoot; bovenkant achter afgeschuind (c = 12)
      const xs = s > 0 ? X - 2 * pp : -X + pp, c = 12;
      const F = [frontFace(backTop), backTop], Bk = [F[0] + pp * cb, F[1] - pp * sb];
      const P = (yz) => [xs, yz[0], yz[1]];
      b.part({ name: 'Back stile', section: leg, poly: [P([frontFace(zS), zS]), P([frontFace(zS) + wh, zS]), P([Bk[0] - c * sb, Bk[1] - c * cb]), P([Bk[0] - c * cb, Bk[1] + c * sb]), P(F)], n: [1, 0, 0], as: norm([0, tb, 1]), length: (backTop - zS) / cb, angleA: p.backAngle - 90, angleB: 0, remark: `bottom at ${p.backAngle - 90}° (horizontal when installed), top square with the rear corner chamfered 12 mm; inside against the rear leg` });
      // van buiten door de achterpoot in de stijl, verzonken en gestopt (houtplugje) + lijm
      for (const z of [zS + 15, (zS + H) / 2, H - 15]) {
        const y0 = Math.max(frontFace(z), yo - pp) + 8, y1 = Math.min(frontFace(z) + wh, yo) - 8;
        b.screw({ pos: [s * X, (y0 + y1) / 2, z], dir: [-s, 0, 0], through: pp, insertion: 25, type: 'structuralScrew5', label: 'rear leg–back stile (from outside, countersunk + wood plug, + glue)' });
        plugs.push(z);
      }
      b.glueLineStrokeLine([s * (X - pp), yo - pp / 2, zS], [s * (X - pp), yo - pp / 2, H]);
      b.glue(1);
      b.end();
    }
    b.article('woodDowel', plugs.length, 'wood plugs Ø10 over the countersunk screws in the rear legs (glue in, plane flush)');

    // ---- voorzarge (hoekklossen) en achterzarge tussen de stijlen (schuin geschroefd) ----
    b.block({ name: 'Front apron', section: apron, min: [-(X - pp), Yv + recess, zS], max: [X - pp, Yv + recess + tz, hp] });
    for (const e of [1, -1]) {
      const xa = e > 0 ? X - pp - 45 : -(X - pp);
      cornerBlock(A, { from: [xa, Yv + recess + tz, zS], to: [xa + 45, Yv + recess + tz + kd, zk], extra: cleatExtra, targets: [{ dir: [0, -1, 0], thickness: tz, label: 'block–apron' }, { dir: [e, 0, 0], thickness: pp, label: 'block–leg' }] });
    }
    const xa = X - 2 * pp;
    b.block({ name: 'Rear apron', section: apron, min: [-xa, ya0, zS], max: [xa, ya1, hp], remark: 'between the back stiles; ends skew-screwed + glue' });
    for (const e of [1, -1]) for (const z of [zS + 20, hp - 20]) {
      const d = norm([e, 0.3, 0]);
      b.screw({ pos: [e * (xa - 32), ya0, z], dir: d, through: 33, insertion: 30, type: 'structuralScrew5', label: 'rear apron–back stile (skew-screwed, + glue)' });
    }
    b.glue(2);

    // ---- hoekbalkjes 21 × 33 onder de zitting (zij en voor); de zitting wordt er van onderaf door geschroefd ----
    const hb = (name, min, max, dir, n, lang) => {
      b.block({ name, section: '21x33', min, max, remark: 'against the apron, top flush; glue and screw' });
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        const pos = lang ? [min[0] + f * (max[0] - min[0]), dir[1] > 0 ? min[1] : max[1], hp - 16.5] : [dir[0] > 0 ? min[0] : max[0], min[1] + f * (max[1] - min[1]), hp - 16.5];
        b.screw({ pos, dir, through: 21, insertion: 14, type: 'woodScrew', label: 'corner cleat–apron (+ glue)' });
      }
    };
    const yhb1 = frontFace(hp - 33) - 2;                                   // vrij van de schuine rugstijl
    for (const s of [1, -1]) {
      const x0 = s > 0 ? xIn - 21 : -xIn;
      hb('Side corner cleat', [x0, Yv + recess + tz + 21, hp - 33], [x0 + 21, yhb1, hp], [s, 0, 0], 2, false);
    }
    hb('Front corner cleat', [-(xIn - 21), Yv + recess + tz, hp - 33], [xIn - 21, Yv + recess + tz + 21, hp], [0, -1, 0], 3, true);

    // ---- zitting: verlijmde planken over de volle breedte tot de achterpoten, strook tussen de stijlen ----
    b.begin('Seat', 'boards glued, at the back a ripped strip between the back stiles; screwed from below');
    const pl = distribution(Ys0, yo - pp, 95, 0, 'full');
    for (const q of pl) {
      b.block({ name: 'Seat board', visible: 'upper', glued: true, section: '21x95', rip: q.rip, ripCuts: q.rip ? 1 : 0, min: [-X, q.a0, hp], max: [X, q.a1, H], remark: 'glued; front and sides rounded' });
      for (const s of [1, -1]) {
        const lo = Math.max(q.a0, Yv + recess + tz + 21) + 12, hi = Math.min(q.a1, yhb1) - 12;
        if (hi < lo) continue;
        const ys = hi - lo > 30 ? [lo, hi] : [(lo + hi) / 2];
        for (const y of ys) b.screw({ pos: [s * (xIn - 10.5), y, hp - 33], dir: [0, 0, 1], through: 33, insertion: 12, type: 'woodScrew', label: 'corner cleat–seat (from below)' });
      }
      if (q.a0 < Yv + recess + tz + 21) for (const x of [-(xIn - 21) / 2, (xIn - 21) / 2]) b.screw({ pos: [x, Yv + recess + tz + 10.5, hp - 33], dir: [0, 0, 1], through: 33, insertion: 12, type: 'woodScrew', label: 'corner cleat–seat (from below)' });
    }
    b.block({ name: 'Rear seat strip', visible: 'upper', glued: true, section: '21x95', rip: pp, ripCuts: 1, min: [-xa, yo - pp, hp], max: [xa, yo, H], remark: `ripped to ${pp} mm; fills the seat between the back stiles, glued to the rear seat board` });
    for (const x of [-xa / 2, 0, xa / 2]) b.screw({ pos: [x, (ya0 + Math.min(ya1, yo)) / 2, zS], dir: [0, 0, 1], through: wz, insertion: 11, type: 'structuralScrew5', label: 'rear apron–seat strip (from below)' });
    b.glue(2);
    b.end();

    // ---- rugplanken vóór de stijlen, van achteren geschroefd ----
    const d = [0, sb, cb], nV = [0, -cb, sb], XR = X;                    // rug even breed als de zitting (boven de zitting zit de poot er niet)
    for (let i = 0; i < nr; i++) {
      const sa = nr0 + i * (wr + sp), se = sa + wr;
      const Q = (s2, x) => [x, frontFace(H) + s2 * d[1] + nV[1] * tr, H + s2 * d[2] + nV[2] * tr];
      b.part({ name: 'Back board', visible: 'front', section: rp, poly: [Q(sa, -XR), Q(sa, XR), Q(se, XR), Q(se, -XR)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], length: 2 * XR, remark: i === nr - 1 ? 'top rounded' : 'edges lightly rounded' });
      const sm = (sa + se) / 2;
      for (const s of [1, -1]) for (const f of [-0.22, 0.22]) {
        const ss = sm + f * wr;
        const front = [s * (X - 1.5 * pp), frontFace(H) + ss * d[1] + nV[1] * tr, H + ss * d[2] + nV[2] * tr];
        b.screw({ pos: front.map((v, k) => v - nV[k] * (tr + pp)), dir: nV, through: pp, receive: tr, insertion: tr - 6, type: 'structuralScrew5', label: 'back stile–back board (from behind)' });
      }
    }
    b.bending({ name: 'Back board (leaning back)', L: 2 * (X - 1.5 * pp), t: tr, w: wr, n: 2, P: 400 });
    b.bending({ name: 'Seat (person 100 kg)', L: 2 * (xIn - 10.5), t: tt, w: yo - pp - Ys0, n: 1, P: 1000 });
    b.tilt({ name: 'leaning back (20 kg horizontally against the back, with a person of 80 kg)', P: 200, armLoad: backTop, armWeight: Math.max(1, yo), extraKg: 80, advice: 'Smaller back angle or lower back.' });

    // ---- maten en info ----
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, Ys0, 0], [0, yo, 0], 'h', 'lower', 0);
    b.size('side', [0, yo + 150, 0], [0, yo + 150, backTop], 'v', 'right', 0);
    b.text('side', [0, frontFace(H) + 60, H + 90], `${p.backAngle}°`);
    b.infoLine('Back', `${nr} boards ${rp.replace('x', ' × ')} as wide as the seat, ${p.backAngle}° to the seat, top at ${Math.round(backTop)} mm`);

    b.step('Cut legs, aprons, corner blocks (45 × 45 ripped to 19), corner cleats 21 × 33, seat boards and back parts. Back stiles: bottom at the back angle, top square and chamfer the rear corner 12 mm.');
    b.step('Glue the seat boards into a panel (clamps) and glue the ripped strip at the back between the stiles against it; sand flat and round over the front and sides.');
    b.step('Side frames: front leg, rear leg and side apron (5 mm back) with corner blocks. Glue the back stile inside against the rear leg (bottom flush with the apron, front at the apron flush with the leg) and screw from outside through the leg: drill countersunk Ø10, glue a wood plug in and plane flush.');
    b.step('Set the front apron with corner blocks between the front legs and the rear apron between the back stiles (glue, 2 skew screws per side). Glue and screw the corner cleats against the aprons.');
    b.step('Lay the seat on it and screw from below through the corner cleats and the rear apron. Then screw the back boards from behind through the back stiles, from bottom to top with 10 mm spacers.');
  },
};

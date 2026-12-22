// Overkapping: fundering en staanders, ringbalken, balklaag met afschotlatten, en de korbelen.
import { knee } from '../../blocks/brace.js';
import { P, RB, RBT, RBH, KNEE, MAXL, kskr } from './sizes.js';

/** Staanders op paalvoeten en betonpoeren. */
export function foundation(c) {
  const { b, hP, posts } = c;
  for (const [x0, y0] of posts.values()) {
    b.block({ name: 'Upright', section: '150x150', min: [x0, y0, 0], max: [x0 + P, y0 + P, hP], chamfer: { direction: [0, 0, -1], size: 5 }, remark: 'foot clear of the ground on a post base; seal the end grain at the bottom' });
    b.hardware({ id: 'postShoe', pos: [x0 + 75, y0 + 75, 0], n: [0, 0, -1], as: [1, 0, 0], size: [150, 150, 5], label: 'post base', explanation: 'post on the concrete footing' });
  }
  b.article('concreteFooting', posts.size, `${posts.size} footings to below the frost line, with base plate and weight as in the info (Footing per post), cast in the post base with its anchor rod`);
}

/** Ringbalken voor/achter, kopbalken (ook de tussenwand van de berging) en de balken van de vleugel. */
export function ringBeams(c) {
  const { b, L, D, hP, ov, zR, shed, wing, frontX, backX, wingX, wingY, jSlide, posts } = c;
  const towardCentreOf = (list) => list.map((x) => x + P / 2);
  const segments = (s0, s1, centra) => {
    const out = []; let s = s0;
    while (s1 - s > MAXL) {
      const c2 = centra.filter((c3) => c3 > s + 500 && c3 - s <= MAXL).pop();
      if (c2 === undefined) break;
      out.push([s, c2]); s = c2;
    }
    out.push([s, s1]);
    return out;
  };
  // ringbalk langs x: band y0..y0+70; palen (linkerkant) xs; op elke paal vastschroeven
  const ringX = (name, y0, x0, x1, xs) => {
    const cs = towardCentreOf(xs);
    const seg = segments(x0, x1, cs);
    for (const [a, c2] of seg) {
      b.block({ name, section: RB, min: [a, y0, hP], max: [c2, y0 + RBT, zR], chamfer: seg.length === 1 ? { direction: [0, 0, -1], size: 40 } : undefined, remark: seg.length > 1 ? 'butt joint on the centre of a post; chamfer the ends at the roof edge at 45°' : undefined });
      for (const cx of cs) {
        if (cx < a - 1 || cx > c2 + 1) continue;
        const x = Math.abs(cx - a) < 1 ? cx + 35 : Math.abs(cx - c2) < 1 ? cx - 35 : cx;
        b.screw({ pair: true, pos: [x, y0 + RBT / 2, zR], dir: [0, 0, -1], through: RBH, receive: hP, insertion: 80, type: 'structuralScrew8', label: 'ring beam–upright' });
      }
    }
  };
  const ringY = (name, x0, y0, y1, ys, screwAt = true) => {
    b.block({ name, section: RB, min: [x0, y0, hP], max: [x0 + RBT, y1, zR] });
    if (screwAt) for (const cy of ys) if (cy > y0 + 10 && cy < y1 - 10) b.screw({ pair: true, pos: [x0 + RBT / 2, cy, zR], dir: [0, 0, -1], through: RBH, receive: hP, insertion: 80, type: 'structuralScrew8', label: 'end beam–upright' });
  };
  ringX('Front ring beam', 0, -ov, L + ov, frontX);
  ringX('Rear ring beam', D - RBT, -ov, L + ov, backX);
  ringY('Left end beam', 0, RBT, D - RBT, [110, D - 110]);
  ringY('Right end beam', L - RBT, RBT, D - RBT, [110, D - 110]);
  let xHead = null;
  if (shed) {
    xHead = shed.side === 'left' ? shed.xp + P - RBT : shed.xp;   // gelijk met de kant van het open deel
    ringY('Partition end beam', xHead, RBT, D - RBT, [110, D - 110]);
  }
  c.xHead = xHead;
  // hoekijzers aan de binnenkant van de ringbalk op de tussenpalen
  for (const [x0, y0] of posts.values()) {
    const corner = x0 < 1 || x0 > L - P - 1;
    if (corner) continue;
    if (y0 === 0) b.angleBracket({ c: [x0 + 75, RBT, hP], nA: [0, 0, 1], nB: [0, 1, 0], explanation: 'ring beam on intermediate post' });
    else if (Math.abs(y0 - (D - P)) < 1) b.angleBracket({ c: [x0 + 75, D - RBT, hP], nA: [0, 0, 1], nB: [0, -1, 0], explanation: 'ring beam on intermediate post' });
  }
  if (wing) {
    const { xa, xb, L2 } = wing;
    ringX('Wing ring beam', -L2, xa - ov, xb + ov, wingX);
    const ysW = towardCentreOf(wingY.filter((y) => y < -1));
    for (const [name, x0] of [['Wing side beam left', xa], ['Wing side beam right', xb - RBT]]) {
      ringY(name, x0, -L2 + RBT, 0, ysW.map((y) => (y < -L2 + P ? -L2 + 110 : y)));
      const atPost = jSlide < 0 && Math.abs((x0 === xa ? xa : xb - P) - wing.xj) < 1;
      if (atPost) {
        // rust op de aansluitpaal: van bovenaf in de paal schroeven, en tegen de ringbalk voor
        b.screw({ pair: true, pos: [x0 + RBT / 2, -40, zR], dir: [0, 0, -1], through: RBH, receive: hP, insertion: 80, type: 'structuralScrew8', label: 'wing side beam–connecting post' });
        b.screw({ pos: [x0 + RBT / 2, RBT, hP + 100], dir: [0, -1, 0], through: RBT, receive: L2, insertion: 120, type: 'structuralScrew8', label: 'ring beam–wing side beam' });
        continue;
      }
      b.hardware({ id: 'joistShoe', pos: [x0 + RBT / 2, 0, hP + RBH / 2], n: [0, -1, 0], as: [0, 0, 1], size: [RBH, RBT + 40, 2], label: 'joist hanger', explanation: 'wing side beam against the front ring beam' });
      b.screw({ pos: [x0 + RBT / 2, RBT, hP + 60], dir: [0, -1, 0], through: RBT, receive: L2, insertion: 120, type: 'structuralScrew8', label: 'ring beam–wing side beam (next to the joist hanger)' });
      b.screw({ pos: [x0 + RBT / 2, RBT, hP + 140], dir: [0, -1, 0], through: RBT, receive: L2, insertion: 120, type: 'structuralScrew8', label: 'ring beam–wing side beam (next to the joist hanger)' });
    }
  }
}

/** Balklaag op de ringbalken, met stormankers, en afschotlatten erop (hoog bij de voorlijn). */
export function joistLayer(c) {
  const { b, L, D, ov, zR, i, hMin, wing, inWingX, spacing, beam, bw, hR, zt, xHead } = c;
  const fixedB = [-ov, L + ov - bw, RBT / 2 - bw / 2, L - RBT / 2 - bw / 2];
  if (xHead !== null) fixedB.push(xHead + RBT / 2 - bw / 2);
  if (wing) fixedB.push(wing.xa + RBT / 2 - bw / 2, wing.xb - RBT / 2 - bw / 2, wing.xa - ov, wing.xb + ov - bw);
  const vs = [...new Set(fixedB.map((x) => Math.round(x * 10) / 10))].sort((a, c2) => a - c2);
  for (let k = 1; k < vs.length; k++) if (vs[k] - vs[k - 1] < bw + 10) b.message('warning', `Two joists lie close together (x = ${Math.round(vs[k - 1])} and ${Math.round(vs[k])}): move the wing or the storage a little.`);
  const beamX = [vs[0]];
  for (let k = 1; k < vs.length; k++) {
    const a = vs[k - 1], c2 = vs[k], n = Math.ceil((c2 - a) / spacing - 1e-9);
    for (let j = 1; j < n; j++) beamX.push(a + (j * (c2 - a)) / n);
    beamX.push(c2);
  }
  // afschot: hoog bij de voorlijn (y = 0 … 35), laag aan de buitenranden
  const yK = wing ? RBT / 2 : -ov;
  const fTop = hMin + (wing ? Math.max(D + ov - yK, wing.L2 + ov + yK) : D + ov - yK) * i;
  const fMain = (y) => fTop - Math.max(0, y - yK) * i;
  const fWing = (y) => fTop - Math.max(0, yK - y) * i;
  if (fTop > 140) b.adjusted(`Firring strips become ${Math.round(fTop)} mm high – choose less fall or a smaller depth.`);
  const pieces = [];   // {x, y0, y1, f}
  for (const x of beamX) {
    const vl = inWingX(x, x + bw);
    pieces.push({ x, y0: vl ? yK : -ov, y1: D + ov, f: fMain, name: 'Joists' });
    if (vl) pieces.push({ x, y0: -wing.L2 - ov, y1: yK, f: fWing, name: 'Wing joists' });
  }
  const supportY = [RBT / 2, D - RBT / 2, ...(wing ? [-wing.L2 + RBT / 2] : [])];
  for (const s of pieces) {
    const d = b.block({ name: s.name, section: beam, min: [s.x, s.y0, zR], max: [s.x + bw, s.y1, zt], chamfer: { direction: [0, 0, -1], size: 0.01 } });
    d.remark = 'ends square; front and back are covered by the fascia';
    for (const yc of supportY) {
      if (yc < s.y0 - 1 || yc > s.y1 + 1) continue;
      const y = Math.abs(yc - s.y0) < 1 ? yc + 17 : Math.abs(yc - s.y1) < 1 ? yc - 17 : yc;
      b.screw({ pos: [s.x + bw / 2, y, zt], dir: [0, 0, -1], through: hR, receive: RBH, insertion: 70, type: kskr(hR + 70), label: 'beam–ring beam' });
      const side = s.x + bw / 2 < L / 2 ? 1 : -1;
      b.angleBracket({ c: [side > 0 ? s.x + bw : s.x, y, zR], nA: [0, 0, 1], nB: [side, 0, 0], explanation: 'storm anchor: joist on ring beam' });
    }
    // balken op een kopbalk (zelfde lijn): om de ± 600 vastzetten
    const atHead = [[RBT / 2, 0], [L - RBT / 2, L - RBT], ...(xHead !== null ? [[xHead + RBT / 2, xHead]] : []), ...(wing ? [[wing.xa + RBT / 2, wing.xa], [wing.xb - RBT / 2, wing.xb - RBT]] : [])];
    for (const [cx, kx] of atHead) {
      if (Math.abs(s.x + bw / 2 - cx) > 1) continue;
      const ky0 = Math.max(s.y0, kx === wing?.xa || kx === wing?.xb - RBT ? (s.name === 'Wing joists' ? -wing.L2 + RBT : 1e9) : RBT), ky1 = Math.min(s.y1, s.name === 'Wing joists' ? 0 : D - RBT);
      if (ky1 - ky0 < 400) continue;
      const n = Math.ceil((ky1 - ky0) / 700);
      for (let j = 1; j < n; j++) b.screw({ pos: [cx, ky0 + (j * (ky1 - ky0)) / n, zt], dir: [0, 0, -1], through: hR, receive: RBH, insertion: 70, type: kskr(hR + 70), label: 'beam–end beam' });
    }
    // afschotlat
    if (i > 0) {
      const ys = [s.y0, ...(yK > s.y0 + 1 && yK < s.y1 - 1 ? [yK] : []), s.y1];
      const top = ys.map((y) => [s.x, y, zt + s.f(y)]).reverse();
      const poly = [[s.x, s.y0, zt], [s.x, s.y1, zt], ...top];
      const fmax = Math.max(...ys.map(s.f)), fmin = Math.min(...ys.map(s.f));
      b.part({ name: 'Firring strip', section: '50x150', poly, n: [1, 0, 0], as: [0, 1, 0], length: s.y1 - s.y0, rip: Math.ceil(fmax), ripCuts: 1, remark: `wedge ${Math.round(fmax)} → ${Math.round(fmin)} mm (one board 50 × 150 gives two)` });
      const n = Math.max(2, Math.ceil((s.y1 - s.y0) / 800));
      for (let j = 0; j < n; j++) {
        const y = s.y0 + 150 + (j * (s.y1 - s.y0 - 300)) / (n - 1), f = s.f(y);
        b.screw({ pos: [s.x + bw / 2, y, zt + f], dir: [0, 0, -1], through: f, receive: hR, insertion: 50, type: kskr(f + 50), label: 'firring strip–beam' });
      }
    }
  }
  const zTopF = (f) => zt + f;                        // bovenkant afschotlat / balk
  Object.assign(c, { beamX, yK, fTop, fMain, fWing, pieces, zTopF });
}

/** Korbelen tussen staander en ringbalk in elk open vak, in beide richtingen. */
export function knees(c) {
  const { b, L, D, hP, wing: W, frontX, backX, wingX, wingYSide, walls, YFront, YBack, ALeft, ARight, Avv, Avl, Avr } = c;
  const reach = 600;
  // lijnen met ringbalk: as 'x' of 'y', band (vlak van de korbeel), palen langs de lijn, open vakken
  const closed = (strokeLineA, a, c2) => walls.some((w) => w.A === strokeLineA && w.u0 <= a + 1 && w.u1 >= c2 - 1);
  const kneeStrokeLine = ({ along, surface, positions, strokeLineA }) => {
    const s = [...positions].sort((a, c2) => a - c2);
    for (let k = 0; k + 1 < s.length; k++) {
      const a = s[k] + P, c2 = s[k + 1];                  // vrije ruimte tussen twee palen
      if (strokeLineA && closed(strokeLineA, a, c2)) continue;
      const r = Math.min(reach, (c2 - a) / 2 - 50);
      if (r < 350) continue;
      for (const [face, side] of [[a, 1], [c2, -1]]) {
        const zt2 = hP;
        const Q = (dd, z) => (along === 'x' ? [face + side * dd, surface, z] : [surface, face + side * dd, z]);
        const nrm = along === 'x' ? [0, 1, 0] : [1, 0, 0];
        // door de korbeel heen (haaks op paal en balk), niet in de kopse kant: twee schroeven per eind
        knee(b, { size: KNEE, corner: Q(0, zt2), post: [0, 0, -1], beam: along === 'x' ? [side, 0, 0] : [0, side, 0], r, n: nrm, remark: 'cut square to post and ring beam (45°), bottom chamfered',
          fastening: { spread: [-12, 12], post: { receive: P, insertion: 70, type: 'structuralScrew5', label: 'knee brace–upright (through the knee brace)' }, beam: { receive: RBH, insertion: 80, type: 'structuralScrew6', label: 'knee brace–ring beam (through the knee brace)' } } });
      }
    }
  };
  kneeStrokeLine({ along: 'x', surface: 10, positions: frontX, strokeLineA: YFront });
  kneeStrokeLine({ along: 'x', surface: D - 60, positions: backX, strokeLineA: YBack });
  kneeStrokeLine({ along: 'y', surface: 10, positions: [0, D - P], strokeLineA: ALeft });
  kneeStrokeLine({ along: 'y', surface: L - 60, positions: [0, D - P], strokeLineA: ARight });
  if (W) {
    kneeStrokeLine({ along: 'x', surface: -W.L2 + 10, positions: wingX, strokeLineA: Avv });
    kneeStrokeLine({ along: 'y', surface: W.xa + 10, positions: wingYSide(W.xa), strokeLineA: Avl });
    kneeStrokeLine({ along: 'y', surface: W.xb - 60, positions: wingYSide(W.xb - P), strokeLineA: Avr });
  }
}

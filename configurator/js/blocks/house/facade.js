// Outside of the timber-framed buildings: battens (ventilated gap), horizontal ytterpanel and corner boards.
import { clip, distribution, partsAlong } from '../basis.js';
import { inside } from '../../core/geo.js';
import { lengths, RIDGE } from './common.js';

/**
 * Cladding of one side: horizontal ytterpanel 22 × 95, interrupted at the openings; the gable runs up to the råspont. Every board
 * is screwed into the timber that is really behind it.
 */
function clothe(c, A, u0, u1, open, { facade = null, supports = [] } = {}) {
  const { b, ta, tP, tF, gap = 0, yw, zV, zTop, hS, ca, zU, zRidge, zC0, Y, PANEL } = c;
  const vs = 12 - gap, zCtop = zU(Y) - 1;                     // front/rear: up to the rafters
  const zMax = facade ? zRidge : zCtop;
  for (const [nr, q] of distribution(zC0, zMax, 95, 0, 'full').entries()) {
    const za = q.a0, zb = q.a1;
    // width of the row (side gable: up to the rafters)
    let row = [[u0, za], [u1, za], [u1, zb], [u0, zb]];
    if (facade) { row = clip(row, [ta, 1], zTop + yw * ta + hS / ca); row = clip(row, [-ta, 1], zTop + yw * ta + hS / ca); }   // gable: up to the råspont
    if (row.length < 3 || gap && facade && (zRidge - 25 - (za + zb) / 2) / ta < RIDGE + 15) continue;   // too narrow for the battens beside the ridge: the bargeboards cover it
    const ru0 = Math.min(...row.map((r) => r[0])), ru1 = Math.max(...row.map((r) => r[0]));
    if (ru1 - ru0 < 60) continue;
    // interrupt at openings
    let pieces = [[ru0, ru1]]; const strips = [];
    for (const o of open) {
      const oz0 = zV + o.z0, oz1 = zV + o.z1;
      if (zb <= oz0 || za >= oz1) continue;
      // a row that is only partly in the opening: the board is notched (drawn as a strip above or below it)
      if (c.notch) for (const [z0, z1] of [[za, oz0], [oz1, zb]]) if (z1 - z0 >= 25) strips.push([o.u0, o.u1, z0, z1]);
      pieces = pieces.flatMap(([s0, s1]) => (s1 <= o.u0 || s0 >= o.u1 ? [[s0, s1]] : [[s0, o.u0], [o.u1, s1]].filter(([c0, c1]) => c1 - c0 > 40)));
    }
    for (const [s0, s1, z0 = za, z1 = zb] of [...pieces.flatMap(([a, e]) => lengths(a, e, supports, nr)), ...strips]) {
      const j0 = supports.includes(s0) ? 8 : 15, j1 = supports.includes(s1) ? 8 : 15;   // at a joint the board only has half a stud
      const strip = z1 - z0 < zb - za - 0.01;
      let poly = clip(clip(row, [-1, 0], -s0), [1, 0], s1);
      if (strip) poly = clip(clip(poly, [0, -1], -z0), [0, 1], z1);
      if (poly.length < 3 || !strip && Math.max(...poly.map((q2) => q2[1])) - Math.min(...poly.map((q2) => q2[1])) < 40) continue;   // slivers in the ridge: the bargeboard covers those
      A.part('Cladding board', '22x95', poly.map(([u, z]) => [u, -tF, z]), [0, 1, 0], [1, 0, 0], { ...PANEL, rip: strip ? z1 - z0 : q.rip, ripCuts: strip || q.rip ? 1 : 0, works: true, length: s1 - s0, remark: strip ? 'above or below an opening: in one piece with the board beside it where you can (notch)' : 'horizontal cladding, tongue up' });
      const zs = poly.map((q2) => q2[1]), zc = (Math.min(...zs) + Math.max(...zs)) / 2;   // centre of this piece (sloping gable!)
      // screws into what is behind the board: one per stud/rail, every ± 400 in a horizontal beam; search at the centre of the board, or
      // a little above/below when that falls exactly on a seam between two rails
      const search = (zz) => {
        const at = partsAlong(b, A.p(s0, vs, zz), A.p(s1, vs, zz), [], /^(?!Roof boarding|Bargeboard)/);
        if (!at) return [];
        let run = null; const runs = [];
        for (let u = s0 + j0; u <= s1 - j1; u += j0 + j1 < 30 ? 2.5 : 5) {
          const strip = clip(clip(poly, [1, 0], u + 12), [-1, 0], -(u - 12));
          const inBoard = strip.some(([, z]) => z >= zz + 12) && strip.some(([, z]) => z <= zz - 12);
          const d = inBoard ? at(A.p(u, vs, zz)) : null;
          if (d && run && run.d === d) run.u1 = u; else { if (run) runs.push(run); run = d ? { d, u0: u, u1: u } : null; }
        }
        if (run) runs.push(run);
        return runs.filter((r) => r.u1 - r.u0 >= (r.u0 < s0 + 16 && j0 < 15 || r.u1 > s1 - 16 && j1 < 15 ? 10 : 20));
      };
      let zz = zc, runs = [];
      // through a batten the point just reaches the frame: not at the height of the floorboards, it could end in a gap between them
      const aside = gap && !c.slab && zc > zV - 32 && zc < zV + 4 ? [zV - 34 - zc, zV + 6 - zc] : [];
      for (const dz of [...aside, 0, 10, -10, 18, -18]) { runs = search(zc + dz); zz = zc + dz; if (runs.length) break; }
      for (const r of runs) {
        const n = Math.max(1, Math.round((r.u1 - r.u0) / 400));
        // under the eaves a rafter tail can hang in the way of the drill: then just beside it
        const open = (u) => !b.parts.some((d) => d.name === 'Roof rafter' && inside(d, A.p(u, -tF - 70, zz), 5)), beside = (u) => [u, u - 40, u + 40].find((x) => x > r.u0 && x < r.u1 && open(x)) ?? u;
        for (let i = 0; i < n; i++) A.screw([beside(r.u0 + ((i + 0.5) * (r.u1 - r.u0)) / n), -tF, zz], [0, 1, 0], { through: tP, receive: 40, insertion: 30, type: 'deckScrew', label: 'cladding board–rail (countersunk)' });
      }
    }
  }
}

/**
 * Upright battens 28 × 45 on the studs (ventilated gap behind the cladding of an insulated wall): on every full stud, beside and
 * above/below every opening and on the gable rails; `extra`: u of the corner studs of the neighbouring walls.
 * c.battenFoot: height of the lowest screw above the end of the batten, when the floor frame is so low that it would hit the floorboards.
 */
function battens(c, A, name, open, rails = [], extra = []) {
  const { b, ts, gap, zV, zTop, zC0, zU, yw, hS, ca, ta, Y } = c, ld = c.members.get(name), gable = rails.length > 0;
  const lay = (u0, z0, z1, slope = false) => {
    if (z1 - z0 < 60) return;
    let poly = [[u0, z0], [u0 + ts, z0], [u0 + ts, z1], [u0, z1]];
    if (slope) for (const s of [-1, 1]) poly = clip(poly, [s * ta, 1], zTop + yw * ta + hS / ca - 2);
    const top = Math.max(...poly.map((q) => q[1]));
    A.part('Cladding batten', '28x45', poly.map(([u, z]) => [u, -gap, z]), [0, 1, 0], [0, 0, 1], { groups: ['batten'], length: top - z0, remark: 'upright on the stud, keeps the ventilated gap open' });
    const n = Math.max(2, Math.ceil((top - z0 - 160) / 500) + 1), e = Math.min(80, (top - z0) / 4);
    for (let i = 0; i < n; i++) { const z = !i && c.battenFoot && z0 === zC0 ? z0 + c.battenFoot : z0 + e + (i * (top - z0 - 2 * e)) / (n - 1); A.screw([u0 + ts / 2 + (i % 2 ? 7 : -7), -gap, z], [0, 1, 0], { through: gap, receive: 45, insertion: 42, type: 'structuralScrew5', label: 'batten–stud' }); }
  };
  const top = gable ? zTop - 2 : zU(Y) - 2, full = new Set(ld.filter((m) => !m.h && m.z1 - m.z0 > (zTop - zV) * 0.8 && open.every((o) => m.u1 < o.u0 - 10 || m.u0 > o.u1 + 10)).map((m) => m.u0));
  for (const o of open) for (const u of [o.u0 - ts, o.u1, ...((o.jacks ?? 1) > 1 ? [o.u0 - 2 * ts, o.u1 + ts] : [])]) full.add(u);
  for (const u of new Set([...full, ...extra].map((v) => Math.round(v * 10) / 10))) lay(u, zC0, top);
  for (const o of open) {
    for (const m of ld) if (!m.h && m.u0 > o.u0 + 1 && m.u1 < o.u1 - 1) { if (m.z0 > zV + o.z1 - 1) lay(m.u0, zV + o.z1, top); else lay(m.u0, zC0, zV + o.z0); }
    // under a door on a timber floor: on the edge beam
    if (o.kind !== 'window') for (let n = Math.ceil((o.u1 - o.u0) / 600), i = 1; i < n; i++) lay(o.u0 + (i * (o.u1 - o.u0)) / n - ts / 2, zC0, zV + o.z0);
    // no cripple in reach: a batten on the middle of the header, so no board spans more than 600 mm
    const in_ = ld.filter((m) => !m.h && m.u0 > o.u0 + 1 && m.u1 < o.u1 - 1 && m.z0 > zV + o.z1 - 1);
    const mid = (o.u0 + o.u1 - ts) / 2;
    if (!in_.length) lay(mid, zV + o.z1, top);
    if (o.kind === 'window' && !ld.some((m) => !m.h && m.u0 > o.u0 + 1 && m.u1 < o.u1 - 1 && m.z1 < zV + o.z0 + 1)) lay(mid, zC0, zV + o.z0);
    o.above = [o.u0 - ts / 2, ...(in_.length ? in_.map((m) => m.u0 + ts / 2) : [(o.u0 + o.u1) / 2]), o.u1 + ts / 2];   // timber behind a casing
  }
  for (const r of rails) lay(r.u0, zTop, r.z1 + 400, true);
  // short ones on the rafters beside the ridge, behind the bargeboards
  if (gable) for (const s of [-1, 1]) lay(s * RIDGE - ts / 2, zU(RIDGE) + 20, zTop + 9999, true);
}

/** Cladding on all four sides and corner boards on the corners. */
export function facadeCladding(c) {
  const { b, X, Y, tP, tF, gap = 0, ws, yw, zV, zTop, ts, zU, zC0, openings, facadeMembers, YFront, YBack, ALeft, ARight, PANEL } = c;
  const { front, rear, left, right } = openings;
  if (gap) {
    const corners = [-yw, yw - ts];
    battens(c, YFront, 'front', front); battens(c, YBack, 'rear', rear);
    battens(c, ALeft, 'left', left, facadeMembers.left, corners); battens(c, ARight, 'right', right, facadeMembers.right, corners);
  }
  const studs = (name) => c.members.get(name).filter((m) => !m.h && m.z1 - m.z0 > (zTop - zV) * 0.8 && c.openings[name].every((o) => m.u1 < o.u0 - 10 || m.u0 > o.u1 + 10)).map((m) => m.u0 + ts / 2);
  clothe(c, YFront, -X + tP, X - tP, front, { supports: studs('front') });
  clothe(c, YBack, -X + tP, X - tP, rear, { supports: studs('rear') });
  clothe(c, ALeft, -Y + tP, Y - tP, left, { facade: facadeMembers.left });
  clothe(c, ARight, -Y + tP, Y - tP, right, { facade: facadeMembers.right });
  // corner boards (knutbrädor) 22 × 95 and 22 × 120 against each other: cover the end grain of the cladding
  const zHk = zU(Y + 22) - 2;                                  // corner boards: up to the rafters and bargeboard
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const xv = sx * X, yv2 = sy * Y, long = 22 + 22 + gap, type = gap ? 'structuralScrew5' : 'deckScrew';
    b.block({ name: 'Front corner board', section: '22x95', ...PANEL, min: [sx < 0 ? xv : xv - 95, sy < 0 ? yv2 - 22 : yv2, zC0], max: [sx < 0 ? xv + 95 : xv, sy < 0 ? yv2 : yv2 + 22, zHk] });
    b.block({ name: 'Side corner board', section: '22x120', ...PANEL, min: [sx < 0 ? xv - 22 : xv, sy < 0 ? yv2 - 22 : yv2 - 98, zC0], max: [sx < 0 ? xv : xv + 22, sy < 0 ? yv2 + 98 : yv2 + 22, zHk] });
    for (const z of [zV + ts + 150, (zV + zHk) / 2, zTop - ts - 150]) {   // into the corner stud (between bottom and top rail)
      b.screw({ pair: true, pos: [sx * (X - 47.5 - gap), sy * (Y + 22), z], dir: [0, -sy, 0], through: long, receive: ws, insertion: 35, type, label: 'corner board–corner stud' });
      b.screw({ pair: true, pos: [sx * (X + 22), sy * (Y - 60 - gap), z], dir: [-sx, 0, 0], through: long, receive: gap ? ts : ws, insertion: 35, type, label: 'corner board–corner stud' });
    }
  }
}

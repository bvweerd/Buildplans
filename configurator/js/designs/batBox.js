// Bat box with narrow crevices (summer roost) for a wall, a post or a tree: a flat stack of back, spacers, (partition, spacers)
// and front, all of råspont with the sawn face turned into the crevices, open underneath, with a landing board and a felt roof.
// Sizes: Naturskyddsföreningen "Så snickrar du en fladdermusholk" (rough untreated boards, entrance 20 mm), Naturvårdsverket
// "Holkar för fladdermöss" (untreated, preferably unplaned; 2–4 m high; at least two; free flight path); Bat Conservation
// advice gives 15–25 mm for the crevice. Advice, no rule.
import { distributeBoards } from '../blocks/distribute.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { dripEdge, roofCovering } from '../blocks/roof.js';
import { bevelledSurface } from '../blocks/basis.js';
import { rad } from '../core/geo.js';
import { template } from '../language.js';

const T = 20, W_BOARD = 120, SPACER = 45, PITCH = 10, LANDING = 150, RAISED = 30, CLUSTER = 60, ROOF = 22;

export default {
  id: 'batBox', name: 'Bat box', sv: 'Fladdermusholk', category: 'Garden & patio', outside: true,
  description: 'Flat crevice box for bats in the summer, for a wall or a tree: untreated boards with grooves to climb, one or two narrow chambers open underneath, a landing board below them and a roof with roofing felt.',
  parameters: [
    number('width', 'Width', 250, 400, 300),
    number('height', 'Height of the chambers', 350, 600, 450),
    { id: 'chambers', label: 'Chambers', group: 'Dimensions', type: 'choice', defaultValue: 'two', options: [{ value: 'two', label: 'two, behind each other (warmer and cooler)' }, { value: 'one', label: 'one' }] },
    { id: 'crevice', label: 'Width of the crevice', group: 'Dimensions', type: 'choice', defaultValue: '20', options: [{ value: '17', label: '17 mm – small species (pipistrelle, small mouse-eared bats)' }, { value: '20', label: '20 mm – also the northern bat' }], hint: 'never wider than 25 mm: bats want the boards to touch back and belly' },
    fixMatParameter('stainless_a2'),
    finishParameter('none'),
  ],
  groups: () => ['panel'],
  build(p, b) {
    const W = p.width, H = p.height, g = Number(p.crevice), two = p.chambers === 'two';
    const a = rad(PITCH), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
    // layers from the front (y = 0) to the back
    const kinds = two ? ['front', 'spacer', 'partition', 'spacer', 'back'] : ['front', 'spacer', 'back'];
    let y = 0;
    const layers = kinds.map((kind) => { const t = kind === 'spacer' ? g : T, l = { kind, y0: y, y1: y + t }; y += t; return l; });
    const D = y, zr = (yy) => H + yy * ta;                        // underside of the roof: falls to the front
    const k = { b, p, W, H, g, D, zr, ta, ca, sa, layers, two };
    stack(k); hang(k); roof(k); report(k);
  },
};

/** Boards of one full layer from z0 up to the roof (or to z1), the top one bevelled to the slope. */
function boards(k, l, name, z0, z1 = null, remark = undefined) {
  const { b, W, zr } = k, rise = zr(l.y1) - zr(l.y0);
  const top = z1 ?? zr(l.y1);
  return distributeBoards(z0, top, W_BOARD, 0, 40).map((r, i, all) => {
    const last = z1 === null && i === all.length - 1, za = last ? r.a1 - rise : r.a1;
    const w = r.a1 - r.a0;
    const part = b.part({ name, section: '20x120', rip: w < W_BOARD - 0.01 ? w : undefined, ripCuts: w < W_BOARD - 0.01 ? 1 : 0, works: true,
      poly: [[-W / 2, l.y0, r.a0], [W / 2, l.y0, r.a0], [W / 2, l.y0, za], [-W / 2, l.y0, za]], n: [0, 1, 0], as: [1, 0, 0], length: W,
      translate: last ? [[0, 0, 0], [0, 0, 0], [0, 0, rise], [0, 0, rise]] : undefined,
      remark: [remark, last ? 'top edge planed to the slope of the roof' : ''].filter(Boolean).join(' · ') || undefined });
    return { part, a0: r.a0, a1: za };
  });
}

/** Screws of a layer into the one behind it: two per board and spacer, above each other. dx shifts them between layers. */
function fix(k, rows, yFace, through, receive, dx, label) {
  const { b, W } = k;
  for (const r of rows) {
    const h = r.a1 - r.a0;
    for (const s of [-1, 1]) for (const f of h >= 60 ? [0.25, 0.75] : [0.5]) {
      b.screw({ pos: [s * (W / 2 - SPACER / 2 + dx), yFace, r.a0 + f * h], dir: [0, 1, 0], through, receive, insertion: 15, type: 'woodScrew', label });
    }
  }
}

function stack(k) {
  const { b, W, H, g, layers, two, zr } = k;
  const at = (kind, i = 0) => layers.filter((l) => l.kind === kind)[i];
  const back = at('back'), front = at('front'), spacers = layers.filter((l) => l.kind === 'spacer'), part = at('partition');
  const spacer = (l, name) => [-1, 1].map((s) => {
    const x0 = s < 0 ? -W / 2 : W / 2 - SPACER, rise = zr(l.y1) - zr(l.y0);
    return b.part({ name, section: g === 17 ? '17x95' : '20x95', rip: SPACER, ripCuts: 1, poly: [[x0, l.y0, 0], [x0 + SPACER, l.y0, 0], [x0 + SPACER, l.y0, zr(l.y0)], [x0, l.y0, zr(l.y0)]], n: [0, 1, 0], as: [0, 0, 1], length: zr(l.y1),
      translate: [[0, 0, 0], [0, 0, 0], [0, 0, rise], [0, 0, rise]], remark: 'ripped from a board; top bevelled to the slope of the roof' });
  });
  b.begin('Back and landing board', 'horizontal boards, sawn face with grooves inwards, carried on below the box');
  const rear = boards(k, back, 'Back board', -LANDING, null, 'grooves on the inside and on the landing board');
  const rearSpacer = spacers[spacers.length - 1];
  spacer(rearSpacer, 'Rear spacer');
  // spacer into the back boards: two per crossing
  const inBox = rear.map((r) => ({ a0: Math.max(r.a0, 0), a1: Math.min(r.a1, zr(rearSpacer.y0)) })).filter((r) => r.a1 - r.a0 > 25);
  fix(k, inBox, rearSpacer.y0, g, T, two ? -9 : 0, 'spacer–back board');
  b.end();
  let rows = null;
  if (two) {
    b.begin('Partition', 'thin wall between the two chambers, open at the bottom and top');
    rows = boards(k, part, 'Partition board', RAISED, H - CLUSTER, 'grooves on both faces');
    fix(k, rows, part.y0, T, g + T, 9, 'partition–rear spacer');
    fillers(k, part);
    spacer(spacers[0], 'Front spacer');
    fix(k, rows, spacers[0].y0, g, T, -9, 'front spacer–partition');
    b.end();
  } else {
    spacers.length = 1;
  }
  b.begin('Front', 'horizontal boards, sawn face with grooves inwards');
  const fr = boards(k, front, 'Front board', 0, null, 'grooves on the inside');
  fix(k, fr, front.y0, T, g + T, two ? 9 : 0, 'front board–spacer (from outside)');
  b.end();
  // grooves where they can be seen: on the landing board
  for (let z = -LANDING + 15; z < -5; z += 15) b.cladding({ name: 'Groove', poly: [[-W / 2, back.y0, z], [W / 2, back.y0, z], [W / 2, back.y0, z + 2], [-W / 2, back.y0, z + 2]], n: [0, -1, 0], as: [1, 0, 0], t: 0.3, colour: '#6b5233' });
  Object.assign(k, { back, front, rear, fr });
}

/** The partition stops short of the roof and the bottom: close the sides there, so the warm air stays in at the top. */
function fillers(k, l) {
  const { b, W, H, zr, g } = k, rise = zr(l.y1) - zr(l.y0), spacer = k.layers[0].y1;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -W / 2 : W / 2 - SPACER, x = s * (W / 2 - SPACER / 2);
    for (const [z0, z1, top] of /** @type {[number, number, boolean][]} */ ([[0, RAISED, false], [H - CLUSTER, zr(l.y0), true]])) {
      b.part({ name: 'Side filler', section: '20x120', rip: SPACER, ripCuts: 1, poly: [[x0, l.y0, z0], [x0 + SPACER, l.y0, z0], [x0 + SPACER, l.y0, z1], [x0, l.y0, z1]], n: [0, 1, 0], as: [1, 0, 0], length: SPACER,
        translate: top ? [[0, 0, 0], [0, 0, 0], [0, 0, rise], [0, 0, rise]] : undefined, remark: 'closes the side beside the partition' });
      // from the front spacer, which comes on top
      b.screw({ pos: [x, spacer, top ? (z0 + z1) / 2 : RAISED / 2], dir: [0, 1, 0], through: g, receive: T, insertion: 15, type: 'woodScrew', label: 'front spacer–side filler' });
    }
  }
}

/** Batten behind the back boards: ties them together and carries the box. */
function hang(k) {
  const { b, D, zr, rear } = k;
  const z0 = -LANDING - 80, z1 = zr(D) + ROOF + 110;
  b.begin('Hanging batten', 'behind the back, with a hole above the roof and one below the landing board');
  b.block({ name: 'Hanging batten', section: '20x95', min: [-47.5, D, z0], max: [47.5, D + T, z1], remark: 'drill one hole Ø6 above and one below the box' });
  for (const r of rear) {
    const lo = Math.max(r.a0, z0), hi = Math.min(r.a1, zr(D - T));
    for (const x of [-25, 25]) b.screw({ pos: [x, D + T, (lo + hi) / 2], dir: [0, -1, 0], through: T, receive: T, insertion: 15, type: 'woodScrew', label: 'hanging batten–back board (from behind)' });
  }
  for (const z of [z0 + 30, z1 - 40]) b.hole({ pos: [0, D, z], dir: [0, 1, 0], d: 6, L: T, label: 'hanging hole Ø6' });
  b.end();
}

function roof(k) {
  const { b, W, D, zr, ta, ca, sa, fr, two, g } = k;
  const over = 40, side = 30, ya = -over, L = (D - ya) / ca, d = [0, ca, sa], n = [0, -sa, ca], x1 = W / 2 + side;
  const Q = bevelledSurface([0, ya, zr(ya)], d, n), sOf = (y) => (y - ya) / ca;
  b.begin('Roof', 'one board with roofing felt, overhanging the front');
  b.part({ name: 'Roof board', section: '22x145', rip: L < 144.99 ? L : undefined, ripCuts: L < 144.99 ? 1 : 0, poly: [Q(0, -x1), Q(0, x1), Q(L, x1), Q(L, -x1)], n, as: [1, 0, 0], length: 2 * x1, remark: 'rear edge flush with the back of the box' });
  // into the upper edge of the front boards and of the back boards
  const down = [0, sa, -ca];
  for (const [y, label] of /** @type {[number, string][]} */ ([[T / 2, 'roof–front board'], [D - T / 2, 'roof–back board']])) {
    for (const x of [-W / 2 + 25, 0, W / 2 - 25]) b.screw({ pos: Q(sOf(y - ROOF * sa), x, ROOF), dir: down, through: ROOF, receive: fr[fr.length - 1].a1 - fr[fr.length - 1].a0, insertion: 30, type: 'deckScrew', label });
  }
  roofCovering(b, Q, { kind: 'roofingFelt', s0: -5, s1: L, x0: -x1 - 5, x1: x1 + 5, h: ROOF, n });
  dripEdge(b, Q, { s0: -5, s1: L, x0: -x1 - 5, x1: x1 + 5, hTop: ROOF + 2, flap: 17, edges: ['begin', 'left', 'right'], dir: d, article: false, label: 'Roofing felt (folded edge)' });
  b.article('roofingFeltStrip', 1, 'over the roof, turned down round the front and the sides; a left-over piece is enough');
  b.article('roofingNail', 1, 'along the folded edge of the roofing felt');
  b.end();
  Object.assign(k, { x1, L, two, g });
}

function report(k) {
  const { b, p, W, H, D, g, two, x1, zr } = k;
  const zTop = zr(D) + ROOF + 110, zBot = -LANDING - 80;
  b.infoLine('Outside dimension (W × D × H)', `${2 * x1} × ${D + T + 40} × ${Math.round(zTop - zBot)} mm`);
  b.infoLine('Chambers', template('{n} of {g} mm, {w} mm wide, {h} mm high, open at the bottom', { n: two ? 2 : 1, g, w: W - 2 * SPACER, h: H }));
  b.infoLine('Landing board', `${W} × ${LANDING} mm`);
  b.message('info', 'Use untreated boards only, with no paint, stain, oil, glue or sealant inside: bats lick their fur and breathe in a space of a few centimetres. Outside you may leave the wood bare; a dark, water-based stain makes the box warmer in the north.');
  b.message('info', 'Before assembling, saw shallow grooves (1–2 mm deep, every 10–15 mm) across the direction of climbing on every face inside and on the landing board, so the bats can hold on. No netting and no staples.');
  b.message('info', 'Hang it 3–4 m high (at least 2 m), with the opening free to fly to: no branches, wires or lamps in front of it. Choose south-east to south-west, where the sun warms it part of the day but not all day. Two or three boxes near each other work best.');
  b.message('info', 'This is a summer box: bats winter in cellars and other frost-free places. All bats are protected in Sweden: do not open, move or look into an occupied box. It may take a few summers before they find it.');
  b.size('front', [-x1, 0, zr(-40) + ROOF], [x1, 0, zr(-40) + ROOF], 'h', 'upper', 0);
  b.size('front', [-W / 2, 0, 0], [W / 2, 0, 0], 'h', 'lower', 0);
  b.size('front', [-W / 2, 0, 0], [-W / 2, 0, H], 'v', 'left', 0);
  b.size('front', [-W / 2, 0, -LANDING], [-W / 2, 0, 0], 'v', 'left', 0);
  b.size('front', [x1, 0, zBot], [x1, 0, zTop], 'v', 'right', 0);
  b.size('side', [0, -40, 0], [0, D + T, 0], 'h', 'lower', 0);
  b.step('Cut the boards and rip the spacers. Saw the grooves in the faces that come inside and on the landing board.');
  b.step('Lay the back boards with the grooves up, push the joints tight and screw the two spacers on their sides.');
  if (two) b.step('Screw the partition boards on the rear spacers (they start 30 mm up and stop below the roof), then the front spacers on top, through them into the partition.');
  b.step('Screw the front boards on, joints tight. Plane the top edges to the slope if needed, screw the roof on and fold the roofing felt round it.');
  b.step('Screw the hanging batten behind the back and hang the box with two stainless screws through the holes (on a tree: aluminium nails, which do not harm a saw later).');
  if (p.height > 500) b.message('info', 'A tall box is warm at the top and cool at the bottom: the bats move as they like.');
}

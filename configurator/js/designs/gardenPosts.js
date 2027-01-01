// Posts in the garden that carry something: a lantern or hanging basket, a tap with a hose, a charging box for the car. Each is one
// treated post of 95 × 95 cast in the ground; pipe and cable run in a covered duct on the back.
import { knee } from '../blocks/brace.js';
import { axes, distribution } from '../blocks/basis.js';
import { digIn, groundPost, postConcrete } from '../blocks/groundPost.js';
import { finishParameter, fixMatParameter, number } from '../blocks/parameters.js';
import { boxShape, roundShape } from '../blocks/roundShape.js';

const P = 95, H2 = P / 2, GRID = 98;                  // post; height of the grid under the tap
const common = { category: 'Yard & outdoor living', outside: true, groups: () => ['pressureTreated', 'deckingBoards', 'panel'] };
const material = () => [fixMatParameter('stainless_a2'), finishParameter('woodOil')];

/** The post with its footing. */
function post(b, top, dg, remark) {
  groundPost(b, { x: 0, y0: -H2, top, dg, name: 'Post', remark });
  postConcrete(b, 1, { dg });
}

/** Covered duct on the back of the post: two laths with 39 mm between them, and a board that unscrews. */
function duct(b, top, what) {
  b.begin('Duct', `two laths on the back of the post with a board over them; the ${what} runs between`);
  for (const s of [-1, 1]) {
    b.block({ name: 'Duct lath', section: '28x45', groups: ['pressureTreated'], min: [s > 0 ? H2 - 28 : -H2, H2, 0], max: [s > 0 ? H2 : -H2 + 28, H2 + 45, top - 45] });
    const n = Math.ceil((top - 200) / 400) + 1;
    for (let i = 0; i < n; i++) b.screw({ pos: [s * (H2 - 14), H2 + 45, 60 + (i * (top - 45 - 120)) / (n - 1)], dir: [0, -1, 0], through: 45, receive: P, insertion: 45, type: 'structuralScrew5', label: 'duct lath–post' });
  }
  b.block({ name: 'Duct cover', section: '22x95', min: [-H2, H2 + 45, 0], max: [H2, H2 + 67, top - 45], remark: 'unscrews to reach the pipe or cable' });
  for (const s of [-1, 1]) for (const f of [0, 1 / 3, 2 / 3, 1]) b.screw({ pos: [s * (H2 - 14), H2 + 67, 90 + f * (top - 45 - 190)], dir: [0, -1, 0], through: 22, receive: 45, insertion: 20, type: 'deckScrew', label: 'duct cover–lath' });
  b.end();
}

/** Bar on a face of the post for a hose or cable in loops, with a stop board so it does not slide off. A: u along the bar, v outwards from the face (0 = middle of the post). */
function hangBar(A, { z, from, to, label, screwLabel }) {
  const v0 = H2, v1 = v0 + 95;
  A.b.begin(label, 'a flat bar screwed on through the post, with a stop board in front');
  A.block('Hanging bar', '45x95', [from, v0, z], [to, v1, z + 45], { remark: 'round over the top edges well: a hose kinks on a sharp edge' });
  for (const u of [-25, 25]) A.screw([u, -H2, z + 22], [0, 1, 0], { through: P, receive: 95, insertion: 60, type: 'structuralScrew6', label: screwLabel });
  A.block('Stop board', '22x95', [from, v1, z], [to, v1 + 22, z + 95], { chamfer: { direction: [0, 0, 1], size: 20 }, remark: 'round the edges' });
  for (const u of [from + 35, (from + to) / 2, to - 35]) for (const du of [-9, 9]) A.screw([u + du, v1 + 22, z + 22 + du], [0, -1, 0], { through: 22, receive: 95, insertion: 33, type: 'deckScrew', label: 'stop board–hanging bar' });
  A.b.end();
}

/** Three sizes that every post needs. */
function sizes(b, { top, dg, xw }) {
  b.size('front', [0, 0, 0], [0, 0, top], 'v', 'left', 0);
  b.size('front', [0, 0, -dg], [0, 0, 0], 'v', 'left', 0);
  b.size('front', [-xw, 0, top], [xw, 0, top], 'h', 'upper', 0);
}

const dig = (dg) => `Dig a hole Ø250 and ${dg + 100} mm deep, with 100 mm of gravel at the bottom. Where the frost goes deeper, dig to below the frost line.`;

const lanternPost = {
  ...common, id: 'lanternPost', name: 'Post for a lantern or hanging basket', sv: 'Stolpe för lykta eller ampel',
  description: 'Garden post with one or two braced arms for a lantern, a hanging basket or a bird feeder.',
  parameters: [
    number('height', 'Height above the ground', 1200, 2400, 2000, { step: 50 }),
    number('reach', 'Length of the arm in front of the post', 250, 500, 350, { step: 10 }),
    { id: 'arms', label: 'Arms', group: 'Layout', type: 'choice', defaultValue: 'one', options: [{ value: 'one', label: 'one' }, { value: 'two', label: 'two, opposite each other' }] },
    ...material(),
  ],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const top = p.height - 70, dg = digIn(p.height), e = H2 + p.reach, two = p.arms === 'two', x0 = two ? -e : -H2 - 40, r = Math.min(260, p.reach - 60);
    post(b, top, dg, 'saw the top square');
    b.begin('Arm', 'one beam over the top of the post, with a knee brace');
    b.block({ name: 'Arm', section: '70x70', groups: ['pressureTreated'], min: [x0, -35, top], max: [e, 35, p.height], remark: 'chamfer the ends 15 mm all round; plane the top with a slight fall to both sides' });
    for (const x of [-24, 24]) b.screw({ pos: [x, x / 4, p.height], dir: [0, 0, -1], through: 70, receive: 600, insertion: 90, type: 'structuralScrew8', label: 'arm–post (from above, countersunk + wood plug)' });
    for (const s of two ? [1, -1] : [1]) {
      knee(b, { size: '45x70', corner: [s * H2, -22.5, top], post: [0, 0, -1], beam: [s, 0, 0], r, n: [0, 1, 0],
        fastening: { a: 50, k: 45, spread: [-11, 11], post: { receive: P, insertion: 45, type: 'structuralScrew5', label: 'knee brace–post' }, beam: { receive: 70, insertion: 45, type: 'structuralScrew5', label: 'knee brace–arm' } } });
      b.hardware({ id: 'eyeScrew', pos: [s * (e - 40), 0, top], n: [0, 0, -1], as: [1, 0, 0], size: [25, 8, 35], label: 'eye screw', explanation: 'pre-drill Ø4; hang the lantern on a carabiner' });
      boxShape(b, 'Lantern (yours)', [s * (e - 40) - 65, -65, top - 320], [s * (e - 40) + 65, 65, top - 60], '#4a4f52', { seeThrough: 0.6 });
    }
    b.end();
    b.bending({ name: 'Arm (someone pulls at the lantern, 20 kg)', L: p.reach, t: 70, w: 70, P: 200, kind: 'cantilever' });
    b.infoLine('Height × reach', `${p.height} × ${Math.round(e - 40)} mm to the eye`);
    b.infoLine('Under the arm', `${top} mm`);
    b.message('info', 'Along a path the underside of the lantern should hang at least 2 m high, or the arm should point away from the path.');
    b.message('info', 'Use a lantern with an LED candle or a closed glass: an open flame on a wooden arm is a fire risk in dry weather.');
    sizes(b, { top, dg, xw: H2 });
    b.size('front', [0, 0, p.height], [e - 40, 0, p.height], 'h', 'upper', 1);
    b.step('Saw the post square. Cut the arm to length and the knee brace at 45° at both ends, chamfer the ends and oil the end grain twice.');
    b.step('Screw the arm on the top of the post and the knee brace in the corner, while the post still lies on trestles. Plug the two holes in the top.');
    b.step(dig(dg));
    b.step('Set the post plumb in both directions, prop it, and fill the hole with concrete that slopes away from the wood. Take the props away after two days.');
  },
};

const waterPost = {
  ...common, id: 'waterPost', name: 'Water post with tap and hose hanger', sv: 'Vattenpost med kran och slanghållare',
  description: 'Post with an outdoor tap, a covered duct for the pipe, a hanger for the hose and a slatted grid to stand a bucket on.',
  parameters: [
    number('height', 'Height', 900, 1300, 1100, { step: 50 }),
    { id: 'grid', label: 'Slatted grid under the tap', group: 'Options', type: 'tick', defaultValue: true },
    ...material(),
  ],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const top = p.height - 28, dg = digIn(p.height), zTap = top - 130, zBar = Math.round(p.height * 0.42), yc = H2 + 67 + 15;
    post(b, top, dg, 'one hole Ø28 for the pipe');
    // beside the post: in front of it the water has to fall free from the tap on the grid
    hangBar(axes(b, { u: [0, 1, 0], v: [1, 0, 0] }), { z: zBar, from: -90, to: 190, label: 'Hose hanger', screwLabel: 'post–hanging bar (through the post from the other side)' });
    duct(b, top, 'pipe');
    b.block({ name: 'Cap', section: '28x145', min: [-72.5, -yc + 30, top], max: [72.5, yc, p.height], remark: 'plane the top with a slight fall to the front; round the edges' });
    for (const x of [-25, 25]) b.screw({ pos: [x, x / 2, p.height], dir: [0, 0, -1], through: 28, receive: 600, insertion: 47, type: 'deckScrew', label: 'cap–post' });
    b.hole({ pos: [0, H2, zTap], dir: [0, -1, 0], d: 28, L: P, label: 'hole Ø28 for the pipe' });
    b.hardware({ id: 'gardenTap', pos: [0, -H2, zTap], n: [0, -1, 0], as: [0, 0, 1], size: [70, 45, 90], colour: '#b08d3c', label: 'outdoor tap', explanation: 'on a wall plate, screwed to the front of the post' });
    if (p.grid) grid(b);
    b.infoLine('Height', `${p.height} mm; tap at ${zTap} mm, hose bar at ${zBar + 45} mm`);
    b.infoLine('Under the tap', `± ${zTap - 45 - (p.grid ? GRID : 0)} mm free for a bucket or a watering can`);
    b.message('info', 'Frost: lay the supply pipe below the frost line or make it fall to a drain valve in the house, and empty it before winter. A pipe that stays full splits the tap.');
    b.message('info', 'Connection to drinking water: use a tap with a built-in non-return valve, so water from the hose can never run back into the mains.');
    sizes(b, { top, dg, xw: 72.5 });
    b.size('front', [0, 0, 0], [0, 0, zTap], 'v', 'right', 0);
    b.step('Saw the post and the laths, drill the hole Ø28 for the pipe and oil all end grain and the inside of the hole.');
    b.step('Screw the hanging bar on the side of the post, through the post from the other side, and its stop board on the bar. Then the two laths of the duct on the back.');
    b.step(dig(dg) + ' Lay the supply pipe in its trench first, so it comes up at the back of the post.');
    b.step('Set the post plumb and cast it in. Lead the pipe up between the laths with insulation round it, through the hole to the tap, and test it under pressure.');
    b.step(p.grid ? 'Screw the cover and the cap on. Lay the grid on a bed of gravel, so spilled water sinks away.' : 'Screw the cover and the cap on. Lay gravel under the tap, so spilled water sinks away.');
  },
};

/** Loose grid in front of the post for a bucket or watering can. */
function grid(b) {
  const y1 = -H2 - 20, y0 = y1 - 500;
  b.newUnit();
  b.begin('Grid', 'slats on two bearers, loose on the gravel');
  for (const s of [-1, 1]) b.block({ name: 'Grid bearer', section: '45x70', min: [s > 0 ? 145 : -190, y0, 0], max: [s > 0 ? 190 : -145, y1, GRID - 28] });
  for (const q of distribution(y0, y1, 95, 10, 'equal')) {
    b.block({ name: 'Grid slat', section: '28x120', groups: ['deckingBoards'], rip: q.a1 - q.a0, ripCuts: 1, min: [-250, q.a0, GRID - 28], max: [250, q.a1, GRID], remark: 'round the edges' });
    for (const s of [-1, 1]) for (const f of [0.25, 0.75]) b.screw({ pos: [s * 167.5, q.a0 + f * (q.a1 - q.a0), GRID], dir: [0, 0, -1], through: 28, receive: 70, insertion: 40, type: 'deckScrew', label: 'grid slat–bearer' });
  }
  b.end();
}

const chargerPost = {
  ...common, id: 'chargerPost', name: 'Post for an electric car charger', sv: 'Laddstolpe för elbil',
  description: 'Post with a board for a bought charging box, a cap that keeps the rain off, a covered cable duct and a hanger for the charging cable.',
  parameters: [
    number('height', 'Height', 1350, 1700, 1500, { step: 50 }),
    number('boardW', 'Width of the board', 250, 400, 300, { hint: 'the box plus 30 mm on both sides' }),
    number('boardH', 'Height of the board', 350, 600, 450),
    ...material(),
  ],
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const top = p.height - 45, dg = digIn(p.height), A = axes(b), z0 = top - p.boardH, yB = -H2 - 45, W = p.boardW, zBar = z0 - 260;
    post(b, top, dg, 'one hole Ø28 for the cable');
    hangBar(axes(b, { v: [0, -1, 0] }), { z: zBar, from: -150, to: 150, label: 'Cable hanger', screwLabel: 'post–hanging bar (from behind)' });
    duct(b, top, 'cable');
    b.begin('Board for the box', 'upright boards on two cross pieces, screwed on from behind');
    for (const z of [z0 + 30, top - 30 - 95]) {
      A.block('Cross piece', '45x95', [-W / 2 + 20, yB, z], [W / 2 - 20, -H2, z + 95]);
      for (const [x, dz] of [[-25, 25], [25, 70], [25, 25], [-25, 70]]) A.screw([x, yB, z + dz], [0, 1, 0], { through: 45, receive: P, insertion: 55, type: 'structuralScrew5', label: 'cross piece–post' });
      for (const q of distribution(-W / 2, W / 2, 120, 3, 'equal')) for (const dz of [20, 75]) {
        // from behind beside the post; a board that lies wholly in front of the post from the front, where the box covers it
        const out = [q.a0 + 16, q.a1 - 16, (q.a0 + q.a1) / 2].filter((x) => Math.abs(x) > H2 + 8 && Math.abs(x) < W / 2 - 28).sort((u, v) => Math.abs(u) - Math.abs(v))[0];
        if (out !== undefined) A.screw([out, -H2, z + dz], [0, -1, 0], { through: 45, receive: 22, insertion: 15, type: 'deckScrew', label: 'cross piece–board (from behind)' });
        else A.screw([(q.a0 + q.a1) / 2 + (dz - 47) / 3, yB - 22, z + dz - 10], [0, 1, 0], { through: 22, receive: 45, insertion: 33, type: 'deckScrew', label: 'board–cross piece (behind the box)' });
      }
    }
    for (const q of distribution(-W / 2, W / 2, 120, 3, 'equal')) A.block('Mounting board', '22x120', [q.a0, yB - 22, z0], [q.a1, yB, top], { rip: q.rip, ripCuts: q.rip ? 1 : 0, remark: 'round the edges' });
    b.end();
    b.block({ name: 'Cap', section: '45x220', groups: ['structural'], min: [-W / 2 - 20, yB - 22 - 60, top], max: [W / 2 + 20, yB - 22 - 60 + 220, p.height], remark: 'plane the top with a slight fall to the front; groove under the front edge (drip); oil or paint all sides' });
    for (const x of [-25, 25]) b.screw({ pos: [x, x / 2 - 10, p.height], dir: [0, 0, -1], through: 45, receive: 600, insertion: 75, type: 'structuralScrew6', label: 'cap–post (countersunk + wood plug)' });
    const zBox = z0 + p.boardH / 2;
    b.hole({ pos: [0, H2, zBox], dir: [0, -1, 0], d: 28, L: P, label: 'hole Ø28 for the cable' });
    boxShape(b, 'Charging box (not included)', [-Math.min(100, W / 2 - 25), yB - 22 - 110, zBox - 130], [Math.min(100, W / 2 - 25), yB - 23, zBox + 130], '#2f3a42');
    roundShape(b, 'Charging cable (yours)', [0, yB - 22 - 128, zBox - 60], 1, 32, 18, '#5b6670');
    b.infoLine('Outside dimension (W × D × H)', `${W + 40} × ${Math.round(H2 + 67 + H2 + 95 + 22)} × ${p.height} mm`);
    b.infoLine('Middle of the box', `${Math.round(zBox)} mm above the ground`);
    b.message('warning', 'A charging point is a fixed installation: a registered electrician (in Sweden: elinstallationsföretag) lays the cable, connects the box, protects it with its own residual-current device and tests it. This drawing is only the wooden post.');
    b.message('info', 'Let the electrician put the cable in a conduit at the depth your grid company asks for before you cast the post. Choose a box that may hang outdoors (IP54 or better) and follow its manual for the height and the room round it.');
    b.message('info', 'Keep the post 500 mm behind the front edge of the parking place, or put a kerb or wheel stop in front of it: a bumper breaks it off.');
    sizes(b, { top, dg, xw: W / 2 + 20 });
    b.size('front', [0, 0, 0], [0, 0, z0], 'v', 'right', 0);
    b.size('front', [0, 0, z0], [0, 0, top], 'v', 'right', 0);
    b.step('Hold the box against the boards and mark its screws and the cable entry. Saw the parts, drill the hole Ø28 through the post behind it and oil all end grain.');
    b.step('Lay the post on trestles. Screw the cable hanger on from behind and then the two laths of the duct on the back. Turn it over and screw on the cross pieces, then the boards; put the screws in the middle where the box covers them.');
    b.step(dig(dg) + ' Have the conduit come up at the back of the post.');
    b.step('Set the post plumb and cast it in. Pull the cable up through the duct, screw on the cover and the cap and plug the holes.');
    b.step('Leave the connection and the test to the electrician.');
  },
};

export const gardenPosts = [lanternPost, waterPost, chargerPost];

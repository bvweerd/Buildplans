// Floor rack for three to seven guitars, side by side as in a shop: the bodies rest on two padded rails, the necks lean back between
// pegs on the top rail.
import { axes } from '../../blocks/basis.js';
import { dowelJoint } from '../../blocks/dowel.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const PT = 18, ZR = 90, PAD = 12, ZP = 735, YT = 130;      // sides; underside of the body rails; foam; height of the pegs; front of the top rail
const BODY = [-135, 45];                                  // front of the two body rails

export default {
  id: 'guitarRack', name: 'Guitar rack', sv: 'Gitarrställ', category: 'Living room', outside: false,
  description: 'Floor rack for three to seven guitars and basses: bodies on two padded rails, necks between padded pegs. Each guitar lifts out on its own.',
  parameters: [
    { id: 'count', label: 'Guitars', group: 'Layout', type: 'number', min: 3, max: 7, step: 1, defaultValue: 5 },
    { id: 'pitch', label: 'Room per guitar', group: 'Dimensions', type: 'choice', defaultValue: '140', options: [{ value: '110', label: '110 mm: electric guitars and basses' }, { value: '140', label: '140 mm: acoustic guitars as well' }] },
    { id: 'guitars', label: 'Show guitars', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural', 'planed', 'dowelRod'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), pitch = +p.pitch, X = (p.count * pitch) / 2 + 20, W = 2 * (X + PT);
    const rail = (name, size, a, c, pts, visible = 'front') => {
      A.block(name, size, [-X, ...a], [X, ...c], { visible: visible || undefined });
      for (const s of [-1, 1]) dowelJoint(b, { at: pts.map(([v, z]) => A.p(s * X, v, z)), dir: [s, 0, 0], L: 50, d: 10, into: 12, seam: [A.p(s * X, a[0] + 3, a[1] + 3), A.p(s * X, c[0] - 3, c[1] - 3)], label: 'rail–side' });
    };
    rail('Top rail', '45x45', [YT, ZP - 22.5], [YT + 45, ZP + 22.5], [[YT + 12, ZP - 10], [YT + 33, ZP + 10]], '');
    for (let i = 0; i <= p.count; i++) {
      const x = -X + 20 + i * pitch;
      A.block('Peg (round rod ø27)', '27x27', [x - 13.5, YT - 110, ZP - 13.5], [x + 13.5, YT, ZP + 13.5], { groups: ['dowelRod'], remark: 'round over the front end' });
      A.screw([x, YT + 45, ZP], [0, -1, 0], { through: 45, receive: 110, insertion: 50, type: 'structuralScrew5', label: 'top rail–peg (from behind, + glue)' });
      roundShape(b, 'Foam tube', [x, YT - 112, ZP], 1, 20, 104, '#4a4d52');
    }
    for (const y of BODY) {
      rail('Body rail', '45x45', [y, ZR], [y + 45, ZR + 45], [[y + 12, ZR + 12], [y + 33, ZR + 33]]);
      b.cladding({ name: 'Foam strip', poly: [[-X + 2, y + 2, ZR + 45], [X - 2, y + 2, ZR + 45], [X - 2, y + 43, ZR + 45], [-X + 2, y + 43, ZR + 45]], n: [0, 0, 1], as: [1, 0, 0], t: PAD, colour: '#4a4d52', kg: 0 });
    }
    rail('Back stretcher', '21x95', [200, 250], [221, 345], [[210.5, 275], [210.5, 320]]);
    for (const s of [-1, 1]) {
      const pts = [[-190, 0], [230, 0], [230, 790], [110, 790], [-190, 180]].map(([v, z]) => A.p(s > 0 ? X : -X - PT, v, z));
      sheetPart(b, { name: 'Side', kind: 'birchPlywood', thickness: PT, poly: pts, n: [1, 0, 0], as: [0, 0, 1], remark: 'round over the edges and the corners', visible: 'front' });
    }
    b.glue(1);
    b.article('foamTube', Math.ceil(((p.count + 1) * 0.11 + 4 * X / 1000) * 10) / 10, 'over the pegs; slit open along the two body rails and glued');
    b.article('feltPads', 1, 'under the sides');
    if (p.guitars) for (let i = 0; i < p.count; i++) guitar(b, -X + 20 + (i + 0.5) * pitch, pitch - 46, ['#b4652f', '#d9a24e', '#2f4a63', '#8d2f2a', '#caa26b', '#3c3f43', '#b4652f'][i]);
    b.bending({ name: 'Body rail (guitars of 5 kg)', L: 2 * X, t: 45, w: 45, P: 25 * p.count, duration: 'permanent' });
    b.tilt({ name: 'guitar pulled forward at the peg (3 kg)', P: 30, armLoad: ZP, armWeight: 190, extraKg: 3 * p.count, advice: 'More guitars make the rack steadier; stand it against a wall.' });
    b.message('info', 'Guitars with a nitrocellulose lacquer: some foams and rubbers mark it. Cover the foam with cotton or felt, or ask for foam that is safe for nitro lacquer.');
    b.message('info', 'Keep the rack away from radiators and out of the sun; acoustic guitars want 45 to 55 % humidity. Heavy basses in the middle.');
    b.size('front', [-X - PT, 0, 0], [X + PT, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X - PT, 0, 0], [-X - PT, 0, 790], 'v', 'left', 0);
    b.size('side', [0, -190, 0], [0, 230, 0], 'h', 'lower', 0);
    b.size('side', [0, -190, 0], [0, -190, ZR + 45], 'v', 'left', 0);
    b.infoLine('Outside dimension (W × D × H)', `${W} × 420 × 790 mm`);
    b.infoLine('Room', `${p.count} guitars, ${pitch - 40} mm clear between the padded pegs`);
    b.step('Saw the two sides, clamp them together and plane the edges the same. Round over and sand.');
    b.step('Cut the four rails to the same length. Mark the pegs on the top rail and screw and glue them on from behind, square to the rail.');
    b.step('Drill the dowel holes in the ends of the rails, transfer them to the sides with centre points and drill those 12 mm deep: use a depth stop.');
    b.step('Lay one side flat and glue all four rails upright in it. Lay the other side on all the dowels at once, clamp, and check that the rack stands flat and square.');
    b.step('Oil the wood. Glue the foam along the body rails and slide the foam tubes over the pegs.');
  },
};

/** Guitar in profile (display only): leaning back from the two body rails to the top rail. */
function guitar(b, x, t, colour) {
  const yc = (BODY[0] + 45 + BODY[1]) / 2, half = (BODY[1] - BODY[0] - 45) / 2, zc = ZR + 45 + PAD + Math.sqrt(185 ** 2 - half ** 2);
  const a = Math.atan2(YT - 27 - yc, ZP - zc), s = Math.sin(a), c = Math.cos(a), P = (v, w) => [yc + w * s + v * c, zc + w * c - v * s];
  const tb = Math.min(t, 95), flat = (name, x0, d, w0, w1, h0, h1, col) => b.cladding({ name, poly: [P(-h0, w0), P(h0, w0), P(h1, w1), P(-h1, w1)].map((q) => [x0, ...q]), n: [1, 0, 0], as: [0, s, c], t: d, colour: col, kg: 0 });
  roundShape(b, 'Guitar body', [x - tb / 2, ...P(0, 0)], 0, 183, tb, colour);
  roundShape(b, 'Guitar body', [x - tb / 2 + 0.5, ...P(0, 215)], 0, 135, tb - 1, colour);
  roundShape(b, 'Sound hole', [x + tb / 2, ...P(0, 130)], 0, 48, 1.5, '#2b211a');
  flat('Guitar neck', x + tb / 2 - 10, 24, 190, 690, 27, 22, '#3a2a1f');
  flat('Guitar head', x + tb / 2 - 12, 16, 690, 850, 24, 36, '#5b3a22');
}

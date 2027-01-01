// Cajon: a box drum to sit on. The sides, top and bottom are thick, the front (tapa) is a thin sheet with snare wires behind it, and the
// sound leaves through a hole in the back.
import { axes, cornerBlock } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';
import { roundShape } from '../../blocks/roundShape.js';
import { sheetPart } from '../../blocks/sheetPart.js';

const T = 18, TAPA = 3, BACK = 6, LATH = 27;

export default {
  id: 'cajon', name: 'Cajon (box drum)', sv: 'Cajón (lådtrumma)', category: 'Living room', outside: false,
  description: 'Box drum from Peru that you sit on and play with your hands: bass in the middle of the thin front, a dry snare sound at the top edge.',
  parameters: [
    number('height', 'Height', 400, 520, 480, { hint: 'the seat: 400 for a child of eight, 480 for an adult' }), number('width', 'Width', 280, 340, 300), number('depth', 'Depth', 280, 340, 300),
    { id: 'snares', label: 'Snare wires behind the front', group: 'Options', type: 'tick', defaultValue: true }, finishParameter('furnitureOil'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, H = p.height, y0 = -Y + TAPA, y1 = Y - BACK, k = { b, A, X, Y, H, y0, y1 };
    b.begin('Shell', 'two sides, top and bottom, glued and screwed from inside through corner laths');
    const sheet = (name, size, pts, n, as, { remark = undefined, visible = undefined } = {}) => sheetPart(b, { name, kind: 'birchPlywood', thickness: size, poly: pts, n, as, remark, visible });
    for (const s of [-1, 1]) sheet('Side', T, [[y0, 0], [y1, 0], [y1, H - T], [y0, H - T]].map(([v, z]) => A.p(s > 0 ? X - T : -X, v, z)), [1, 0, 0], [0, 0, 1], { visible: 'front' });
    sheet('Seat', T, [[-X, y0], [X, y0], [X, y1], [-X, y1]].map(([u, v]) => A.p(u, v, H - T)), [0, 0, 1], [1, 0, 0], { visible: 'upper', remark: 'round over the side edges well' });
    sheet('Bottom', T, [[-X + T, y0], [X - T, y0], [X - T, y1], [-X + T, y1]].map(([u, v]) => A.p(u, v, 0)), [0, 0, 1], [1, 0, 0]);
    for (const s of [-1, 1]) for (const [z, dz, label] of /** @type {[number, number, string][]} */ ([[H - T, -1, 'seat'], [T, 1, 'bottom']])) {
      const u = s * (X - T);
      cornerBlock(A, { name: 'Corner lath', size: '21x33', from: [u, y0 + 12, z], to: [u - s * 21, y1 - 12, z + dz * 33], targets: [{ dir: [s, 0, 0], thickness: T, label: 'corner lath–side' }, { dir: [0, 0, -dz], thickness: T, label: `corner lath–${label}` }] });
      b.glueSeamLine(A.p(s * (X - T / 2), y0 + 5, z), A.p(s * (X - T / 2), y1 - 5, z));
    }
    b.glue(1);
    b.end();
    if (p.snares) snares(k);
    face(k, sheet, 'Front (tapa)', TAPA, -1);
    face(k, sheet, 'Back', BACK, 1);
    b.article('rubberFoot', 4, 'under the bottom, 30 mm from the corners');
    b.bending({ name: 'Seat (adult of 120 kg)', L: 2 * X - 2 * T, t: T, w: 2 * Y - 20, P: 1200, duration: 'medium' });
    b.message('info', 'The two front screws at the top corners tune the sharp sound: leave the top edge of the front without glue and turn them half a turn looser until it slaps. Everywhere else the front is glued.');
    b.message('info', 'Sit on it, do not stand on it, and do not rock back on one edge. Sand the edges of the seat and the front round: they meet your hands and the back of your knees.');
    b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
    b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
    b.size('side', [0, -Y, 0], [0, Y, 0], 'h', 'lower', 0);
    b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${H} mm + rubber feet`);
    b.infoLine('Sound hole', 'Ø 120 mm in the back');
    b.step('Saw the sides, seat and bottom from birch plywood, exactly square. Saw the thin front and the back 1 mm larger all round and trim them later.');
    b.step('Glue and screw the corner laths to the sides, then the bottom between the sides and the seat on top. The shell has to be airtight: fill every gap with glue.');
    if (p.snares) b.step('Screw the snare lath between the sides with the wires pointing up, so they just touch the back of the front. Press on the front: they should rustle and stop at once.');
    b.step('Saw the sound hole in the back with a hole saw or a jigsaw and sand the edge. Glue and screw the back on.');
    b.step('Glue the front on along the sides and the bottom, clamp it, and screw it. At the top edge only screws, no glue.');
    b.step('Trim the front and back flush, round over all edges with a radius of 5 mm at the seat, sand and oil. Stick on the rubber feet.');
  },
};

/** Thin sheet over the front or back edges of the shell, glued and screwed. */
function face({ b, A, X, Y, H, y0, y1 }, sheet, name, t, d) {
  const v = d < 0 ? y0 : y1, rim = T / 2, zs = [60, 0.36 * H, 0.64 * H, H - 60];
  sheet(name, t, [[-X, 0], [X, 0], [X, H], [-X, H]].map(([u, z]) => A.p(u, d < 0 ? -Y : y1, z)), [0, 1, 0], [0, 0, 1], { visible: 'front', remark: d < 0 ? 'the best side out; grain upright' : 'sound hole Ø 120' });
  const put = (u, z, label) => A.screw([u, v + d * t, z], [0, -d, 0], { through: t, receive: 200, insertion: 30 - t, type: 'woodScrew', label });
  for (const s of [-1, 1]) for (const z of zs) put(s * (X - rim), z, d < 0 ? 'front–side (sunk, + glue)' : 'back–side (from behind, + glue)');
  for (const s of [-1, 1]) {
    put(s * (X - rim - 30), H - rim, d < 0 ? 'front–seat (tuning screw, no glue)' : 'back–seat (from behind, + glue)');
    put(s * (X - rim - 40), rim, d < 0 ? 'front–bottom (sunk, + glue)' : 'back–bottom (from behind, + glue)');
    b.glueSeamLine(A.p(s * (X - rim), v, 6), A.p(s * (X - rim), v, H - 40));
  }
  b.glueSeamLine(A.p(-X + T + 4, v, rim), A.p(X - T - 4, v, rim));
  b.glue(1);
  if (d > 0) {
    b.hole({ pos: [0, Y, 0.62 * H], dir: [0, -1, 0], d: 120, L: t, label: 'sound hole Ø 120' });
    roundShape(b, 'Sound hole (sawn out)', [0, Y - 0.2, 0.62 * H], 1, 60, 1, '#2b211a', { hole: true });
  }
}

/** Lath between the sides with the snare wires, just behind the front. */
function snares({ b, A, X, H, y0 }) {
  const xi = X - T, z = H - 190, y = y0 + 8;
  A.block('Snare lath', '21x43', [-xi, y, z], [xi, y + 21, z + 43], { remark: 'the wires just touch the front' });
  for (const s of [-1, 1]) cornerBlock(A, { name: 'Snare block', size: '21x33', from: [s * xi, y + 21, z + 5], to: [s * (xi - 33), y + 42, z + 38], targets: [{ dir: [s, 0, 0], thickness: T, label: 'snare block–side' }, { dir: [0, -1, 0], thickness: 21, label: 'snare block–snare lath', dry: true }] });
  for (const s of [-1, 1]) b.hardware({ id: 'snareWires', pos: [s * 55, y, z + 32], n: [0, -1, 0], as: [1, 0, 0], size: [80, 18, 2], colour: '#a9adb1', label: 'snare wires', explanation: 'half a snare on each side, clamped on the lath with two short screws, the wires pointing up' });
}

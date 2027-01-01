// Monitor riser: a shelf of glued pine on two side pieces that stands loose on the desk, with room for the keyboard under it,
// a slot for the cables and (optionally) a small drawer at one or both ends. Dowels only: no screw shows.
import { axes, distribution } from '../blocks/basis.js';
import { dowelJoint } from '../blocks/dowel.js';
import { finishParameter, number } from '../blocks/parameters.js';

const T = 21, TF = 15, KEYBOARD = 460, MONITOR = 8;         // boards; drawer floor; room a keyboard needs; kg per screen

export default {
  id: 'monitorRiser', name: 'Monitor riser for the desk', sv: 'Skärmhylla för skrivbordet', category: 'Living room', outside: false,
  description: 'Shelf of solid pine for one or two screens, with room for the keyboard under it, a cable slot and small drawers.',
  parameters: [
    number('width', 'Width', 600, 1400, 1000, { hint: 'no wider than the desk' }),
    number('depth', 'Depth', 200, 300, 240),
    number('clear', 'Height under the shelf', 70, 160, 110, { hint: 'the top of the screen at or just below eye height' }),
    { id: 'screens', label: 'Screens on it', group: 'Layout', type: 'number', min: 1, max: 2, step: 1, defaultValue: 2 },
    { id: 'drawers', label: 'Small drawers', group: 'Layout', type: 'choice', defaultValue: 'both', options: [{ value: 'none', label: 'None' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'both', label: 'Both ends' }] },
    number('drawerWidth', 'Drawer width', 120, 260, 180, { group: 'Layout', isVisible: (p) => p.drawers !== 'none' }),
    { id: 'cable', label: 'Cable slot', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('lacquer'),
  ],
  groups: () => ['planed'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const A = axes(b), X = p.width / 2, Y = p.depth / 2, H = p.clear;
    let sides = p.drawers === 'both' ? [-1, 1] : p.drawers === 'left' ? [-1] : p.drawers === 'right' ? [1] : [];
    const free = () => p.width - 2 * T - sides.length * (p.drawerWidth + T);
    if (free() < KEYBOARD && sides.length === 2) { sides = [1]; b.adjusted(`One drawer instead of two: the keyboard needs ${KEYBOARD} mm between them.`); }
    if (free() < KEYBOARD && sides.length) { sides = []; b.adjusted(`No drawers: the keyboard needs ${KEYBOARD} mm under the shelf.`); }
    const c = { p, b, A, X, Y, H, sides, free: free() };
    stand(c);
    for (const s of sides) drawer(c, s);
    finish(c);
  },
};

/** Side pieces (boards lying, grain from front to back), the shelf on top with dowels, and a rail at the back. */
function stand(c) {
  const { b, A, X, Y, H, sides } = c;
  b.begin('Stand', 'glued shelf on two sides with dowels; a back rail and the drawer floors between them', { together: true });
  const upright = (name, x) => {
    for (const q of distribution(0, H, 95, 0, 'equal')) A.block(name, '21x95', [x, -Y, q.a0], [x + T, Y, q.a1], { rip: q.rip, ripCuts: q.rip ? 1 : 0, visible: 'front', ...(distribution(0, H, 95, 0, 'equal').length > 1 ? { glued: true } : {}) });
    for (const y of [-Y + 30, 0, Y - 30]) dowelJoint(b, { at: [[x + T / 2, y, H]], dir: [0, 0, 1], L: 40, into: 13, seam: [[x + T / 2, y - 12, H], [x + T / 2, y + 12, H]], label: 'side–shelf' });
  };
  for (const s of [-1, 1]) {
    upright('Side panel', s > 0 ? X - T : -X);
    if (sides.includes(s)) upright('Divider', s > 0 ? X - 2 * T - c.p.drawerWidth : -X + T + c.p.drawerWidth);
  }
  for (const s of sides) drawerFloor(c, s);
  const top = distribution(-Y, Y, 118, 0, 'equal');
  for (const q of top) A.block('Shelf', '21x118', [-X, q.a0, H], [X, q.a1, H + T], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper', remark: 'round over the edges' });
  b.glue(top.length - 1);
  const xl = sides.includes(-1) ? -X + 2 * T + c.p.drawerWidth : -X + T, xr = sides.includes(1) ? X - 2 * T - c.p.drawerWidth : X - T;
  A.block('Back rail', '21x43', [xl, Y - T, H - 43], [xr, Y, H], { remark: 'glued under the shelf: stiffens it and hides the cables' });
  for (const [x, s] of [[xl, -1], [xr, 1]]) dowelJoint(b, { at: [[x, Y - T / 2, H - 22]], dir: [s, 0, 0], L: 40, into: 13, seam: [[x, Y - T / 2, H - 40], [x, Y - T / 2, H - 3]], label: 'back rail–side' });
  b.glueSeamLine([xl + 30, Y - T / 2, H], [xr - 30, Y - T / 2, H]); b.glue(1);
  if (c.p.cable) b.hole({ pos: [-50, Y - 55, H + T], dir: [0, 0, -1], d: 32, L: T, to: [50, Y - 55, H + T], label: 'cable slot 32 × 132 (2× Ø32, cut out in between)' });
  b.end();
}

/** Floor board of a drawer, dowelled between side and divider. */
function drawerFloor(c, s) {
  const { p, b, A, X, Y } = c, x0 = s > 0 ? X - T - p.drawerWidth : -X + T, x1 = x0 + p.drawerWidth;
  A.block('Drawer floor', '15x95', [x0, -Y, 0], [x1, -Y + 95, TF], { glued: true });
  for (const q of distribution(-Y + 95, Y, 95, 0, 'equal')) A.block('Drawer floor', '15x95', [x0, q.a0, 0], [x1, q.a1, TF], { rip: q.rip, ripCuts: q.rip ? 1 : 0, glued: true, visible: 'upper' });
  b.glue(3);
  for (const [x, dir] of [[x0, -1], [x1, 1]]) dowelJoint(b, { at: [-Y + 30, Y - 30].map((y) => [x, y, TF / 2]), dir: [dir, 0, 0], d: 6, L: 30, into: 13, seam: [[x, -Y + 5, TF / 2], [x, Y - 5, TF / 2]], label: 'drawer floor–side' });
}

/** Drawer of 15 mm pine that slides on a floor board, the front flush between side and divider. */
function drawer(c, s) {
  const { p, b, A, X, Y, H } = c, x0 = s > 0 ? X - T - p.drawerWidth : -X + T, x1 = x0 + p.drawerWidth;
  b.newUnit();                                             // the drawer lies loose on the floor board
  const room = H - TF - 3, h = Math.min(95, room - 9 - 2), z0 = TF + 1, a = x0 + 1.5, e = x1 - 1.5, len = 2 * Y - 30;
  b.begin('Drawer', 'box of 15 mm pine on a plywood bottom, front glued and screwed on from inside');
  const zb = z0 + 9, y0 = -Y + T;
  b.sheet({ name: 'Drawer bottom', kind: 'plywood', thickness: 9, min: [a, y0, z0], max: [e, y0 + len, zb], visible: 'upper' });
  for (const [u, dx] of [[a, 7.5], [e - 15, 7.5]]) {
    A.block('Drawer side', '15x95', [u, y0, zb], [u + 15, y0 + len, zb + h], { rip: h < 95 ? h : undefined, ripCuts: h < 95 ? 1 : 0 });
    for (const y of [y0 + 30, y0 + len / 2, y0 + len - 30]) A.screw([u + dx, y, z0], [0, 0, 1], { through: 9, receive: h, insertion: 16, type: 'woodScrew', label: 'drawer bottom–side (from below)' });
  }
  for (const [name, v] of /** @type {[string, number][]} */ ([['Inner drawer front', y0], ['Drawer back', y0 + len - 15]])) {
    A.block(name, '15x95', [a + 15, v, zb], [e - 15, v + 15, zb + h], { rip: h < 95 ? h : undefined, ripCuts: h < 95 ? 1 : 0 });
    for (const x of [a + 35, e - 35]) A.screw([x, v + 7.5, z0], [0, 0, 1], { through: 9, receive: h, insertion: 16, type: 'woodScrew', label: 'drawer bottom–front/back (from below)' });
  }
  const zf = TF + room + 1.5;
  A.block('Drawer front', '21x95', [a, -Y, z0], [e, y0, Math.min(zf, z0 + 95)], { rip: Math.min(zf - z0, 95) < 95 ? Math.min(zf - z0, 95) : undefined, ripCuts: zf - z0 < 95 ? 1 : 0, visible: 'front', remark: 'round over the edges' });
  if (zf - z0 > 95) A.block('Drawer front', '21x95', [a, -Y, z0 + 95], [e, y0, zf], { rip: zf - z0 - 95, ripCuts: 1, visible: 'front', glued: true });
  for (const x of [a + 30, e - 30]) A.screw([x, y0 + 15, zb + h / 2], [0, -1, 0], { through: 15, receive: T, insertion: 14, type: 'woodScrew', label: 'inner front–drawer front (from inside, + glue)' });
  b.glue(1);
  b.hardware({ id: 'woodKnob', pos: [(a + e) / 2, -Y, (z0 + zf) / 2], n: [0, -1, 0], as: [1, 0, 0], size: [40, 40, 2], colour: '#c9a267', label: 'knob', explanation: 'with a 45 mm screw through both fronts' });
  b.end();
  c.drawerInside = `${Math.round(e - a - 30)} × ${Math.round(len - 30)} × ${Math.round(h)}`;
}

function finish(c) {
  const { p, b, X, Y, H, sides } = c, span = c.free;
  const kg = p.screens * MONITOR;
  b.bending({ name: `Shelf with ${p.screens} screen(s) and some books`, L: span, t: T, w: p.depth, P: 0.625 * (kg + 4) * 9.81, duration: 'long' });
  b.message('info', `Screens up to ${MONITOR} kg each. Put a monitor foot fully on the shelf, over a side or near one; a monitor arm does not clamp on 21 mm boards under load.`);
  b.article('feltPads', 1, 'under the side pieces, so it does not scratch the desk');
  b.size('front', [-X, 0, H + T], [X, 0, H + T], 'h', 'upper', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H + T], 'v', 'left', 0);
  b.size('side', [0, -Y, H + T], [0, Y, H + T], 'h', 'upper', 0);
  b.infoLine('Outside dimension (W × D × H)', `${p.width} × ${p.depth} × ${H + T} mm`);
  b.infoLine('Room for the keyboard', `${Math.round(span)} mm wide, ${H - 43} mm high at the back rail, ${H} mm in front`);
  if (sides.length) b.infoLine('Inside of a drawer (W × D × H)', `${c.drawerInside} mm`);
  b.step('Glue the shelf from boards, and the sides and drawer floors; let them dry overnight, sand flat and cut to size.');
  b.step('Drill the dowel holes with a jig: 13 mm deep into the underside of the shelf. Saw the cable slot and round its edges.');
  b.step(sides.length ? 'Glue the back rail and the drawer floors between the sides and dividers, and press this frame onto the dowels of the shelf at once, upside down on a flat table; check that everything is square.' : 'Glue the back rail between the sides and press them onto the dowels of the shelf at once, upside down on a flat table; check that everything is square.');
  if (sides.length) b.step('Drawers: screw the bottom under sides, front and back, then screw the drawer front on from inside. Sand the edges until the drawer slides easily and rub the floor with candle wax.');
  b.step('Varnish all sides and stick the felt pads under the sides.');
}

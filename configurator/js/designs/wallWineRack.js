// Wall wine rack: upright beams 45 × 95 against the wall with holes for the bottle neck drilled at an angle. The bottle sticks up and out to the
// front (label visible), like the usual "vinhållare för vägg". No loose parts: every upright hangs on the wall with 2 countersunk wall screws +
// plugs, the holes filled with a wood plug.
import { orderHouseFixings } from '../blocks/houseFixings.js';
import { parseSize } from '../core/catalogue.js';
import { finishParameter } from '../blocks/parameters.js';

const BOTTLE = { d: 82, neck: 30, kg: 1.5, length: 300 };

export default {
  id: 'wallWineRack',
  category: 'Kitchen & dining',
  name: 'Wall wine rack (bottles angled)',
  sv: 'Vinhållare för vägg',
  outside: false,
  description: 'Wall wine rack: planed beams 45 × 95 with angled drilled holes Ø32 for the bottle neck. The bottles point upwards at an angle towards the front – for display and for bottles that will be opened within a few months.',
  parameters: [
    { id: 'bottles', label: 'Bottles per column', group: 'Dimensions', type: 'number', min: 2, max: 10, step: 1, defaultValue: 5 },
    { id: 'columns', label: 'Columns', group: 'Dimensions', type: 'number', min: 1, max: 4, step: 1, defaultValue: 2 },
    { id: 'corner', label: 'Bottle angle', group: 'Dimensions', type: 'number', unit: '°', min: 10, max: 30, step: 5, defaultValue: 15, hint: 'horizontal at the top; the steeper the angle, the more of the label you see' },
    { id: 'beam', label: 'Beam', group: 'Material', type: 'choice', defaultValue: '45x95', options: [{ value: '45x95', label: '45 × 95 mm (planed spruce)' }, { value: '45x70', label: '45 × 70 mm (narrower)' }] },
    { id: 'showBottles', label: 'Show bottles (3D and drawing)', group: 'Options', type: 'tick', defaultValue: true },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['structural'],
  fixMat: () => 'galvanised',

  build(p, b) {
    const { t, w } = parseSize(p.beam);                  // t = depth (from the wall), w = width (visible face)
    const a = (p.corner * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const n = p.bottles, k = p.columns;
    const dHole = 32;
    // centres: the bottles lie parallel; square to their axis ≥ bottle + 12 mm of room to grip
    const pitch = Math.ceil((BOTTLE.d + 12) / ca / 5) * 5;
    const end = 70;                                    // timber above the top and below the bottom hole
    const L = (n - 1) * pitch + 2 * end;
    const column = Math.max(w, BOTTLE.d) + 60;             // column centres: neighbouring bottles do not touch
    const z0 = 0;                                       // underside of the rack (on the wall at ± 900 mm)
    const xs = Array.from({ length: k }, (_, i) => (i - (k - 1) / 2) * column);
    if (w - dHole < 2 * 18) { b.message('error', `Beam ${p.beam} too narrow for holes Ø${dHole}.`); b.abort(); return; }

    // bottle as an illustration (only 3D/drawing): neck through the hole to just before the wall, shoulder ± 60 mm in front of the beam
    const u = [0, -ca, sa], e1 = [1, 0, 0], e2 = [0, sa, ca];
    const at = (c, sAs, r, th) => c.map((v, i) => v + u[i] * sAs + r * (Math.cos(th) * e1[i] + Math.sin(th) * e2[i]));
    const cylinder = (name, c, s0, s1, d, colour) => b.cladding({ name, poly: Array.from({ length: 8 }, (_, j) => at(c, s0, d / 2, (j * Math.PI) / 4 + Math.PI / 8)), n: u, as: e1, t: s1 - s0, colour, seeThrough: 0.8 });
    const bottle = (c) => {
      cylinder('Bottle (neck)', c, -(t / ca - 5), 60, BOTTLE.neck, '#1f3d2b');
      cylinder('Bottle', c, 60, 60 + 220, BOTTLE.d, '#1f3d2b');
    };
    for (const xc of xs) {
      if (xc !== xs[0]) b.newUnit();               // every upright hangs on the wall by itself
      b.block({ name: 'Upright', section: p.beam, min: [xc - w / 2, -t, z0], max: [xc + w / 2, 0, z0 + L], chamfer: [{ direction: [0, 0, 1], size: 20 }, { direction: [0, 0, -1], size: 20 }], remark: `lightly round over all edges; ${n} holes Ø${dHole} at ${p.corner}°` });
      // neck holes: drilled from the front down to the rear, so the bottle sticks up to the front
      for (let i = 0; i < n; i++) {
        const z = z0 + end + i * pitch;
        b.hole({ pos: [xc, -t, z], dir: [0, ca, -sa], d: dHole, L: t / ca, label: `neck hole Ø${dHole} at ${p.corner}° (Forstner bit, drilling jig)` });
        if (p.showBottles) bottle([xc, -t, z]);
      }
      // hanging: 2 countersunk wall screws between the holes (top and bottom), hole filled with a wood plug
      for (const z of [z0 + end / 2, z0 + L - end / 2]) b.hole({ pos: [xc, -t, z], dir: [0, 1, 0], d: 10, L: t, label: 'wall: screw 6 × 80 + plug, Ø10 countersunk and filled with a wood plug' });
    }
    orderHouseFixings(b);
    b.article('woodDowel', 2 * k, 'wood plug Ø10 over the countersunk wall screw (glue in, plane flush)');

    // ---- sizes and info ----
    const X0 = xs[0] - w / 2, X1 = xs[k - 1] + w / 2;
    b.size('front', [X0, 0, z0 + L], [X1, 0, z0 + L], 'h', 'upper', 0);
    if (k > 1) b.size('front', [xs[0], 0, z0], [xs[1], 0, z0], 'h', 'lower', 0);
    b.size('front', [X0, 0, z0], [X0, 0, z0 + L], 'v', 'left', 0);
    if (n > 1) b.size('front', [X0, 0, z0 + end], [X0, 0, z0 + end + pitch], 'v', 'left', 1);
    b.size('side', [0, -t, z0 + L], [0, 0, z0 + L], 'h', 'upper', 0);
    b.infoLine('Bottles', `${n * k} (${k} × ${n}), centre-to-centre ${pitch} mm, ${p.corner}° upwards`);
    b.infoLine('Weight full', `± ${Math.round(n * k * BOTTLE.kg)} kg on the wall (${Math.round(n * BOTTLE.kg)} kg per upright)`);
    b.message('info', `Hang the rack with the bottom at ± 900 mm. Wall: per upright 2 screws 6 × 80 with plugs for masonry or concrete; in plasterboard with cavity plugs (± ${Math.round(n * BOTTLE.kg)} kg per upright) or preferably into a stud. Bottles pointing upwards are not for long storage: drink them within a few months.`);

    b.step(`Cut the uprights to ${Math.round(L)} mm and chamfer the four corners (20 mm, 45°). Lightly round over all edges and sand (K120 → K180).`);
    b.step(`Mark out the holes: centre of the beam, first hole ${end} mm from the bottom, then every ${pitch} mm. Drill them with a Forstner bit Ø${dHole} at ${p.corner}° (drilling jig: a small block with an angled hole, or the drill stand tilted), from the front downwards-backwards.`);
    b.step('Drill a countersunk hole Ø10 at the top and bottom for the wall screw; oil or varnish the wood.');
    b.step(`Hang the uprights level and plumb, ${column} mm centre-to-centre, with 2 screws and plugs per upright. Glue the wood plugs into the countersunk holes and plane them flush.`);
  },
};

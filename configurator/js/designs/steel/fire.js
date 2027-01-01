// Fire basket and grill tripod: bare steel, no tube near the fire that is closed all round (hot air in it would burst the weld).
import { number } from '../../blocks/parameters.js';
import { bar, evenly, weldingDone } from '../../blocks/steelFrame.js';

const base = { outside: true, welded: true, category: 'Yard & outdoor living', groups: () => ['steelFlat', 'steelRod', 'steelTube'], fixMat: () => 'galvanised' };
const bareSteel = (b) => b.message('info', 'Leave the steel bare or use stove paint: ordinary paint burns off, and galvanised steel gives poisonous fumes in a fire. It rusts brown; keep it dry and it lasts for years.');
const fireRules = (b) => b.message('info', 'Only outdoors, on gravel, stone or sand, at least 3 m from anything that can burn. Check first whether there is a fire ban (eldningsförbud), keep water ready, and never leave the fire alone.');

/** Square hoop of flat bar on edge round half size S (outside), centre height z: two through, two between. */
function hoop(b, name, section, S, z, label) {
  const [t] = section.split('x').map(Number);
  for (const s of [-1, 1]) {
    bar(b, { name: `${name}, long`, section, p: [-S, s * (S - t / 2), z], q: [S, s * (S - t / 2), z], n: [0, 1, 0] });
    bar(b, { name: `${name}, short`, section, p: [s * (S - t / 2), -S + t, z], q: [s * (S - t / 2), S - t, z], n: [1, 0, 0], weld: 'pq', a: 3, label });
  }
}

/** @type {import('../../types').Design} */
export const fireBasket = {
  ...base, id: 'fireBasket', name: 'Fire basket', sv: 'Eldkorg',
  description: 'Square fire basket of thick flat and round bar for an evening round the fire: a close grid holds the logs and lets the ash fall through. You need to be able to weld.',
  parameters: [number('size', 'Size', 350, 600, 450), number('basket', 'Height of the basket', 200, 350, 250), number('ground', 'Grid above the ground', 150, 300, 200)],
  build(p, b) {
    const S = p.size / 2, zl = p.ground, zt = zl + p.basket, F = 8, R = 6, in0 = S - F, up = zl + 18;
    b.begin('Lower hoop with grid', 'flat bars on edge welded to a square; the grid between them');
    hoop(b, 'Lower hoop', '8x50', S, zl + 25, 'corner of the lower hoop');
    for (const y of evenly(-in0 + 24, in0 - 24, 40)) bar(b, { name: 'Grid rod', section: '16x16', p: [-in0, y, zl + 9], q: [in0, y, zl + 9], n: [0, 0, 1], weld: 'pq', a: 3, label: 'grid rod–lower hoop' });
    b.end();
    b.begin('Upper hoop', 'flat bars on edge welded to a square; round the top edges');
    hoop(b, 'Upper hoop', '8x50', S, zt - 25, 'corner of the upper hoop');
    b.end();
    // rods inside both hoops, on all four sides
    const at = evenly(-in0 + R, in0 - R, 80), c = in0 - R;
    const rods = at.flatMap((u, i) => [[u, -c, 0, -1], [u, c, 0, 1], ...(i > 0 && i < at.length - 1 ? [[-c, u, -1, 0], [c, u, 1, 0]] : [])]);
    for (const [x, y, dx, dy] of rods) {
      bar(b, { name: 'Upright rod', section: '12x12', p: [x, y, up], q: [x, y, zt], n: [1, 0, 0] });
      for (const [a, e] of [[up + 3, zl + 47], [zt - 47, zt - 3]]) b.weld({ points: [[x + dx * R, y + dy * R, a], [x + dx * R, y + dy * R, e]], a: 3, label: 'upright rod–hoop' });
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      bar(b, { name: 'Leg', section: '8x50', p: [x * (S - 25), y * (S + 4), 0], q: [x * (S - 25), y * (S + 4), zt], n: [0, 1, 0], remark: 'round the lower corners' });
      for (const u of [S - 50, S]) for (const [a, e] of [[zl + 3, zl + 47], [zt - 47, zt - 3]]) b.weld({ points: [[x * u, y * S, a], [x * u, y * S, e]], a: 3, label: 'leg–hoop' });
    }
    b.size('front', [-S, 0, zt], [S, 0, zt], 'h', 'upper', 0); b.size('front', [-S, 0, 0], [-S, 0, zt], 'v', 'left', 0); b.size('front', [-S, 0, 0], [-S, 0, zl], 'v', 'left', 1);
    b.size('side', [0, -S - 8, zt], [0, S + 8, zt], 'h', 'upper', 0);
    b.infoLine('Outside dimension (L × W × H)', `${p.size} × ${p.size + 16} × ${zt} mm`);
    b.infoLine('Logs', `up to ± ${Math.floor((p.size - 40) / 50) * 5} cm long`);
    bareSteel(b); fireRules(b);
    weldingDone(b, p, { timber: false });
    b.step('Weld both hoops flat on the floor with a square in the corner, then the grid in the lower one.');
    b.step('Stand the lower hoop on blocks, clamp the four legs to both hoops and check that the basket stands level before you weld them.');
    b.step('Weld the rods inside the hoops with a spacer. Grind every sharp point and edge: people walk past it in the dark.');
  },
};

/** @type {import('../../types').Design} */
export const grillTripod = {
  ...base, id: 'grillTripod', name: 'Grill tripod with a hanging grate', sv: 'Grillstativ med hängande galler',
  description: 'Three legs welded under a steel plate, with a grate on chains above the fire: hook it in a higher or lower link for more or less heat. You need to be able to weld.',
  parameters: [number('height', 'Height', 1300, 1800, 1600), number('grate', 'Size of the grate', 350, 500, 450), number('grateHeight', 'Height of the grate', 400, 800, 600)],
  build(p, b) {
    const tube = '30x30x1.5', zp = p.height - 10, r0 = 28, R = p.height * 0.42, S = p.grate / 2, FT = 8;
    // the grate swings free of the legs, which come closer together higher up
    const most = Math.floor((zp * (1 - (S + 50) / (0.866 * R))) / 10) * 10, zg = Math.min(p.grateHeight, most);
    if (zg < p.grateHeight) b.adjusted(`Grate at ${zg} mm: higher up it touches the legs.`);
    b.begin('Tripod', 'three legs under the head plate at 120°, a small plate under each foot');
    bar(b, { name: 'Head plate', section: '10x100', p: [-50, 0, zp + 5], q: [50, 0, zp + 5], n: [0, 0, 1], remark: 'drill a hole Ø13 in the middle; round the corners' });
    for (const a of [90, 210, 330]) {
      const u = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180), 0], n = [-u[1], u[0], 0], q = [u[0] * r0, u[1] * r0, zp], f = [u[0] * R, u[1] * R, FT];
      bar(b, { name: 'Leg', section: tube, p: f, q, n, cutP: [0, 0, 1], cutQ: [0, 0, 1], weld: 'pq', label: 'leg–plate' });
      bar(b, { name: 'Foot plate', section: '8x50', p: [u[0] * (R - 32), u[1] * (R - 32), FT / 2], q: [u[0] * (R + 32), u[1] * (R + 32), FT / 2], n: [0, 0, 1], remark: 'round the corners' });
    }
    b.end();
    b.hole({ pos: [0, 0, p.height], dir: [0, 0, -1], d: 13, L: 10, label: 'hole Ø13 for the eye bolt' });
    b.hardware({ id: 'eyeBoltShort', pos: [0, 0, zp], n: [0, 0, -1], as: [1, 0, 0], size: [25, 25, 8], label: 'eye bolt M12', explanation: 'under the head plate, nut on top' });
    b.newUnit();
    b.begin('Grate', 'square hoop of flat bar with rods between, chain holes near the corners');
    hoop(b, 'Grate hoop', '5x40', S, zg, 'corner of the grate');
    for (const y of evenly(-S + 5 + 24, S - 5 - 24, 28)) bar(b, { name: 'Grate rod', section: '12x12', p: [-S + 5, y, zg + 12], q: [S - 5, y, zg + 12], n: [0, 0, 1], weld: 'pq', a: 3, label: 'grate rod–hoop' });
    b.end();
    const eye = [0, 0, zp - 30];
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const c = [x * (S - 40), y * (S - 2.5), zg + 8];
      b.hole({ pos: [c[0], y * S, c[2]], dir: [0, -y, 0], d: 9, L: 5, label: 'hole Ø9 for the chain' });
      b.chain([c, eye]);
    }
    b.article('chainStainless4', Math.ceil((4 * Math.hypot(S, S, zp - zg) + 400) / 1000), 'four equal lengths from the grate to the eye; no galvanised chain above a fire');
    b.article('quickLink4', 4, 'one per chain, through the hole in the grate');
    b.article('carabiner', 1, 'between the eye and the chains: hook it in another link to raise the grate');
    b.size('front', [-S, 0, zg], [S, 0, zg], 'h', 'lower', 1); b.size('front', [-R, 0, 0], [-R, 0, p.height], 'v', 'left', 0); b.size('front', [-R, 0, 0], [-R, 0, zg], 'v', 'left', 1);
    b.infoLine('Outside dimension', `Ø ${Math.round(2 * R + 64)} × ${p.height} mm`);
    b.infoLine('Load', 'at most 20 kg on the grate');
    b.tilt({ name: 'grate with 20 kg swinging to one side', P: 200, armLoad: Math.max(1, S - R / 2), armWeight: R / 2, advice: 'Lower or smaller grate.' });
    bareSteel(b); fireRules(b);
    b.message('info', 'Food touches the grate: never use galvanised, painted or free-cutting steel there. Burn it out in a hot fire before the first use, and wipe it with cooking oil afterwards.');
    weldingDone(b, p, { timber: false });
    b.step('Draw three lines at 120° on the head plate, stand it upside down and tack the three legs on it. Turn the tripod over: it always stands firm. Then weld all round and put on the foot plates.');
    b.step('Drill a hole of 4 mm at the bottom of every leg just above the foot plate: hot air in a closed tube bursts the weld.');
    b.step('Weld the grate flat on the floor, grind the top smooth, and hang it in four equal chains.');
  },
};

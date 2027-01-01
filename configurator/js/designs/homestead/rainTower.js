// Tower for a 1000-litre water tank (IBC): four heavy posts on footings, double beams bolted to them and diagonal braces on all four
// sides. The height gives the pressure for the garden hose.
import { WOOD_OUTSIDE, finishParameter, fixMatParameter, number } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';
import { reportPreliminary } from '../../blocks/permit.js';
import { evenLaths } from '../../blocks/postBox.js';
import { footing } from '../../core/loads.js';

const P = 95, B = 45, BH = 145, DT = 45, TANK = { x: 1200, y: 1000, h: 1160, kg: 1065 };
const HOLD = 100, FOOT = footing({ N: 6, U: 0.88, depth: 0.6 });   // 100 kg (concrete and the soil on its foot) under every post
const XP = 475, YP = 400;                                  // centre of the posts

export default {
  id: 'rainTower', name: 'Water tower for a 1000-litre tank', sv: 'Vattentorn för 1000-literstank', category: 'Kitchen garden', outside: true,
  description: 'Stands a standard 1000-litre tank (IBC) high enough to water the garden without a pump. Heavy bolted frame with braces on four sides, calculated for a full tank.',
  parameters: [
    number('height', 'Height of the deck', 800, 2000, 1500, { step: 50, hint: 'every metre gives 0.1 bar: 1.5 m is enough for a drip hose or a watering can' }),
    fixMatParameter('hotDipGalvanised'), finishParameter('none'),
  ],
  groups: () => WOOD_OUTSIDE.treated.groups,
  build(p, b) {
    const H = p.height, zt = H - DT, zb = zt - BH, xo = XP + P / 2, yo = YP + P / 2, X = xo + 40, Y = yo + B;
    b.begin('Posts and beams', 'four posts with a beam on both sides of each pair, bolts M12');
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) {
        b.block({ name: 'Tower post', section: '95x95', min: [s * XP - P / 2, e * YP - P / 2, 0], max: [s * XP + P / 2, e * YP + P / 2, zt] });
        b.hardware({ id: 'postShoe', pos: [s * XP, e * YP, 0], n: [0, 0, -1], as: [1, 0, 0], size: [P, P, 5], label: 'post base', explanation: 'post on the concrete footing, 50 mm above the ground' });
        for (const [dx, dz] of [[-20, 45], [20, 85]]) b.bolt({ pos: [s * XP + dx, e * YP - P / 2 - B, zb + dz], dir: [0, 1, 0], clamp: P + 2 * B, d: 12, label: 'beams–post' });
      }
      for (const y0 of [s * YP - P / 2 - B, s * YP + P / 2]) b.block({ name: 'Tower beam', section: '45x145', min: [-X, y0, zb], max: [X, y0 + B, zt], chamfer: { direction: [0, 0, -1], size: 35 } });
    }
    b.end();
    braces(b, { zb, xo, yo });
    const { u } = evenLaths(-X, X, 95, 12);
    b.begin('Deck', 'boards across the beams, two screws per crossing');
    for (const a of u) {
      b.block({ name: 'Deck board', section: '45x95', min: [a, -Y - 10, zt], max: [a + 95, Y + 10, H] });
      for (const y of [-YP - P / 2 - B / 2, -YP + P / 2 + B / 2, YP - P / 2 - B / 2, YP + P / 2 + B / 2]) for (const dx of [24, 71]) b.screw({ pos: [a + dx, y, H], dir: [0, 0, -1], through: DT, receive: BH, insertion: 45, type: 'structuralScrew5', label: 'deck board–beam' });
    }
    b.end();
    boxShape(b, 'Tank 1000 litres (not included)', [-TANK.x / 2, -TANK.y / 2, H + 1], [TANK.x / 2, TANK.y / 2, H + TANK.h], '#dfe6ea', { seeThrough: 0.5 });
    b.article('concreteFooting', 4, 'one under every post, 600 deep or down to the frost-free depth');
    b.article('concreteBag', 4 * (FOOT.bags - 2), `for a cast foot ${FOOT.side} × ${FOOT.side} × 100 under every form tube: with the soil on it ${HOLD} kg per post, against a storm`);
    b.article('hiveStrap', 2, 'over the tank, round the beams');
    report(p, b, { H, X, Y, n: u.length });
  },
};

/** One diagonal per side on the outside of the posts, both ends plumb and bolted; opposite sides slope the other way. */
function braces(b, { zb, xo, yo }) {
  const w = 95, side = (name, c, o, along, out, dir, z1, z0) => {
    // from low on one post to high on the other; c: centre of the posts, o: their outside
    const k = (z1 - z0) / (2 * c), len = Math.hypot(1, k), h = (w / 2) * len, zc = (u) => z0 + (u + c) * k, at = (u, z) => (along === 0 ? [dir * u, out > 0 ? out : out - B, z] : [out > 0 ? out : out - B, dir * u, z]);
    b.part({ name, section: '45x95', poly: [at(-o, zc(-o) - h), at(o, zc(o) - h), at(o, zc(o) + h), at(-o, zc(-o) + h)], n: along === 0 ? [0, 1, 0] : [1, 0, 0], as: along === 0 ? [dir / len, 0, k / len] : [0, dir / len, k / len], length: 2 * o * len + w * k / len, angleA: Math.round((Math.atan(k) * 180) / Math.PI), angleB: Math.round((Math.atan(k) * 180) / Math.PI), remark: 'both ends plumb, flush with the posts' });
    for (const u of [-c, c]) { const q = at(u, zc(u)), m = Math.sign(out); if (along === 0) q[1] = out + m * B; else q[0] = out + m * B; b.bolt({ pos: q, dir: along === 0 ? [0, -m, 0] : [-m, 0, 0], clamp: P + B, d: 12, label: 'brace–post' }); }
  };
  b.begin('Braces', 'a diagonal on each of the four sides, bolts M12');
  for (const s of [-1, 1]) {
    side('Long brace', XP, xo, 0, s * yo, s, zb - 210, 130);
    side('Short brace', YP, yo, 1, s * xo, s, zb - 240, 160);       // 30 mm off the bolts of the long braces in the same post
  }
  b.end();
}

function report(p, b, { H, X, Y, n }) {
  const N = TANK.kg * 9.81;
  b.bending({ name: 'Deck boards (full tank)', L: 2 * YP - P, t: DT, w: 95, n: n - 1, P: 0.625 * N, duration: 'long' });
  b.bending({ name: 'Beams (full tank)', L: 2 * XP, t: BH, w: B, n: 4, P: 0.625 * N, duration: 'long' });
  const wind = Math.round(0.55e-3 * 1.3 * TANK.x * TANK.h);
  b.tilt({ name: 'storm against the tank, a third full, posts bolted to the footings', P: wind, armLoad: H + TANK.h / 2, armWeight: YP, extraKg: 330 + 4 * HOLD });
  b.infoLine('Weight', `full tank ± ${TANK.kg} kg, ± ${Math.round((TANK.kg + 150) / 4)} kg per post`);
  b.infoLine('Water pressure at the tap', `± ${(H / 10000).toFixed(2)} bar at the bottom of the tank, ${((H + 1000) / 10000).toFixed(2)} bar when full`);
  b.infoLine('Outside dimension (W × D × H)', `${2 * X} × ${2 * Y + 20} × ${H} mm, with tank ${H + TANK.h} mm`);
  reportPreliminary(b);
  b.message('info', 'Four footings on firm ground, frost-free, level with each other: a full tank weighs as much as a small car. Clay, peat or filled ground: ask advice first. When one post sinks, empty the tank at once.');
  b.message('info', 'Strap the tank to the beams and keep at least a third of the water in it when a storm is coming. Empty it before the frost.');
  b.message('info', 'Cover the tank with dark cloth or paint, or algae grow in it. Rainwater is not drinking water; mark the tap. Buy a tank that held food, never one with chemicals.');
  b.message('info', 'Children climb on it: board up the lower part, or keep them away. No ladder stays against it.');
  b.size('front', [-X, 0, 0], [X, 0, 0], 'h', 'lower', 0);
  b.size('front', [-X, 0, 0], [-X, 0, H], 'v', 'left', 0);
  b.size('front', [-XP, 0, 0], [XP, 0, 0], 'h', 'lower', 1);
  b.size('side', [0, -YP, 0], [0, YP, 0], 'h', 'lower', 1);
  b.size('side', [0, -Y - 10, 0], [0, Y + 10, 0], 'h', 'lower', 0);
  b.step(`Dig four holes ${FOOT.side} × ${FOOT.side}, 600 deep or down to the frost-free depth. Pour a foot 100 mm thick over the whole bottom, set the form tube ø200 in the wet concrete and fill it in the same go. Set the post bases in it, exactly square and level, and tamp the soil back in layers on the foot: it helps to hold the tower. Let the concrete harden for a week.`);
  b.step('Clamp two posts and their two beams together on trestles, drill the holes in one go and bolt them. Make the second frame the same.');
  b.step('Stand both frames in the post bases, plumb them and bolt the braces on all four sides.');
  b.step('Screw the deck boards on; they tie the two frames together.');
  b.step('Set the empty tank on the deck, strap it and connect the downpipe, the overflow and the tap. Fill it in steps and check every bolt again after a week.');
}

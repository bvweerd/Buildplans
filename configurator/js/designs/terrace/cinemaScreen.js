// Frame for an outdoor cinema screen: two posts on long feet, two rails bolted between them, and a screen that hangs in the frame on
// elastic cord. Sandbags on the feet hold it in a light wind; on grass, guy ropes as well.
import { axes } from '../../blocks/basis.js';
import { knee } from '../../blocks/brace.js';
import { finishParameter, fixMatParameter, number, speciesParameter, WOOD_OUTSIDE } from '../../blocks/parameters.js';
import { boxShape } from '../../blocks/roundShape.js';

const T = 45, PW = 95, RW = 70, FH = 70, GAP = 80, BAG = 15, V = 10;   // posts; rails; feet; room for the cord; sandbag (kg); wind (m/s)

export default {
  id: 'cinemaScreen', name: 'Outdoor cinema screen', sv: 'Duk med ram för utomhusbio', category: 'Yard & outdoor living', outside: true,
  description: 'Frame for a projection screen in the garden, 16:9: the screen hangs tight on elastic cord, two steel cables keep the frame square, and it comes apart with eight bolts.',
  parameters: [
    number('width', 'Width of the picture', 1800, 2700, 2400, { step: 50, hint: 'sit 1.5 to 2.5 times the width away' }), number('bottom', 'Underside of the picture', 600, 1100, 800),
    { id: 'ground', label: 'It stands on', group: 'Layout', type: 'choice', defaultValue: 'grass', options: [{ value: 'grass', label: 'grass: sandbags and guy ropes' }, { value: 'terrace', label: 'a terrace: sandbags only' }] },
    speciesParameter(WOOD_OUTSIDE), fixMatParameter('hotDipGalvanised'), finishParameter('woodOil'),
  ],
  groups: (p) => WOOD_OUTSIDE[p.material].groups,
  fixMat: (p) => p.fixMat,
  build(p, b) {
    const A = axes(b), W = p.width, Hs = Math.round((W * 9) / 16), z0 = p.bottom, z1 = z0 + Hs, xp = W / 2 + GAP, zr = [z0 - GAP - RW, z1 + GAP], H = z1 + GAP + RW;
    const area = (W * Hs) / 1e6, F = 0.625 * V ** 2 * area * 1.3, arm = (z0 + z1) / 2, Yf = Math.min(1000, Math.ceil(Math.max(600, 0.42 * arm + 150) / 50) * 50);
    const R = Math.min(450, zr[0] - FH - 15), k = { p, b, A, R, W, Hs, z0, z1, xp, zr, H, Yf };
    for (const s of [-1, 1]) side(k, s);
    for (const [i, z] of zr.entries()) {
      A.block(i ? 'Top rail' : 'Lower rail', '45x70', [-xp - T, PW / 2, z], [xp + T, PW / 2 + T, z + RW], {});
      for (const s of [-1, 1]) for (const [du, dz] of [[12.5, 18], [12.5, 52]]) b.bolt({ pos: A.p(s * (xp + du), -PW / 2, z + dz), dir: [0, 1, 0], clamp: PW + T, d: 8, nut: false, label: 'post–rail' });
    }
    b.article('wingNut8', 4, 'behind the rails, on the other four bolts, with a washer');
    cables(k);
    screen(k);
    const own = 0.5 * (2 * (H + 2 * Yf) * T * PW + 2 * (2 * xp) * T * RW) / 1e6;
    const need = (1.6 * F * arm) / 9.81 / (Yf - 120), bags = Math.max(4, 4 * Math.ceil((need - 0.8 * own) / BAG / 4));
    ballast(k, bags / 4);
    if (p.ground === 'grass') guys(k);
    b.bending({ name: `Post (wind of ${V} m/s on the screen)`, L: arm - FH - R * 0.7, t: PW, w: T, P: F / 2, kind: 'cantilever' });
    b.bending({ name: `Top rail (wind of ${V} m/s on the screen)`, L: 2 * xp, t: T, w: RW, P: 0.625 * F / 2 });
    b.tilt({ name: `wind of ${V} m/s on the screen, on the sandbags alone`, P: F, armLoad: arm, armWeight: Yf - 120, extraKg: bags * BAG, advice: 'A smaller or lower screen, or more sandbags.' });
    b.message('info', `Only for a calm evening: up to ${V} m/s, when small trees start to sway. Take the screen down after the film and when the wind picks up: it is a sail. The frame without a screen can stay.`);
    b.message('info', `Lay the ${bags} sandbags on the ends of the feet before you hang the screen, and hang it from the bottom up. Keep children from running behind the frame: feet${p.ground === 'grass' ? ' and ropes' : ''} are hard to see in the dark.`);
    b.size('front', [-xp - T, 0, 0], [xp + T, 0, 0], 'h', 'lower', 0);
    b.size('front', [-xp - T, 0, 0], [-xp - T, 0, H], 'v', 'left', 1);
    b.size('front', [-xp - T, 0, 0], [-xp - T, 0, z0], 'v', 'left', 0);
    b.size('front', [-W / 2, 0, H], [W / 2, 0, H], 'h', 'upper', 0);
    b.size('side', [0, -Yf, 0], [0, Yf, 0], 'h', 'lower', 0);
    b.infoLine('Picture', `${W} × ${Hs} mm, ${Math.round(Math.hypot(W, Hs) / 25.4)} inch`);
    b.infoLine('Outside dimension (W × D × H)', `${2 * (xp + T)} × ${2 * Yf} × ${H} mm`);
    b.infoLine('Ballast', `${bags} sandbags of ${BAG} kg, ${bags / 2} on each foot`);
    b.step('Cut the posts, feet, rails and braces. Saw the braces at 45° on both ends and bevel the ends of the feet.');
    b.step('Before the feet go on, lay both posts and both rails flat on the ground. Measure the diagonals, clamp them and drill the eight bolt holes through both. Mark the joints, so every rail comes back in the same place.');
    b.step('Make the two sides flat on the ground: screw the foot to the post from below, check the square and screw a brace on both sides.');
    b.step('Set it up with two people: bolt the lower rail on first, then the top rail from a stepladder, with an eye nut on the outer bolt in every corner. Lay the sandbags on the feet.');
    b.step('Hook the two steel cables crosswise behind the rails in the eye nuts. Tighten the turnbuckles until both diagonals are the same and the frame no longer sways sideways.');
    if (p.ground === 'grass') b.step('Hammer the pegs in at an angle away from the frame, two in front and two behind, and tighten the guy ropes evenly until the posts stand plumb.');
    b.step('Hang the screen with elastic cord through the eyelets, round the rails and posts: first the corners, then the middle of each side.');
  },
};

/** Post on a foot, a brace in front and behind, all in one plane. */
function side({ b, A, xp, H, Yf, R }, s) {
  const x = s > 0 ? xp : -xp - T;
  b.begin('Side', 'post, foot and two braces in one plane');
  A.block('Foot', '45x70', [x, -Yf, 0], [x + T, Yf, FH], { visible: 'upper', chamfer: { direction: [0, 0, 1], size: 30 }, remark: 'bevel the ends; treat them well' });
  A.block('Post', '45x95', [x, -PW / 2, FH], [x + T, PW / 2, H], {});
  for (const y of [-28, 28]) A.screw([x + T / 2, y, 0], [0, 0, 1], { through: FH, receive: 400, insertion: 80, type: 'structuralScrew6', label: 'foot–post (from below)' });
  const end = { type: 'structuralScrew5', insertion: 35 };
  for (const d of [-1, 1]) knee(b, { name: 'Brace', size: '45x70', corner: A.p(x, d * PW / 2, FH), post: [0, 0, 1], beam: [0, d, 0], r: R, n: [1, 0, 0], fastening: { a: 45, k: 45, spread: [-10, 10], post: { ...end, receive: PW, label: 'brace–post' }, beam: { ...end, receive: FH, label: 'brace–foot (from above)' } } });
  b.end();
}

/** Two cables crosswise behind the rails, between eye nuts on the outermost bolts: two bolts close together in a corner do not keep a frame square. */
function cables({ b, xp, zr }) {
  const y = PW / 2 + T, zs = [zr[0] + 18, zr[1] + 52], x = xp + 12.5;
  for (const s of [-1, 1]) for (const z of zs) b.hardware({ id: 'eyeNut8', pos: [s * x, y, z], n: [0, 1, 0], as: [0, 0, 1], size: [30, 20, 16], colour: '#9aa0a6', label: 'eye nut M8', explanation: 'in place of a wing nut, on the outermost bolt in every corner' });
  for (const s of [-1, 1]) b.chain([[-s * x, y + 14, zs[0]], [s * x, y + 14, zs[1]]]);
  b.article('crossCable', 2, 'crosswise behind the screen');
}

function screen({ b, W, Hs, z0, z1, xp, zr }) {
  const y = PW / 2 + 12, x = W / 2;
  b.cladding({ name: 'Projection screen', poly: [[-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1]], n: [0, -1, 0], as: [1, 0, 0], t: 2, colour: '#fbfbf9', kg: Math.round((W * Hs) / 2e6) });
  b.article('projectionCloth', Math.ceil((W * Hs) / 1e5) / 10, `matt white, hemmed, with eyelets every 250 mm; ${W} × ${Hs} mm`);
  b.article('tarpCord', 1, 'laces the screen in the frame');
  const nx = Math.round(W / 300), nz = Math.round(Hs / 300);
  for (let i = 0; i <= nx; i++) { const u = -x + 20 + (i * (W - 40)) / nx; b.chain([[u, y, z0], [u, y, zr[0] + RW]]); b.chain([[u, y, z1], [u, y, zr[1]]]); }
  for (let i = 0; i <= nz; i++) { const z = z0 + 20 + (i * (Hs - 40)) / nz; for (const s of [-1, 1]) b.chain([[s * x, y, z], [s * xp, y - 30, z]]); }
}

/** n sandbags on each end of each foot. */
function ballast({ b, xp, Yf }, n) {
  b.article('sandBag', 4 * n, `± ${BAG} kg each, tied shut; over the ends of the feet`);
  for (const s of [-1, 1]) for (const d of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = s * (xp + T / 2), y = d * (Yf - 130), w = 210 - 30 * (i % 2), h = FH + 1 + i * 92;
    boxShape(b, 'Sandbag', [x - w, y - 115, h], [x + w, y + 115, h + 90], i % 2 ? '#b9a982' : '#c4b48c');
  }
}

/** Guy ropes from the tops of the posts to pegs in front and behind. */
function guys({ b, xp, H }) {
  const z = H - 130, far = Math.round(0.75 * z);
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    const x = s * (xp + T / 2);
    b.hardware({ id: 'eyeScrew', pos: [x, d * PW / 2, z], n: [0, d, 0], as: [0, 0, 1], size: [16, 16, 30], label: 'eye screw', explanation: 'near the top of each post, for the guy ropes' });
    b.chain([[x, d * (PW / 2 + 25), z], [x + s * 250, d * far, 20]]);
    boxShape(b, 'Ground peg', [x + s * 250 - 10, d * far - 10, 1], [x + s * 250 + 10, d * far + 10, 90], '#8b8f94');
  }
  b.article('groundPeg', 4, `for the guy ropes, ± ${Math.round(far / 100) / 10} m in front of and behind the posts`);
  b.article('cord6', 2, `four guy ropes of ± ${Math.ceil((Math.hypot(z, far) + 500) / 100) / 10} m with a tensioner, and a white ribbon so you see them`);
}

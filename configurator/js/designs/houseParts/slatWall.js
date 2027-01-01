// Acoustic slat wall: panels of 15 laths 15 × 27 with gaps of about 13 mm, screwed from behind to cross laths. Black felt or cloth
// between the laths takes up sound; on battens with mineral wool behind, it does that for voices as well. The panels are hung with
// screws in the gaps, where nobody sees them.
import { orderHouseFixings } from './fixings.js';
import { axes } from '../../blocks/basis.js';
import { finishParameter, number } from '../../blocks/parameters.js';

const ST = 15, SW = 27, CT = 15, CW = 69, PITCH = 40, PER = 15, B = 45, FREE = 10, BLACK = '#26282a';

export default {
  id: 'slatWall', name: 'Slat wall (acoustic panel)', sv: 'Ribbpanel / akustikpanel', category: 'Stairs, walls & floors', outside: false,
  description: 'Wall of narrow upright laths with black felt between them, made as panels on the bench and hung with hidden screws. On battens with mineral wool it makes a room clearly quieter.',
  parameters: [
    number('width', 'Width', 600, 4800, 2400),
    number('height', 'Height', 1000, 2700, 2400, { hint: 'from 10 mm above the skirting to 10 mm below the ceiling' }),
    { id: 'behind', label: 'Behind the laths', group: 'Version', type: 'choice', defaultValue: 'wool', options: [{ value: 'wool', label: 'battens with mineral wool 45 mm: best for sound' }, { value: 'felt', label: 'felt, straight on the wall: thin' }] },
    { id: 'ends', label: 'Ends', group: 'Version', type: 'choice', defaultValue: 'walls', options: [{ value: 'walls', label: 'between two walls' }, { value: 'left', label: 'wall on the left, right end free' }, { value: 'right', label: 'wall on the right, left end free' }, { value: 'free', label: 'both ends free' }] },
    finishParameter('furnitureOil'),
  ],
  groups: () => ['planed', 'structural', 'joinery'],
  fixMat: () => 'galvanised',
  build(p, b) {
    const W = p.width, H = p.height, wool = p.behind === 'wool', A = axes(b, { o: [-W / 2, 0, 0], v: [0, -1, 0] });          // v: out of the wall
    const N = Math.round(W / PITCH), s = W / N, k = Math.ceil(N / PER), v = wool ? B : 0;
    // panels with as equal a number of laths as possible; the gaps go on over the joints
    const panels = Array.from({ length: k }, (_, i) => [Math.round((i * N) / k), Math.round(((i + 1) * N) / k)]);
    const nC = Math.ceil((H - 200) / 560) + 1, zs = Array.from({ length: nC }, (_, i) => 40 + (i * (H - 80 - CW)) / (nC - 1));
    const at = panels.map(([a, e]) => { const q = Math.max(1, Math.round((e - a) / 4)); return [a + q, e - q].map((i) => i * s); });   // screws: in a gap at a quarter of the panel
    const c = { p, b, A, W, H, wool, N, s, k, v, panels, zs, free: [['free', 'right'].includes(p.ends), ['free', 'left'].includes(p.ends)], at };
    panelsOnWall(c); if (wool) battens(c); ends(c); orderHouseFixings(b); info(c);
  },
};

function battens({ b, A, W, H, at, free }) {
  b.begin('Battens and mineral wool', 'upright on the wall, screwed into studs or plugs');
  const us = [...(free[0] ? [B / 2] : []), ...at.flat(), ...(free[1] ? [W - B / 2] : [])];
  for (const u of us) {
    A.block('Batten', '45x45', [u - B / 2, 0, 0], [u + B / 2, B, H], { remark: 'plumb; pack out hollows in the wall' });
    for (let i = 0, n = Math.max(2, Math.ceil((H - 200) / 600) + 1); i < n; i++) b.hole({ pos: A.p(u, B, 100 + (i * (H - 200)) / (n - 1)), dir: A.d(0, -1, 0), d: 6, L: B, label: 'structural screw 6 × 100 into a stud (masonry: plug)' });
  }
  const edge = [0, ...us, W];
  for (let i = 0; i + 1 < edge.length; i++) {
    const a = edge[i] + (i ? B / 2 : 0), e = edge[i + 1] - (i + 2 < edge.length ? B / 2 : 0);
    if (e - a > 15) b.cladding({ name: 'Mineral wool 45', poly: [[a, 0], [e, 0], [e, H], [a, H]].map(([u, z]) => A.p(u, 0, z)), n: A.d(0, 1, 0), as: [0, 0, 1], t: B - 2, colour: '#d9d2a8', kg: ((e - a) * H * B * 3e-8) });
  }
  b.article('mineralWool45', Math.ceil((W * H) / 1e5) / 10, 'between the battens; cut it 10 mm too wide so it stays put');
  b.end();
}

function panelsOnWall({ b, A, H, s, v, panels, zs, at, wool }) {
  const v1 = v + CT;
  for (const [i, [a, e]] of panels.entries()) {
    const u0 = a * s, u1 = e * s;
    b.newUnit?.();
    b.begin('Slat panel', 'laths screwed to cross laths from behind', { perKind: true });
    for (const z of zs) A.block('Cross lath', '15x69', [u0 + 0.5, v, z], [u1 - 0.5, v1, z + CW], { remark: 'paint it black before assembly: it shows between the laths' });
    for (let j = a; j < e; j++) {
      const u = (j + 0.5) * s;
      A.block('Slat', '15x27', [u - SW / 2, v1, 0], [u + SW / 2, v1 + ST, H], { visible: 'front', remark: 'straight ones only; round over the front edges (r 2)' });
      for (const z of zs) b.screw({ pos: A.p(u, v, z + CW / 2 + (j % 2 ? 14 : -14)), dir: A.d(0, 1, 0), through: CT, receive: ST, insertion: 10, type: 'woodScrew', label: 'cross lath–slat (from behind, + glue)' });
    }
    // felt in the bays between the cross laths
    const bay = [0, ...zs.flatMap((z) => [z, z + CW]), H];
    for (let j = 0; j < bay.length; j += 2) if (bay[j + 1] - bay[j] > 5) b.cladding({ name: wool ? 'Black cloth' : 'Black felt', poly: [[u0, bay[j]], [u1, bay[j]], [u1, bay[j + 1]], [u0, bay[j + 1]]].map(([u, z]) => A.p(u, v1 - (wool ? 1 : 9), z)), n: A.d(0, 1, 0), as: [0, 0, 1], t: wool ? 1 : 9, colour: BLACK, kg: ((u1 - u0) * (bay[j + 1] - bay[j]) * (wool ? 1e-7 : 1.6e-6)) });
    b.end();
    for (const u of at[i]) for (const z of zs) for (const d of [-20, 20]) {
      if (wool) b.screw({ pos: A.p(u, v1, z + CW / 2 + d), dir: A.d(0, -1, 0), through: CT, receive: B, insertion: 30, type: 'woodScrew', label: 'slat panel–batten (in the gap, black head)' });
      else b.hole({ pos: A.p(u, v1, z + CW / 2 + d), dir: A.d(0, -1, 0), d: 4.5, L: CT, label: 'wood screw 4.5 × 60, black, in the gap into a stud (masonry: plug)' });
    }
  }
}

/** Lath over the open side of a free end: glued and pinned to the ends of the cross laths. */
function ends({ b, A, W, H, v, wool, zs, free }) {
  const D = v + CT + ST;
  for (const [i, isFree] of free.entries()) {
    if (!isFree) continue;
    const u = i ? W : 0, s = i ? 1 : -1;
    A.block('End board', wool ? '21x95' : '21x43', [Math.min(u, u + s * 21), 0, 0], [Math.max(u, u + s * 21), D, H], { rip: D, ripCuts: 1, visible: 'front', remark: 'scribe to the wall; round over the front edges' });
    for (const z of zs) for (const d of [15, 50]) b.hole({ pos: A.p(u + s * 21, wool ? B / 2 : CT / 2, z + d), dir: A.d(-s, 0, 0), d: 1.6, L: 50, label: `finishing nail 1.6 × 60 (dyckert) into the ${wool ? 'batten' : 'end of the cross lath'}, filled` });
    b.glueSeamLine(A.p(u, v + 7, 5), A.p(u, v + 7, H - 5)); b.glue(1);
  }
  if (free.includes(true)) b.article('panelPin', 1, 'end boards');
}

function info({ b, A, W, H, N, s, k, v, wool, panels }) {
  const m2 = Math.ceil((W * H) / 1e5) / 10, n = panels[0][1] - panels[0][0], D = v + CT + ST;
  b.cladding({ name: 'Wall (for orientation)', poly: [[-150, -120], [W + 150, -120], [W + 150, H + 60], [-150, H + 60]].map(([u, z]) => A.p(u, 0, z)), n: A.d(0, -1, 0), as: [1, 0, 0], t: 60, colour: '#cfcfcf', kg: 0 });
  b.article(wool ? 'acousticCloth' : 'acousticFelt', m2, wool ? 'stapled to the back of the laths, so no fibres come out' : 'between the cross laths, glued to the laths with a few dots');
  b.size('front', A.p(0, 0, 0), A.p(W, 0, 0), 'h', 'lower', 0);
  b.size('front', A.p(0, 0, 0), A.p(0, 0, H), 'v', 'left', 0);
  b.size('side', A.p(0, 0, H), A.p(0, D, H), 'h', 'upper', 0);
  b.infoLine('Laths', `${N} pieces, gaps of ${(s - SW).toFixed(1)} mm`);
  b.infoLine('Panels', k > 1 ? `${k} panels of ${n} laths or one more, about ${Math.round(n * s)} mm wide` : `1 panel of ${n} laths`);
  b.infoLine('Depth', `${D} mm`);
  b.message('info', wool ? 'Sound: with 45 mm of mineral wool behind it, bought panels of this kind reach absorption class A. This one works in the same way, but it has not been measured. It makes echo shorter inside the room; it does not stop sound going through the wall.' : 'Sound: felt straight on the wall takes up high tones only (bought panels: about class D). For voices and music choose the battens with mineral wool.');
  b.message('info', `Fire: solid wood is class D, and laths with air behind them catch fire faster than a flat board. Keep the wall 500 mm away from a stove and its flue or more when the stove asks for it, and away from candles. Buy ${wool ? 'cloth' : 'felt'} with a fire class on its label (B-s1,d0), and do not use this wall in a stairwell or another escape route.`);
  b.message('info', 'Sockets and switches: have an electrician bring the box forward to the front of the laths and close it off from the wool. Saw the laths round it on the bench, with a cross lath above and below the hole. Never cover a junction box.');
  b.message('info', 'Corner: let one wall run into the corner and end the other with a lath against it, or finish an outside corner with an end board. Outside wall or cellar: only on a dry wall; wool on the inside of a cold wall can bring damp, so choose the felt there or ask for advice.');
  b.step('Sort the laths, sand them and round over the front edges. Oil them and paint the cross laths black before you screw anything together.');
  b.step(`Make a jig: two straight stops and spacers of ${(s - SW).toFixed(1)} mm. Lay the laths face down in it, square the ends, then glue and screw the cross laths on with one screw per lath: the screw only holds 10 mm. Drill first, with a depth stop: the laths are only 15 mm thick.`);
  b.step(wool ? 'Staple the cloth to the back. Screw the battens plumb on the wall, straight behind the screw gaps, and press the wool between them.' : 'Lay the felt between the cross laths and stick it to the laths.');
  b.step('Hold the first panel level on two spacers of 10 mm and screw it through the gaps with black screws. Set the next one against it: the gap at the joint is the same as the others.');
}

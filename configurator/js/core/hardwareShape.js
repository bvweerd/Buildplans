// Recognisable shapes for hardware (display only): position and size on the drawing come from the main plate in
// b.hardware; this adds knobs, pins, grips and rings.
import { add, sub, mul, norm, cross, dot } from './geo.js';

const METAL = '#4a4a4a', DARK = '#2b2b2b';

/** Prism: polygon (points) extruded over t mm along n. */
function prism(b, name, poly, n, t, colour = METAL) {
  const as = norm(sub(poly[1], poly[0]));
  return b.cladding({ name, poly, n, as, t, colour, kg: 0, hardware: { id: 'shape', label: name, shape: true } });
}
/** Cylinder (12 sides) with axis a from point p, radius r, length L. */
function cylinder(b, name, p, a, r, L, colour = METAL) {
  const A = norm(a), u = norm(Math.abs(A[2]) < 0.9 ? cross(A, [0, 0, 1]) : cross(A, [1, 0, 0])), v = cross(A, u);
  const poly = Array.from({ length: 12 }, (_, i) => add(p, add(mul(u, r * Math.cos((i * Math.PI) / 6)), mul(v, r * Math.sin((i * Math.PI) / 6)))));
  return prism(b, name, poly, A, L, colour);
}
/** Rectangular block: centre c (on the base face), length axis a, width axis w, normal n, sizes l × br × t. */
function smallBlock(b, name, c, a, n, l, br, t, colour = METAL) {
  const A = norm(a), N = norm(n), W = cross(N, A);
  const P = (s1, s2) => add(c, add(mul(A, (s1 * l) / 2), mul(W, (s2 * br) / 2)));
  return prism(b, name, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], N, t, colour);
}

/**
 * Where the short leaf of a T-hinge lies: from the pin away from the long leaf, on the same face. A design that draws a lid open
 * says with `leaf` where the leaf lies then.
 * @param {any} e @returns {{ dir: any, n: any, off?: number }} off: face of the leaf beside the pin, along n
 */
export function shortLeaf(e) {
  const r = norm(sub(e.pos, e.pin ?? e.pos));
  return e.leaf ?? { dir: mul(dot(r, r) > 0.5 ? r : e.as, -1), n: e.n };
}

/** Adds the shape to a hardware item e = {id, pos, n, as, size, hingeAxis, pin}. */
export function hardwareShape(b, e) {
  const { id, pos, n, as, size } = e, [l, w, t] = size, top = add(pos, mul(n, t));
  const W = cross(n, as);
  // screw heads (countersunk, Ø8) on the leaf: u along the length axis, v across
  const heads = (list) => { for (const [u, v] of list) cylinder(b, 'screwHead', add(top, add(mul(as, u), mul(W, v))), n, 4, 0.8, '#777'); };
  if (id === 'footingAnchor40' || id === 'footingAnchor65') heads([[-l * 0.25, -w * 0.25], [-l * 0.25, w * 0.25], [l * 0.25, -w * 0.25], [l * 0.25, w * 0.25]]);
  if (id === 'bracket70' || id === 'bracket40') heads([[-l * 0.1, 0], [l * 0.25, 0]]);                       // leg: corner at u = −l/2
  if (id === 'legBracket') {
    // flanges along both aprons with their screws, and the two nuts on the hanger bolts
    for (const s of [1, -1]) {
      const along = norm(add(mul(as, s), n)), out = norm(sub(n, mul(as, s))), c = add(add(pos, mul(as, (s * l) / 2)), mul(along, 9));
      smallBlock(b, 'flange', c, along, out, 18, w, t, '#a9adb0');
      for (const v of [-20, 0, 20]) cylinder(b, 'screwHead', add(add(c, mul(out, t)), mul(W, v)), out, 4, 1.2, '#777');
    }
    for (const v of [-15, 15]) { cylinder(b, 'nut', add(top, mul(W, v)), n, 7.5, 6.5, '#c9ccce'); cylinder(b, 'hanger bolt', add(top, mul(W, v)), n, 4, 14, '#c9ccce'); }
  }
  if (['hinge75', 'exteriorHinge', 'windowHinge'].includes(id)) heads([[-l * 0.3, 0], [0, 0], [l * 0.3, 0]]);
  if (id === 'strapHinge' || id === 'strapHinge300' || id === 'stableHinge') {
    // eye round the hook of the bolt in the post
    const p = e.pin ?? pos, a = e.hingeAxis ?? [0, 0, 1];
    cylinder(b, 'hingePin', add(add(p, mul(n, t)), mul(a, -45)), a, 9, 90, DARK);
  }
  if (id === 'teeHinge') heads([[-l * 0.35, 0], [0, 0], [l * 0.35, 0]]);
  if (['hasp', 'towerBolt', 'flushBolt', 'cabinHook', 'foldingConsole', 'castor', 'castor100', 'castorFixed50', 'mortiseLock', 'rimLock'].includes(id)) heads([[-l * 0.4, 0], [l * 0.4, 0]]);
  switch (id) {
    case 'hinge75': case 'exteriorHinge': case 'windowHinge': case 'springHinge100': case 'teeHinge': {
      // hinge knuckle (pin) along the hinge axis, at the pin position (usually the edge of the door or lid)
      const a = e.hingeAxis ?? as, p = e.pin ?? pos, L = id === 'teeHinge' ? Math.min(80, w * 2) : Math.min(l, 100);
      cylinder(b, 'hingePin', add(add(p, mul(n, t)), mul(a, -L / 2)), a, id === 'exteriorHinge' ? 7 : 5, L, DARK);
      if (id === 'teeHinge') {
        // short leaf of the T on the other part (on the other side of the pin)
        const q = shortLeaf(e);
        smallBlock(b, 'T-hinge (short leaf)', add(add(p, mul(q.n, q.off ?? 0)), mul(q.dir, 35)), a, q.n, 90, 70, t);
      }
      break;
    }
    case 'woodKnob': {
      cylinder(b, 'knob neck', top, n, 9, 10, '#c9a267');
      cylinder(b, 'knob', add(top, mul(n, 10)), n, l / 2, 16, '#c9a267');
      break;
    }
    case 'woodHandle': case 'woodHandle320': {
      // wooden bar on two blocks, 30 mm from the face
      for (const s of [-1, 1]) smallBlock(b, 'handle foot', add(top, mul(as, s * (l / 2 - 20))), as, n, 20, 14, 26, '#b98d52');
      smallBlock(b, 'handle', add(top, mul(n, 24)), as, n, l, 18, 12, '#c9a267');
      break;
    }
    case 'pivotPin': {
      cylinder(b, 'pivot', pos, n, l / 2, 40, '#888');
      break;
    }
    case 'playHandle':
    case 'pullHandle': {
      // pull handle: bar on two feet, 30 mm from the face
      for (const s of [-1, 1]) cylinder(b, 'handle foot', add(top, mul(as, (s * l) / 2.6)), n, 5, 28, DARK);
      cylinder(b, 'handle', add(add(top, mul(n, 28)), mul(as, -l / 2.2)), as, 6, l / 1.1, DARK);
      break;
    }
    case 'mortiseLock': case 'rimLock': {
      // long plate + lever (horizontal, pointing away to the hinge side) + cylinder on an outside door
      const z = add(top, mul(as, l * 0.12));
      cylinder(b, 'handle neck', z, n, 8, 45, DARK);
      const direction = norm(cross(as, n));
      cylinder(b, 'stool', add(add(z, mul(n, 45)), mul(direction, -10)), direction, 8, 120, DARK);
      if (id === 'rimLock') cylinder(b, 'cylinderLock', add(top, mul(as, -l * 0.24)), n, 11, 6, '#b08d3c');
      break;
    }
    case 'espagnolette': {
      const direction = norm(cross(as, n));
      cylinder(b, 'window handle neck', top, n, 7, 30, DARK);
      cylinder(b, 'windowHandle', add(top, mul(n, 30)), as, 7, 90, DARK);
      void direction;
      break;
    }
    case 'cabinHook': {
      cylinder(b, 'cabin hook rod', add(top, mul(as, -l / 2)), as, 3, l, DARK);
      cylinder(b, 'eyelet', add(top, mul(as, l / 2)), n, 6, 15, DARK);
      break;
    }
    case 'towerBolt': case 'springBolt80': case 'flushBolt': {
      cylinder(b, 'boltLatch', add(top, mul(as, -l / 2)), as, 5, l + 25, DARK);
      cylinder(b, 'boltKnob', top, n, 5, 18, DARK);
      break;
    }
    case 'hasp': {
      cylinder(b, 'padlockEye', add(top, mul(as, l * 0.35)), n, 9, 20, DARK);
      break;
    }
    case 'liftingEye': case 'eyeBoltShort': case 'eyeBolt80': case 'eyeBolt140': case 'eyeBolt240': case 'swingBracket': {
      // eye bolt: ring of 8 segments in the plane (n, as)
      const R = 20, c = add(pos, mul(n, 8 + R));
      for (let i = 0; i < 8; i++) {
        const h0 = (i * Math.PI) / 4, h1 = ((i + 1) * Math.PI) / 4;
        const p0 = add(c, add(mul(n, R * Math.cos(h0)), mul(as, R * Math.sin(h0)))), p1 = add(c, add(mul(n, R * Math.cos(h1)), mul(as, R * Math.sin(h1))));
        cylinder(b, 'eye', p0, sub(p1, p0), 4, Math.hypot(...sub(p1, p0)), DARK);
      }
      cylinder(b, 'eye bolt neck', pos, n, 6, 8, DARK);
      break;
    }
    case 'castor': case 'castorFixed50': case 'castor100': {
      // plate + fork + wheel: Ø50, total height ± 75, or Ø100, total height 128
      const [r, high] = id !== 'castor100' ? [25, 75] : [50, 128], wheel = add(pos, mul(n, high - r));
      for (const s of [-1, 1]) smallBlock(b, 'wheelFork', add(add(pos, mul(n, 6)), mul(W, (s * 14))), as, W, 40, 1, 3, DARK) && prism(b, 'wheelFork', [add(pos, add(mul(W, s * 14), mul(as, -15))), add(pos, add(mul(W, s * 14), mul(as, 15))), add(add(pos, mul(n, high - r)), add(mul(W, s * 14), mul(as, 8))), add(add(pos, mul(n, high - r)), add(mul(W, s * 14), mul(as, -8)))], W, 3, DARK);
      cylinder(b, 'wheel', add(wheel, mul(W, -10)), W, r, 20, '#1d1d1d');
      break;
    }
    case 'hookSmall': {
      // coat hook: arm sloping up + knob
      cylinder(b, 'hook arm', add(top, mul(as, -10)), norm(add(n, mul(as, 0.6))), 4, 55, DARK);
      cylinder(b, 'hook knob', add(add(top, mul(n, 47)), mul(as, 18)), as, 7, 6, DARK);
      break;
    }
    case 'barnHanger': {
      // wheel Ø56 behind the top of the strap, running on the rail
      cylinder(b, 'hanger wheel', add(add(pos, mul(as, l / 2 - 14)), mul(n, -28)), n, 28, 20, DARK);
      cylinder(b, 'hanger bolt', add(top, mul(as, l / 2 - 14)), n, 7, 6, '#777');
      break;
    }
    case 'foldingConsole': {
      // L bracket: second leg under the top; 20 mm thick or less = folded flat, the design draws the arm itself
      if (t > 20) smallBlock(b, 'bracket arm', add(pos, mul(as, l / 2)), mul(n, 1), as, 250, w, 4);
      break;
    }
    case 'footingAnchor40': case 'footingAnchor65': {
      // upright leg on the timber (size), flat leg of 90 on the footing at the bottom edge (along `as` or square to it)
      const atAs = Math.abs(as[2]) >= Math.abs(W[2]), at = atAs ? mul(as, Math.sign(as[2])) : mul(W, Math.sign(W[2]));
      smallBlock(b, 'anchor leg on the footing', add(add(pos, mul(at, -(atAs ? l : w) / 2)), mul(n, 45)), n, at, 90, atAs ? w : l, t);
      break;
    }
    case 'safetySwitch': {
      // box with a red stop button and the green start button beside it
      cylinder(b, 'stopButton', add(top, mul(as, -l * 0.18)), n, 17, 12, '#b3261e');
      cylinder(b, 'startButton', add(top, mul(as, l * 0.28)), n, 8, 4, '#2e7d32');
      break;
    }
    case 'starKnob': {
      cylinder(b, 'knob', top, n, 20, 18, DARK);
      break;
    }
    default: break;
  }
}

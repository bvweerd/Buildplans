// Two gas springs under a hinged lid: forces over the whole swing. Pure arithmetic, in N, mm and Nm.
// Coordinates from the hinge line with the lid closed: v towards the front, w up. The lid turns backwards over θ.

/** Gas spring as sold for trailers and hoods: length between the ball studs when out, stroke, and the forces to choose from. */
export const SPRING = { out: 540, stroke: 230, forces: [50, 80, 100, 120, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 1000] };
/** Force compared with 20 °C (gas law and seal friction): frost of −10 °C, a summer day. */
export const COLD = 0.82, WARM = 1.08;
/** A spring pushes about 30 % harder when it is pushed in completely. */
const RISE = 0.3;

const turn = ([v, w], th) => [v * Math.cos(th) - w * Math.sin(th), v * Math.sin(th) + w * Math.cos(th)];

/**
 * kg, cv, cw: weight of the lid and its centre of gravity; a: ball stud on the fixed part; l: ball stud on the lid;
 * arm: distance from the hinge to where you take hold; open: angle of the open lid in rad.
 * share: part of the moment of the closed lid that the springs carry at 20 °C.
 */
export function gasSprings({ kg, cv, cw, a, l, arm, open = Math.PI / 2, share = 0.7 }) {
  const weight = (th) => (kg * 9.81 * turn([cv, cw], th)[0]) / 1000;                       // + closes the lid
  const at = (th) => { const q = turn(l, th), L = Math.hypot(q[0] - a[0], q[1] - a[1]); return { L, lever: (a[0] * q[1] - a[1] * q[0]) / L, rise: 1 + (RISE * (SPRING.out - L)) / SPRING.stroke }; };
  const push = (F, th) => { const s = at(th); return (2 * F * s.rise * s.lever) / 1000; };   // + opens the lid
  const ideal = (share * weight(0)) / push(1, 0);
  const F = SPRING.forces.reduce((x, y) => (Math.abs(y - ideal) < Math.abs(x - ideal) ? y : x));
  const hand = (f, th) => ((weight(th) - push(F * f, th)) / arm) * 1000;                    // + lift, − pull it back
  const swing = Array.from({ length: 31 }, (_, i) => (open * i) / 30);
  const most = (f) => Math.max(...swing.map((th) => Math.abs(hand(f, th))));
  let stands = 0;                                                                              // from this angle on it stays open by itself
  for (const th of swing) if (hand(COLD, th) > 0) stands = th;
  return {
    F, ideal, fits: ideal <= SPRING.forces.at(-1) * 1.05, short: at(0).L, long: at(open).L,
    reaches: at(0).L >= SPRING.out - SPRING.stroke + 8 && Math.max(...swing.map((th) => at(th).L)) <= SPRING.out - 5,
    lift: hand(1, 0), liftCold: hand(COLD, 0), shutWarm: hand(WARM, 0), back: -hand(1, open), backWarm: -hand(WARM, open), most: Math.max(most(COLD), most(WARM)),
    without: (weight(0) / arm) * 1000, holds: -(weight(open) - push(F * COLD, open)), stands: (stands * 180) / Math.PI,
    top: F * at(0).rise * WARM,
  };
}

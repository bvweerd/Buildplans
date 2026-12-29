// Sizes and forces of the cheese turner: everything follows from the cheese. The axle is the origin of the rotor (x along the
// axle, y to the rear, z up).
import { cheeseKg } from '../shared.js';

export const TB = 21, GAP = 10, R45 = 45;                  // plank; play above a cheese; the 45 mm timber
export const RUN = { t: 21, h: 33 };                       // runner that holds the plank ends, above and below
const SAG = 18;                                            // how far a cheese sinks between its two rear battens
export const HUB = 85;                                     // rotor to wall: flange hub 40 + bearing 35 + 10 mm play
const MAX_LENGTH = 1000;                                   // longest plank between the end frames
/** Drive: worm gear motor, chain 1:4, losses in chain and bearings. */
const MOTOR = { Nm: 12, rpm: 6, ratio: 4, efficiency: 0.85 };
/** Height of the motor below the axle, room under the rotor for a water tray, foam between the studs. */
export const MOTOR_DROP = 190, FLOOR_ROOM = 70, PIR = 30;

/** @param {any} p */
export function sizes(p) {
  const D = p.cheeseDiameter, h = p.cheeseHeight, r = D / 2;
  const cell = D + 30, most = Math.max(1, Math.floor((MAX_LENGTH - 2 * RUN.t) / cell)), per = Math.min(p.perTier, most), n = p.tiers;
  const Lr = per * cell + 2 * RUN.t;
  // opening between the two rear battens: the cheese rests on both edges and cannot roll
  const open = 2 * Math.sqrt(SAG * (D - SAG));
  const yb = r - SAG, ys = yb - (D + 12);                  // front of the battens; front edge of the planks
  const yr = yb + TB, pitch = h + GAP + TB;
  const zs = Array.from({ length: n + 1 }, (_, i) => -(n * pitch) / 2 - TB / 2 + i * pitch);   // undersides of the planks
  // the long rails stay clear of the outer planks, so these slide out as well
  const Zr = (n * pitch) / 2 + TB / 2 + R45 + 1;
  const reach = Math.hypot(Math.max(-(ys - R45), yr + R45), Zr);   // farthest corner from the axle
  const C = Math.ceil((reach + 15) / 5) * 5;                // free radius in the cabinet
  const Xi = Lr / 2 + 2 * R45 + HUB;                        // inside of the side walls
  const Zd = p.standHeight + 22, Za = Zd + Math.max(FLOOR_ROOM + C, 312), Zt = Za + C + R45 + 5;
  const kg = cheeseKg(D, h), load = kg * per * n;
  // turning moment with only the tiers above the axle filled (worst: half a turn done, all on one side)
  let arm = 0;
  for (let i = 0; i < n; i++) arm += Math.max(0, (i - (n - 1) / 2) * pitch);
  const oneSided = (per * kg * 9.81 * arm) / 1000, drive = MOTOR.Nm * MOTOR.ratio * MOTOR.efficiency;
  return {
    D, h, r, cell, most, per, n, Lr, open, yb, ys, yr, pitch, zs, Zr, C, Xi, Yi: C, Xo: Xi + R45 + 22, y0: -C, y1: C + R45,
    Zb: p.standHeight, Zd, Za, Zt, kg, load, oneSided, drive, turnTime: 30 / (MOTOR.rpm / MOTOR.ratio),
    xs: Array.from({ length: per }, (_, i) => (i - (per - 1) / 2) * cell),
  };
}

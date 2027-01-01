// Sizes of the threshing machine. x runs along the drum (straw leaves at +x), the front (−y) is where you feed, z is up.
// The two end walls carry everything; the frame carries the bearings and the motor.
export const LEG = 70, RAIL = 45, PLY = 18, BOARD = 20;
export const YI = 285;                                     // inside of the front and rear wall = outside of the legs
/** Drum of eight staves: outer apothem, stave width and thickness, radius over the pegs; play beside the end walls. */
export const DRUM = { a: 47.5 / Math.tan(Math.PI / 8), w: 95, t: 45, tip: 47.5 / Math.tan(Math.PI / 8) + 55, play: 8 };
export const PADDLE = 45;                                  // height of the throwing paddles on the staves
export const ROD = 6, RC = DRUM.tip + 25 + ROD;            // concave: radius of a bar; circle of the bar centres (25 mm of clearance)
export const HEAD = 250;                                   // inside height above the axle
export const OUT = 200, IN = 240;                          // width of the straw outlet and of the feed opening
export const STUD = 45, OPENING = 205;                     // trimmer beside an opening; its height above the axle
export const LOW = 60, MOTOR_BASE = LOW + 95 + 45;           // low rails; top of the motor base
export const GRAVITY = 9.81;

/** Highest speed over the pegs (m/s): 18 for grain, with 10 % on the inverter. */
export const TOP_SPEED = 20;

const FLOOR = 335, CHANNEL = 250;                          // wind channel: top of its floor, height
const CROPS = { grain: { step: 6, mesh: 'weldMesh6' }, beans: { step: 8, mesh: 'chickenWire' } };

export function sizes(p) {
  const XI = p.length / 2, zc = FLOOR + CHANNEL, slot = zc + 24, zp = slot + YI - 25, za = zp + 50, crop = CROPS[p.crop];
  const XF = XI + PLY + LEG + RAIL;                        // outside of the end rails
  const bars = Math.floor(180 / crop.step) + 1;
  return {
    XI, XF, za, zp, slot, zc, zf: FLOOR, channel: CHANNEL, crop, top: za + HEAD, bars,
    gap: 2 * RC * Math.sin((crop.step * Math.PI) / 360) - 2 * ROD,
    angles: Array.from({ length: bars }, (_, i) => Math.PI + ((180 - (bars - 1) * crop.step) / 2 + i * crop.step) * (Math.PI / 180)),
    legX: XI + PLY + LEG / 2, legY: YI - LEG / 2,
    belt: XF + 77, xm: XF + 440,                           // plane of the belt; end of the motor base
    fans: Math.max(157, XI / 2),
    // opening for the grain in the floor of the channel, and the feed and straw openings
    drop: [-70, 150], feed: [-XI, -XI + IN], straw: [XI - OUT, XI],
    midRail: slot + 11, endRail: slot - 2,                 // the right end rail stays 7 mm below the lowest bars, which slide in over it
  };
}

/** Drum speed: rpm for a tip speed in m/s, and the other way round. */
export const rpmFor = (v) => (v * 60000) / (2 * Math.PI * DRUM.tip);
export const tipSpeed = (rpm) => (rpm * 2 * Math.PI * DRUM.tip) / 60000;

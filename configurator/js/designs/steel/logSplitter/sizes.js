// Log splitter: where everything sits. x runs along the beam from the cylinder (0 = front of the rear plate) to the wedge.
/** Force classes: what you buy (bore, rod, pin, relief pressure) and the beam that goes with it. */
export const CLASSES = {
  7: { bore: 70, rod: 40, pin: 30, bar: 180, rated: 210, beam: '140x140', h: 140, bf: 140, tf: 12, tw: 7, cylinder: 'splitCylinder70', pinId: 'splitPin30' },
  10: { bore: 80, rod: 50, pin: 35, bar: 200, rated: 250, beam: '160x160', h: 160, bf: 160, tf: 13, tw: 8, cylinder: 'splitCylinder80', pinId: 'splitPin35' },
};
export const AXIS = 110;                                                    // pins above the top of the beam
export const LUG = { x0: 0, x1: 280, pin: 75, gap: 36, t: 15, rear: 15 };   // plates of the cylinder mount
export const SLED = { length: 200, t: 12, bar: 16, wide: 25, keeper: 10, pusher: 20, ear: 45 };
export const WEDGE = { length: 350, t: 20, h: 220 };
export const CLEAR = 30;                                                    // the pusher stops this far before the edge
export const T = 50, FT = 10, YL = 260, TRAY = 290;                          // legs 50 × 50 × 3, foot plate, outside of the legs, end of the arms

export function sizes(p) {
  const c = CLASSES[p.force], S = Number(p.log), zt = p.height, area = (d) => (Math.PI * d * d) / 4;
  const xf = LUG.pin + S + 250 + SLED.pusher + SLED.ear, xw = xf + S + CLEAR, x1 = xw + WEDGE.length + 20, x0 = -LUG.rear - 15;
  const F = area(c.bore) * c.bar * 0.1, rear = 430, front = x1 - 150;
  return { ...c, S, zt, zb: zt - c.h, xf, xw, x0, x1, F, rear, front, axle: rear - 300 - Math.max(0, S - 500) / 2, back: (area(c.bore) - area(c.rod)) / area(c.bore),
    litres: area(c.bore) * S * 1e-6, arm: zt - c.tf - 20, rail: c.bf / 2 + 35 };
}

// Two bought pneumatic wheels of 400 mm beside a cart (shown), with their hub in the shopping list.
export const WHEEL_R = 200;

/** xa: axle position along the cart, yw: middle of the wheel from the centre, id: article of the wheel, z: height of the axle (more than the radius: the wheels hang free). side: what else belongs to that wheel. */
export function cartWheels(b, { xa, yw, id, z = WHEEL_R, side = (/** @type {number} */ _s) => {} }) {
  const R = WHEEL_R;
  const disc = (name, y, r, t, colour) => b.cladding({ name, poly: Array.from({ length: 24 }, (_, i) => [xa + r * Math.cos((i * Math.PI) / 12), y, z + r * Math.sin((i * Math.PI) / 12)]), n: [0, 1, 0], as: [1, 0, 0], t, colour, kg: 0 });
  for (const s of [-1, 1]) {
    disc('Wheel (bought)', s * yw - 40, R, 80, '#26272a');
    disc('Wheel rim', s > 0 ? yw + 40 : -yw - 44, 95, 4, '#b9bcc0');
    b.hardware({ id, pos: [xa, s * (yw + 44), z], n: [0, s, 0], as: [1, 0, 0], size: [70, 70, 10], shape: false, label: 'wheel hub', explanation: 'pneumatic wheel 400 mm with a washer and split pin on both sides' });
    side(s);
  }
}

/** The axle, round steel of d mm between y = ± half at height z. */
export function cartAxle(b, { xa, z, d, half }) {
  const len = 2 * half;
  b.cladding({ name: `Axle Ø${d}`, poly: Array.from({ length: 12 }, (_, i) => [xa + (d / 2) * Math.cos((i * Math.PI) / 6), -half, z + (d / 2) * Math.sin((i * Math.PI) / 6)]), n: [0, 1, 0], as: [1, 0, 0], t: len, colour: '#8d9095', kg: (Math.PI * d * d / 4) * (len + 20) * 7850e-9 });
}

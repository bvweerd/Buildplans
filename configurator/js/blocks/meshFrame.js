// Flat frame of laths 28 × 45 with mesh behind it, on two hinges and with two sliding bolts: hatch of a sieve drum, of a chicken run.

const T = 28, W = 45;

/**
 * In axes A: u along the frame, v from the front (−v) to the back, z the other way over the frame (a third axis for a lying
 * hatch). u: [u0, u1], z: [z0, z1]; v: back of the laths, where the mesh is; hinged at z1, over the joint with the rail behind it
 * (flush there), bolts near z0.
 * @param {any} A
 * @param {{ u: [number, number], z: [number, number], v: number, name?: string, bolt?: string }} o
 */
export function meshFrame(A, { u: [u0, u1], z: [z0, z1], v, name = 'Hatch', bolt = 'into the rail behind it; also the grip' }) {
  const { b } = A, B = { loose: true, groups: ['batten', 'pressureTreated'] }, hx = Math.min(130, (u1 - u0) / 4);
  b.begin(name, 'frame of laths with mesh behind it, hinged at one side');
  for (const z of [z0, z1 - W]) A.block(`${name} rail`, '28x45', [u0, v - T, z], [u1, v, z + W], B);
  for (const [s, u] of [[1, u0], [-1, u1]]) {
    A.block(`${name} stile`, '28x45', [u, v - T, z0 + W], [u + s * W, v, z1 - W], B);
    for (const [z, d] of [[z0, 1], [z1, -1]]) for (const du of [-11, 11]) A.screw([u + s * (W / 2) + du, v - T / 2, z], [0, 0, d], { through: W, receive: 200, insertion: 35, type: 'structuralScrew5', label: `${name.toLowerCase()} rail–stile` });
    b.hardware({ id: 'hinge75', pos: A.p(u + s * hx, v, z1), n: A.d(0, 0, 1), as: A.d(1, 0, 0), hingeAxis: A.d(1, 0, 0), size: [75, 35, 2], label: 'hinge 75' });
    b.hardware({ id: 'towerBolt', pos: A.p(u + s * hx, v - T, z0 + 22), n: A.d(0, -1, 0), as: A.d(0, 0, 1), size: [40, 30, 12], label: 'sliding bolt', explanation: bolt });
  }
  b.cladding({ name: `${name} mesh`, poly: [A.p(u0 + 5, v + 1, z0 + 5), A.p(u1 - 5, v + 1, z0 + 5), A.p(u1 - 5, v + 1, z1 - 5), A.p(u0 + 5, v + 1, z1 - 5)], n: A.d(0, 1, 0), as: A.d(1, 0, 0), t: 1, colour: '#9a9ea3', mesh: true, seeThrough: 0.3, kg: 0.4 });
  b.end();
}

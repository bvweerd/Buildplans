// Lounge chair in the Adirondack style: the construction of the garden bench with one seat and wide arms.
import { benchParameters, benchGroups, buildBench } from './bench.js';

const lounge = benchParameters({ length: 720, seatHeight: 340, seatDepth: 540, backAngle: 112, backHeight: 560, armrest: true, seatBoard: '28x120', armBoard: '28x145' })
  .map((x) => (x.id === 'length' ? { ...x, label: 'Width', min: 620, max: 900, step: 10 } : x));
export const loungeChair = { // #11
  id: 'loungeChair', name: 'Lounge chair (Adirondack style)', sv: 'Loungestol / Adirondackstol', category: 'Garden furniture', outside: true,
  description: 'Low lounge chair for one person with wide armrests for a glass and an angled back. Same proven construction as the garden bench (vertical legs, separate angled back stile, carriage bolts).',
  parameters: lounge, groups: benchGroups,
  build(p, b) { buildBench(b, p); b.infoLine('Stile', 'Adirondack-like: low seat, angled back, wide arms; seat horizontal instead of sloping back (more stable and easier to build)'); },
};

export const designs = [loungeChair];

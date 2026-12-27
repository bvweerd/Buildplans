// Garden bench with backrest (see bench.js for the construction).
import { benchParameters, benchGroups, buildBench } from './bench.js';

export default {
  id: 'gardenBench',
  category: 'Garden furniture',
  name: 'Garden bench with backrest',
  sv: 'Trädgårdsbänk med ryggstöd',
  outside: true,
  description: 'Classic garden bench: vertical legs, angled back stiles inside the seat rails (carriage bolts through leg, rail and back stile), optional armrests.',
  parameters: benchParameters({ length: 1500, seatHeight: 440, seatDepth: 450, backAngle: 104, backHeight: 420, armrest: true, seatBoard: '28x120', armBoard: '45x95' }),
  groups: benchGroups,
  build(p, b) { buildBench(b, p); },
};

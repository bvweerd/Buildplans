// Loungebank buiten: laag, diep, schuine rug, brede armleuningen voor een glas.
import { benchParameters, benchGroups, buildBench } from './bench.js';

export default {
  id: 'loungeBench',
  category: 'Garden & patio',
  name: 'Outdoor lounge sofa',
  sv: 'Loungesoffa utomhus',
  outside: true,
  marketPrice: { wording: 'Brooklyn outdoor sofa (Baltic Garden)', price: 3055, source: 'Byggmax 2026-11-30' },
  description: 'Low, deep lounge sofa for cushions (± 10 cm thick), angled back and wide armrests. Same construction as the garden bench.',
  parameters: benchParameters({ length: 1800, seatHeight: 360, seatDepth: 620, backAngle: 110, backHeight: 480, armrest: true, seatBoard: '28x145', armBoard: '45x145' }),
  groups: benchGroups,
  build(p, b) {
    buildBench(b, p);
    b.infoLine('Cushions', `seat cushion ± ${Math.round(p.length - 60)} × ${p.seatDepth} × 100 mm`);
  },
};

// Presets of the cabinet family (see cabinet.js).
import { makeCabinet } from './cabinet.js';
import { parseSize } from '../core/catalogue.js';
import { boxParameters, boxBay, boxInfo } from '../blocks/boxes.js';
import { fits, lasting } from '../blocks/beam.js';

export const bookcase = makeCabinet({ // #49
  id: 'bookcase', name: 'Bookcase', sv: 'Bokhylla', category: 'Living room',
  description: 'Open bookcase with fixed shelves and back panel.',
  std: { width: 800, height: 1800, depth: 300, columns: 1, rows: 6, underside: 'plinth' },
  range: { width: [400, 1400], height: [600, 2400], depth: [200, 400], columns: 3 },
  loadPerM: 0.25, loadName: 'books (25 kg/m)',
  info: (p, wc) => [['Books', `± ${Math.round((wc / 1000) * 35 * p.columns * p.rows)} books (paperback)`]],
});

export const cubeShelf = makeCabinet({ // #50
  id: 'cubeShelf', name: 'Cube shelving', sv: 'Kubhylla', category: 'Storage',
  description: 'Cabinet with square compartments, for baskets or books. Can also be used lying down as a low cabinet.',
  std: { width: 1120, height: 1120, depth: 350, columns: 3, rows: 3, underside: 'none' },
  range: { width: [400, 1800], height: [400, 2000], depth: [250, 400] },
  info: (p, wc, hr) => [['Basket', `fits: ${Math.round(wc - 10)} × ${Math.round(hr - 10)} mm`]],
});

export const nightstand = makeCabinet({ // #70
  id: 'nightstand', name: 'Bedside table', sv: 'Sängbord', category: 'Bedroom & kids\' room',
  description: 'Small open cabinet next to the bed, on legs.',
  std: { width: 450, height: 550, depth: 350, columns: 1, rows: 2, underside: 'legs', legHeight: 150 },
  range: { width: [300, 700], height: [400, 750], depth: [250, 450], columns: 2, rows: 3 },
  loadPerM: 0.1, loadName: 'books and lamp',
});

export const recordCabinet = makeCabinet({ // #51
  id: 'recordCabinet', name: 'Record cabinet (LPs)', sv: 'Skivhylla', category: 'Living room',
  description: 'Cabinet for vinyl LPs (315 × 315 mm): compartments at least 330 mm high and 320 mm deep.',
  std: { width: 900, height: 900, depth: 360, columns: 2, rows: 2, underside: 'legs', legHeight: 100 },
  range: { width: [400, 1800], height: [420, 1800], depth: [340, 420] },
  loadPerM: 0.45, loadName: 'LPs (45 kg/m)',
  info: (p, wc, hr) => [['LPs', hr >= 330 ? `± ${Math.round((wc / 1000) * 80 * p.columns * p.rows)} records` : 'compartments too low for LPs (min. 330 mm)']],
  check: (p, b, wc, hr) => { if (hr < 330) b.message('warning', `The compartments are ${Math.round(hr)} mm high: a record sleeve needs 330 mm. Choose a higher cabinet or fewer rows.`); },
});

export const shoeCabinet = makeCabinet({ // #30 (indoors)
  id: 'shoeCabinet', name: 'Shoe rack (open)', sv: 'Skohylla', category: 'Storage',
  description: 'Open shoe cabinet for the hall; shallow compartments, optionally without back for ventilation.',
  std: { width: 800, height: 900, depth: 320, columns: 2, rows: 4, underside: 'plinth', backWall: false },
  range: { width: [400, 1400], height: [400, 1400], depth: [250, 380] },
  loadPerM: 0.1, loadName: 'shoes',
  info: (p, wc) => [['Pair of shoes', `± ${Math.floor(wc / 170) * p.columns * p.rows}`]],
});

export const sideboard = makeCabinet({ // #46
  id: 'sideboard', name: 'Sideboard / low cabinet with doors', sv: 'Skänk', category: 'Living room',
  description: 'Low cabinet with ledged doors per column, a shelf inside. Also as a TV bench with closed bays.',
  std: { width: 1500, height: 800, depth: 400, columns: 3, rows: 2, underside: 'legs', legHeight: 120, shelf: '21x118', doors: true },
  range: { width: [800, 2400], height: [500, 1000], depth: [300, 550], columns: 5, rows: 3 },
  loadPerM: 0.3, loadName: 'tableware (30 kg/m)',
});

const FRONT_RAIL = 69;                                            // the front rail under the top hangs in the top bay

export const boxRack = makeCabinet({
  id: 'boxRack', name: 'Shelving for storage boxes (IKEA SAMLA)', sv: 'Hylla för förvaringslådor', category: 'Storage',
  description: 'Open shelving unit with shelves sized for IKEA SAMLA boxes: choose the box and how many go side by side and on top of each other, and the unit follows.',
  std: { columns: 2, rows: 4, underside: 'plinth', backWall: true, sidePanel: 'closed', shelf: '21x118' }, roughShelf: true,
  range: { width: [400, 2400], height: [400, 2400], depth: [200, 820], columns: 4, rows: 8 },
  derived: {
    parameters: boxParameters(),
    sizes(p, b) {
      const { x, cw, hr, d, q } = boxBay(p);
      const { t: ps, w: pd } = parseSize(p.upright);
      // shelf: thicker when the chosen board bends too much under full boxes (4 large boxes in a row)
      const dBox = Math.max(d, 2 * pd + 60);
      const holds = (m) => { const { t, w } = parseSize(m); return fits(t, w, cw, (q * w) / dBox, 1.5, lasting(t, w)); };
      const shelf = [p.shelf, '45x95', '45x120'].find(holds) ?? '45x120';
      if (shelf !== p.shelf) b.adjusted(`Shelves ${shelf.replace('x', ' × ')}: ${p.shelf.replace('x', ' × ')} bends too much under ${p.perBay} full ${x.name} over ${Math.round(cw)} mm.`);
      const tp = parseSize(shelf).t;
      const zbot = (p.underside === 'legs' ? Math.max(60, p.legHeight) : p.underside === 'plinth' ? 70 : 0) + 69;
      let R = p.rows;
      const height = (n) => zbot + n * (tp + hr) + FRONT_RAIL + tp;
      while (R > 1 && height(R) > 2400) R--;
      if (R < p.rows) b.adjusted(`Rows limited to ${R}: with ${p.rows} rows ${x.name} the cabinet becomes taller than 2.4 m.`);
      const widthAt = (k) => 2 * ps + k * cw + (k - 1) * 45;
      let K = p.columns;
      while (K > 1 && widthAt(K) > 2400) K--;
      if (widthAt(K) > 2400) { b.message('error', `One bay with ${p.perBay} × ${x.name} becomes ${Math.round(widthAt(1))} mm wide: fewer boxes per bay.`); return {}; }
      if (K < p.columns) b.adjusted(`Columns limited to ${K}: with ${p.columns} columns the unit becomes wider than 2.4 m.`);
      const width = widthAt(K);
      const depth = dBox;
      const n = K * R * p.perBay;
      return {
        width, height: height(R), depth, rows: R, columns: K, shelf, extraUpper: FRONT_RAIL,
        loadPerM: q * (300 / depth), loadName: `${x.name} filled (± ${x.kg} kg per box)`,
        info: (_p, wc, hrr) => [boxInfo(p, n, wc, hrr)],
      };
    },
  },
});

export const designs = [bookcase, cubeShelf, nightstand, recordCabinet, shoeCabinet, sideboard, boxRack];

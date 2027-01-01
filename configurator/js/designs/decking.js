// Decking panel / shower mat / plant stand: slats on 2–4 bearers.
import { parseSize } from '../core/catalogue.js';
import { finishParameter } from '../blocks/parameters.js';
import { screwsAcross } from '../blocks/distribute.js';

function makeDecking(preset) {
  const s = preset.std, outside = !!preset.outside;
  return {
    id: preset.id, name: preset.name, sv: preset.sv, category: preset.category, outside, description: preset.description,
    parameters: [
      { id: 'length', label: 'Length', group: 'Dimensions', type: 'number', unit: 'mm', min: preset.range.length[0], max: preset.range.length[1], step: 10, defaultValue: s.length },
      { id: 'width', label: 'Width', group: 'Dimensions', type: 'number', unit: 'mm', min: preset.range.width[0], max: preset.range.width[1], step: 10, defaultValue: s.width },
      { id: 'slat', label: 'Slats', group: 'Material', type: 'choice', defaultValue: s.slat, options: (outside ? ['28x120', '28x145', '22x95', '34x145'] : ['21x43', '21x69', '21x95']).map((m) => ({ value: m, label: m.replace('x', ' × ') + ' mm' })) },
      { id: 'gap', label: 'Gap', group: 'Material', type: 'number', unit: 'mm', min: 3, max: 15, step: 1, defaultValue: s.gap },
      finishParameter(outside ? 'woodOil' : 'lacquer'),
    ],
    groups: () => (outside ? ['deckingBoards', 'pressureTreated'] : ['planed', 'structural']),
    fixMat: () => (outside ? 'stainless_a2' : 'stainless_a2'),
    build(p, b) {
      const { t, w } = parseSize(p.slat);
      const rail = outside ? '45x70' : '21x43', { t: tr, w: wr } = parseSize(rail);
      const L = p.length, B = p.width;
      const nR = Math.max(2, Math.ceil(B / (outside ? 600 : 350)) + 1);
      const ys = Array.from({ length: nR }, (_, i) => -B / 2 + 40 + (i * (B - 80)) / (nR - 1));
      const hr = outside ? wr : tr;                           // bearer on edge (outdoors) or flat (indoors)
      const br = outside ? tr : wr;
      // whole slats over exactly the length set: the gap is adjusted a little (never round the size)
      let n = Math.max(1, Math.round((L + p.gap) / (w + p.gap)));
      if (n > 1 && (L - n * w) / (n - 1) < 2) n--;
      const sp = n > 1 ? (L - n * w) / (n - 1) : 0, L2 = n > 1 ? L : w;
      if (n > 1 && Math.abs(sp - p.gap) > 0.5) b.adjusted(`Gap ${p.gap} → ${sp.toFixed(1)} mm, so that ${n} whole slats fill exactly ${L} mm.`);
      const LR = L2 - 40;                                  // bearers 20 mm inside the outer slats
      for (const y of ys) {
        if (outside) b.block({ name: 'Bottom rail', section: rail, min: [-LR / 2, y - br / 2, 0], max: [LR / 2, y + br / 2, hr] });
        else b.block({ name: 'Bottom rail', section: rail, min: [-LR / 2, y - br / 2, 0], max: [LR / 2, y + br / 2, hr] });
      }
      for (let i = 0; i < n; i++) {
        const x0 = -L2 / 2 + i * (w + sp);
        b.block({ name: 'Slat', section: p.slat, min: [x0, -B / 2, hr], max: [x0 + w, B / 2, hr + t] });
        // every slat fixed, the outer ones too (bearers start 20 mm inside the edge)
        const at = [...new Set(screwsAcross(x0, x0 + w).map((x) => Math.min(Math.max(x, -LR / 2 + 10), LR / 2 - 10)))];
        for (const y of ys) for (const xs of at) if (xs > x0 + 6 && xs < x0 + w - 6) b.screw({ fromRear: true, pos: [xs, y, hr + t], dir: [0, 0, -1], through: t, receive: hr, type: outside ? 'deckScrew' : 'woodScrew', label: 'slat–bottom rail' });
      }
      b.bending({ name: 'Slats (foot of 100 kg)', L: (B - 80) / (nR - 1), t, w, n: Math.max(1, Math.floor(120 / (w + sp))), P: 1000 });
      if (!outside) b.message('info', 'Shower mat: stainless steel screws, round over the slats all round and several coats of varnish or oil; let the mat dry after use.');
      b.size('front', [-L2 / 2, 0, 0], [L2 / 2, 0, 0], 'h', 'lower', 0);
      b.size('side', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'lower', 0);
      b.size('front', [-L2 / 2, 0, 0], [-L2 / 2, 0, hr + t], 'v', 'left', 0);
      b.infoLine('Outside dimension', `${L2} × ${B} × ${hr + t} mm`);
      b.step('Cut slats and bearers to length, round over all edges and sand.');
      b.step(`Lay the bearers parallel, lay the slats on them with ${p.gap} mm spacers, turn the whole over and screw the slats on from below through the bearers (pre-drill).`);
    },
  };
}

export const showerMat = makeDecking({ // #89
  id: 'showerMat', name: 'Slatted shower / bath mat', sv: 'Duschmatta / trall', category: 'Bathroom & sauna',
  description: 'Wooden mat for in or next to the shower or sauna.', std: { length: 600, width: 450, slat: '21x43', gap: 8 },
  range: { length: [300, 1200], width: [300, 800] },
});

export const decking = makeDecking({ // small decking panel
  id: 'decking', name: 'Deck tile / duckboard', sv: 'Trallruta', category: 'Decks, fences & paths', outside: true,
  description: 'Loose deck tile of decking boards on bearers, for tiles, balcony or grass.', std: { length: 1000, width: 1000, slat: '28x120', gap: 6 },
  range: { length: [400, 2400], width: [400, 1800] },
});

export const designs = [showerMat, decking];

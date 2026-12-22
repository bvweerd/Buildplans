// Overview of a polytunnel in all variants with prices (and the timber-frame greenhouse as close to that size as possible) as
// markdown, with the price per m² of floor.
//   node tools/greenhouseVariants.mjs [length] [width] > docs/polytunnel-<length>x<width>.md
import { search, runDesign, defaultParams } from './lib.mjs';

const [length = 10550, width = 5000] = process.argv.slice(2).map(Number);
const SITE = 'https://bvweerd.github.io/Buildplans/configurator/';
const kr = (x) => `${Math.round(x).toLocaleString('en-GB')} kr`;
const perM2 = (v) => kr(v.costs.total / v.m2);
const SHAPE = { polytunnel: 'round', 'polytunnel-gothic': 'gothic' };
const WINTER = { sweep: 'sweep snow', stand: 'snow stays on the roof' };
const NORM = { ec: 'Eurocode', b15: 'EN 13031-1 B15', b5: 'EN 13031-1 B5' };

function compute(id, extra, size = { length, width }) {
  const o = search(id), std = defaultParams(o), p = { ...std, ...size, ...extra };
  const x = runDesign(o, p);
  if (x.exception) throw x.exception;
  const m = x.model, r = x.r, info = (k) => m.info.find((i) => i.label === k)?.value ?? '';
  const arches = info('Arches').match(/^(\d+) ladder arches every (\d+) mm, (\d+) mm high/);
  const errors = m.messages.filter((mm) => mm.type === 'error');
  const adjusted = m.adjustments ?? [];
  const url = `${SITE}#${id}?v=2&${Object.entries(p).filter(([k, v]) => k !== 'shape' && String(v) !== String(std[k])).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
  return {
    p, url, costs: r.costs, weight: r.weight, m2: (p.length * p.width) / 1e6, info,
    n: arches ? +arches[1] : '?', spacing: arches ? +arches[2] : '?', h: arches ? +arches[3] : '?',
    layers: /glued/.test(info('Arches')) ? 2 : 1,
    system: info('Support row') ? 'support rows' : info('Cross tie') ? (/double/.test(info('Cross tie')) ? 'double cross tie' : 'cross tie') : 'free',
    strength: (info('Arch strength').match(/^(ample \(> 300 %\)|\d+ %)/) ?? ['?'])[0],
    note: [...errors.map((f) => `**does not hold**: ${f.text.split('.')[0]}`), ...adjusted.map((a) => `adjusted: ${a.split(';')[0]}`)].join('; '),
  };
}

const out = [];
const line = (s = '') => out.push(s);
line(`# Polytunnel ${length} × ${width} mm: variants and prices (with the timber greenhouse for comparison)`);
line();
line(`Generated with \`node tools/greenhouseVariants.mjs ${length} ${width}\` (${new Date().toISOString().slice(0, 10)}). Prices in Swedish kronor`);
line('from the catalogue (`catalogue/*.yaml`), including timber, fastenings, cladding, concrete and finish; excluding tools and');
line('labour. All other settings are the defaults of the design (douglas, greenhouse film with roll-up side walls, footings,');
line('automatic arch spacing, minimum strength 100 %). Click a price to open the variant in the configurator;');
line('**bold** = the cheapest variant per design basis. Per m² = total divided by the outer size (length × width) of the floor.');
line();
line('- **Shape**: round (half circle) or gothic (pointed arch, higher in the middle).');
line('- **Winter**: sweep snow (the arch carries ± 10 cm of snow) or snow stays (full snow load, Sweden sk 2.5 kN/m²).');
line('- **Design basis**: Eurocode (50 years, like a building), EN 13031-1 B15 (greenhouse, 15 years) or B5 (temporary tunnel, 5 years).');
line('- **Laths**: glued where needed (two layers if that gives fewer arches) or one layer (no glue, more arches).');
line('- **Cross tie**: a lath at ± 2 m in every arch (stiffer: fewer arches; plant strings on it) or free space.');
line('- **System**: free, cross tie, double cross tie (with bolts) or support rows (posts under the arches) – the configurator chooses.');
line();

for (const id of Object.keys(SHAPE)) for (const winter of Object.keys(WINTER)) {
  line(`## ${SHAPE[id] === 'round' ? 'Round' : 'Gothic'}, ${WINTER[winter]}`);
  line();
  line('| Design basis | Laths: choice → chosen | Cross tie | Arches | Spacing | Arch height | System | Strength | Timber | Total | Per m² floor | Remark |');
  line('|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|');
  const rows = [];
  for (const norm of Object.keys(NORM)) for (const laths of ['glued', 'single']) for (const tieRod of ['no', 'yes']) rows.push({ norm, laths, tieRod, v: compute(id, { winter, norm, laths, tieRod }) });
  // cheapest per basis of calculation in bold
  const min = (norm) => Math.min(...rows.filter((x) => x.norm === norm).map((x) => x.v.costs.total));
  for (const { norm, laths, tieRod, v } of rows) {
    const boldFace = v.costs.total === min(norm) ? '**' : '';
    line(`| ${NORM[norm]} | ${laths === 'single' ? 'one layer' : 'where needed'} → ${v.layers === 2 ? '2 layers' : '1 layer'} | ${tieRod} | ${v.n} | ${v.spacing} | ${v.h} | ${v.system} | ${v.strength} | ${kr(v.costs.wood)} | ${boldFace}[${kr(v.costs.total)}](${v.url})${boldFace} | ${perM2(v)} | ${v.note} |`);
  }
  line();
}

line('## Options (extra price compared with the default of each design)');
line();
const options = [
  ['cladding', 'pc', 'polycarbonate multiwall sheet 10 mm instead of greenhouse film'],
  ['sideWall', 'fixed', 'fixed side walls instead of roll-up'],
  ['rollingUp', 'motor', 'rolling up with motors (230 V, thermostat)'],
  ['foundation', 'band', 'concrete kerb all round instead of footings'],
  ['material', 'treated', 'preserved spruce instead of douglas'],
  ['material', 'spruce', 'untreated spruce instead of douglas'],
  ['strength', 125, 'minimum strength 125 %'],
  ['strength', 85, 'minimum strength 85 % (below the standard, own risk)'],
];
line('| Option | Round: total | Round: per m² | Round: difference | Gothic: total | Gothic: per m² | Gothic: difference |');
line('|---|---:|---:|---:|---:|---:|---:|');
const basis = Object.fromEntries(Object.keys(SHAPE).map((id) => [id, compute(id, {})]));
line(`| default (${Object.keys(SHAPE).map((id) => `${SHAPE[id]}: ${WINTER[basis[id].p.winter]}, ${basis[id].n} arches`).join('; ')}) | [${kr(basis.polytunnel.costs.total)}](${basis.polytunnel.url}) | ${perM2(basis.polytunnel)} | – | [${kr(basis['polytunnel-gothic'].costs.total)}](${basis['polytunnel-gothic'].url}) | ${perM2(basis['polytunnel-gothic'])} | – |`);
for (const [k, w, text] of options) {
  const cell = Object.keys(SHAPE).map((id) => {
    const v = compute(id, { [k]: w }), d = v.costs.total - basis[id].costs.total;
    return `[${kr(v.costs.total)}](${v.url}) | ${perM2(v)} | ${d >= 0 ? '+' : '−'}${kr(Math.abs(d))}`;
  });
  line(`| ${text} | ${cell.join(' | ')} |`);
}
line();
line('Combinations add up roughly (the motor needs roll-up side walls with film). Prices are indicative: shop prices');
line('change, and sawing loss and offcuts are in the timber price (whole buyable lengths).');
line();

// ================= timber-frame greenhouse (gable roof, multiwall sheet 16 mm) =================
const GREENHOUSE = search('greenhouse'), kp = (id) => GREENHOUSE.parameters.find((q) => q.id === id);
const kL = kp('length'), kB = kp('width');
const greenhouseSize = {
  length: Math.min(kL.max, Math.max(kL.min, kL.min + Math.round((length - kL.min) / kL.step) * kL.step)),
  width: Math.min(kB.max, Math.max(kB.min, width)),
};
line(`## Timber greenhouse with gable roof (multiwall sheet 16 mm), ${greenhouseSize.length} × ${greenhouseSize.width} mm`);
line();
line(`For comparison: the greenhouse with a timber frame 45 × 145 and multiwall sheet 16 mm, as close as possible to ${length} × ${width}`);
line(`(length in whole sheets of 1050, width max. ${kB.max}). Roof pitch 40°, snow stays, douglas, door in both end walls,`);
line('2 awning windows per roof face with automatic opener; otherwise the defaults.');
line();
line('- **Trusses per sheet**: automatic, one (every 1070, whole sheet per bay) or two (every 535, sheet halved).');
line('- **Foundation**: concrete footings under every stud or a continuous concrete kerb all round.');
line('- **Design basis**: Eurocode (50 years) or EN 13031-1 A15 (greenhouse with stiff cladding, 15 years).');
line();
line('| Design basis | Trusses: choice → chosen | Foundation | Trusses | Strength | Timber | Total | Per m² floor | Remark |');
line('|---|---|---|---|---:|---:|---:|---:|---|');
const kNorm = { ec: 'Eurocode', a15: 'EN 13031-1 A15' }, kSp = { auto: 'automatic', 1: 'one', 2: 'two' };
const kRows = [];
for (const norm of Object.keys(kNorm)) for (const trusses of ['auto', '2']) for (const foundation of ['footings', 'band']) kRows.push({ norm, trusses, foundation, v: compute('greenhouse', { norm, trusses, foundation }, greenhouseSize) });
const kMin = (norm) => Math.min(...kRows.filter((x) => x.norm === norm).map((x) => x.v.costs.total));
for (const { norm, trusses, foundation, v } of kRows) {
  const sp = v.info('Rafters').match(/^(\d+) × every (\d+) mm.*?, (45 × \d+)/), boldFace = v.costs.total === kMin(norm) ? '**' : '';
  const strength = (v.info('Strength').match(/^(ample \(> 300 %\)|\d+ %)/) ?? ['?'])[0];
  line(`| ${kNorm[norm]} | ${kSp[trusses]} → ${sp && +sp[2] > 800 ? 'one' : 'two'} | ${foundation === 'band' ? 'concrete kerb' : 'footings'} | ${sp ? `${sp[1]} × every ${sp[2]}, ${sp[3]}` : '?'} | ${strength} | ${kr(v.costs.wood)} | ${boldFace}[${kr(v.costs.total)}](${v.url})${boldFace} | ${perM2(v)} | ${v.note} |`);
}
line();
line('| Option | Total | Per m² floor | Difference |');
line('|---|---:|---:|---:|');
const kBasis = compute('greenhouse', {}, greenhouseSize);
line(`| default (Eurocode, trusses automatic, footings) | [${kr(kBasis.costs.total)}](${kBasis.url}) | ${perM2(kBasis)} | – |`);
for (const [k, w, text] of [['material', 'treated', 'preserved spruce instead of douglas'], ['doors', 'one', 'door in one end wall'], ['windows', 0, 'no awning windows'], ['opener', 'cabinHook', 'cabin hooks instead of automatic openers'], ['roofPitch', 30, 'roof pitch 30° instead of 40° (more snow on the roof: trusses every 535)']]) {
  const v = compute('greenhouse', { [k]: w }, greenhouseSize), d = v.costs.total - kBasis.costs.total;
  line(`| ${text} | [${kr(v.costs.total)}](${v.url}) | ${perM2(v)} | ${d >= 0 ? '+' : '−'}${kr(Math.abs(d))} |`);
}
process.stdout.write(out.join('\n') + '\n');

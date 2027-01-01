// Many ways a line can stand on a receipt, with what it means. The expected result was written down before the reader was run on
// them. The lines are invented, after the style of Dutch and Swedish DIY stores. A line with '?' may be read in any way as long as
// it is not sure; every other line must be right, and sure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cat } from '../tools/lib.mjs';
import { parseReceipt } from '../configurator/js/app/stock/receipt.js';

/** id or group, size, width, length, count: what is not there is left out. */
const sign = (i) => [i.id ?? i.group, i.size, i.width, i.length, i.count].filter((x) => x !== undefined).join(' ');
const SURE = {
  screws: [
    ['Schroef 5x60 T25 200 st 9,99', 'structuralScrew5 60 200'],
    ['Spaanplaatschroef 4x40 T20 200 stuks  7,99', 'woodScrew 40 200'],
    ['Trallskruv 4,2x55 C4 T20 250 st  149,00', 'deckScrew 55 250'],
    ['Spax schroef 5,0x70/40 200 st  17,95', 'structuralScrew5 70 200'],
    ['SPAANPLAATSCHR PK 4,0X50MM TX20 100ST   5,49 B', 'woodScrew 50 100'],
    ['Vlonderschroef RVS 4,2x55 TX20 250 stuks  29,95', 'deckScrew 55 250'],
    ['Trallskruv rostfri A2 4,2x75 100-pack  189,00', 'deckScrew 75 100'],
    ['Träskruv 4,0x40 200 st   59,00', 'woodScrew 40 200'],
    ['Konstruktionsskruv 6x120 C4 50 st  129:-', 'structuralScrew6 120 50'],
    ['Constructieschroef 8x200 TX40 50 stuks  34,95', 'structuralScrew8 200 50'],
    ['2 x Schroef 4x40 200 st  15,98', 'woodScrew 40 400'],
    ['Schroef 4x40 200 st  2 x 7,99  15,98', 'woodScrew 40 400'],
    ['Träskruv 5x80 FZB 100 st/fp  2 fp  178,00', 'structuralScrew5 80 200'],
    ['Skruv trä 4,0x30 T20 500 st  99,00', 'woodScrew 30 500'],
  ],
  bolts: [
    ['Slotbout M10x120 DIN 603 25 st  24,95', 'carriageBolt M10 120 25'],
    ['Slotbout M8 x 80 verzinkt 10 stuks  6,49', 'carriageBolt M8 80 10'],
    ['Vagnsbult M10x140 varmförzinkad 25-pack  349,00', 'carriageBolt M10 140 25'],
    ['Moer M10 DIN 934 50 st  4,95', 'nutHex M10 50'],
    ['Mutter M8 FZB 100 st  49,00', 'nutHex M8 100'],
    ['Borgmoer M10 25 st  4,95', 'nutLock M10 25'],
    ['Låsmutter M8 50 st  49,00', 'nutLock M8 50'],
    ['Vingmutter M8 10 st  49,00', 'nutWing M8 10'],
    ['Carrosseriering M10 DIN 9021 50 st  5,95', 'washer M10 50'],
  ],
  timber: [
    ['Regel 45x95 C24 4200 3 st 129,15/st', 'structural 45x95 4200 3'],
    ['Regel 45x95 C24 4200 3 st 129,15/st  387,45', 'structural 45x95 4200 3'],
    ['VUREN BALK C24 45X145X3600 FSC  2 x 16,95  33,90 EUR', 'structural 45x145 3600 2'],
    ['4 st Regel gran 45x70 2,4 m   242,40', 'structural 45x70 2400 4'],
    ['Tryckt regel 45x95 NTR/AB 3,6 m  5 st  189,00  945,00', 'pressureTreated 45x95 3600 5'],
    ['Trall 28x120 impregnerad 4,2m 10 st  699,00', 'deckingBoards 28x120 4200 10'],
    ['VLONDERPLANK 28x145x3000 GEIMPR. 8 st  119,60 EUR', 'deckingBoards 28x145 3000 8'],
    ['Tuinpaal geïmpregneerd 70x70x2700  12,95 EUR', 'pressureTreated 70x70 2700 1'],
    ['Råspont 20x95 3600 mm  12 st  568,00', 'panel 20x95 3600 12'],
    ['Läkt 28x45 L=3600 6 st  131,00', 'batten 28x45 3600 6'],
    ['Douglas plank 25x250x4000 3 st  74,85 EUR', 'douglas 25x250 4000 3'],
    ['Planhyvlad furu 21x43 2400  4 st x 105,48', 'planed 21x43 2400 4'],
    ['REGEL 45X45 3000\n6 ST à 49,35   296,10', 'structural 45x45 3000 6'],
  ],
  sheets: [
    ['Plywood 12x1200x2500 2 st  798,00', 'plywood 12 1200 2500 2'],
    ['MDF 12 mm 1220 x 2440 mm  3 st  1295,00', 'mdf 12 1220 2440 3'],
    ['Berken multiplex 18mm 122x244cm  89,95 EUR', 'birchPlywood 18 1220 2440 1'],
    ['Gipsskiva normal 12,5x900x2500  4 st  472,00', 'plasterboard 13 900 2500 4'],
    ['GIPSPLAAT 12,5MM 120X250CM  2 x 10,95 EUR', 'plasterboard 13 1200 2500 2'],
    ['Limfogskiva furu 18x400x1200  279,00', 'gluedPanel_pine 18 400 1200 1'],
    ['Hårdfiberskiva 3,2x1220x2440 mm 2 st  446,00', 'hardFibreboard 3 1220 2440 2'],
    ['Formplywood 21x1200x2500  1 st  1290,00', 'filmFacedPlywood 21 1200 2500 1'],
  ],
  finish: [
    ['Schuurschijf 125 mm K80 5 st  4,95', 'sandpaper 5'],
    ['Schuurschijven 125 mm K80 10-pak 2 x 5,95 11,90', 'sandpaper 20'],
    ['Sliprondell 125mm P120 25 st  199,00', 'sandpaper 25'],
    ['Träolja utomhus 3 L  149,00', 'woodOil 3'],
    ['Lasyr 2,5 liter 2 st  458,00', 'lasyr 5'],
    ['Lijnolieverf wit 750 ml  24,95', 'linseedPaint 0.75'],
    ['Hardwaxolie mat 1L  39,95', 'furnitureOil 1'],
    ['Houtlijm D3 waterbestendig 750 ml  9,95', 'glueLine_outside 0.75'],
    ['Trälim inomhus 750ml  59,95', 'glueLine_inside 0.75'],
  ],
  hardware: [['Hänglås 40 mm väderbeständigt 2 st  198,00', 'padlock 2']],
  // a second batch, written after the reader was made for the first
  more: [
    ['Houtschroef platkop 4,0 x 50 mm T20 verzinkt 200 stuks  9,49 EUR', 'woodScrew 50 200'],
    ['250 st Trallskruv 4,2x55 mm C4  149,00', 'deckScrew 55 250'],
    ['TRÄSKRUV 5,0X90/60 TX25 100ST   99,00', 'structuralScrew5 90 100'],
    ['Skruv konstruktion 8x240/80 T40 25 st  199,00', 'structuralScrew8 240 25'],
    ['Slottbult M12x200 8.8 VFZ 5 st  149,00', 'carriageBolt M12 200 5'],
    ['Slotbout RVS 304 M8x100 8 st  19,95 EUR', 'carriageBolt M8 100 8'],
    ['Zeskantmoer M8 klasse 8 RVS A2 20 st.  3,95 EUR', 'nutHex M8 20'],
    ['12x Regel gran C24 45x120x3,0m  1438,20', 'structural 45x120 3000 12'],
    ['Regel C14 45X70  2,7M   7 X 68,20   477,40', 'structural 45x70 2700 7'],
    ['Vuren regel 45 x 70 x 240 cm  3 st à 5,95 EUR', 'structural 45x70 2400 3'],
    ['Aantal: 6  Vuren regel 45x45 mm lengte 300 cm  23,70 EUR', 'structural 45x45 3000 6'],
    ['Tryckimpregnerad stolpe 95x95 NTR A 3000 mm 2 st  498,00', 'pressureTreated 95x95 3000 2'],
    ['Trall 34x145 impr. 5,4 m 20 st  4 500,00', 'deckingBoards 34x145 5400 20'],
    ['Ytterpanel 22x145 3,6 m 15 st  1 833,00', 'panel 22x145 3600 15'],
    ['MDF-skiva 16 x 1220 x 2440  2 st  1 100,00', 'mdf 16 1220 2440 2'],
    ['Björkplywood 15 mm 1525x1525 B/BB  749,00', 'birchPlywood 15 1525 1525 1'],
    ['Plywood K20/70 12 mm 1200x2500 mm 4 st  1596,00', 'plywood 12 1200 2500 4'],
    ['Bänkskiva massiv ek 27x635x3020  1995,00', 'worktop_oak 27 635 3020 1'],
    ['Lasyr utomhus brun 2 x 3 L  458,00', 'lasyr 6'],
    ['Slipskiva sliprondell 125 mm P80 5-pack  59,95', 'sandpaper 5'],
    ['Hårdvaxolja hardvaxolja 0,5 l  429,00', 'furnitureOil 0.5'],
  ],
};
/** Sure would be wrong: a number is missing or can mean two things, or the article only looks like one of the catalogue. */
const DOUBT = [
  'Betonplex 21 mm 126x250 cm 1 stuks € 89,95',   // a scan made this of 120x250
  'Schroef 4x40 200  7,99', 'Schroef 4x40  7,99', 'Schroef 4x40 2 doos  15,98', 'Schroef 4x40 12 200 st  7,99', 'Schroef 4x40 5000 st  89,00', 'Schroef 4x40 2x200 st  15,98', 'Schroef 4x40 200 st 200 st  7,99', 'Träskruv 4,5x50 200 st  69,00',
  'Schroefoog 4x40 10 st  3,95', 'Skruvkrok 4x40 10 st  29,00', 'Skruvögla 4x40 10 st  29,00', 'Gipsskruv 3,9x35 1000 st  99,00', 'Gipsplaatschroef 3,9x35 500 st  12,95', 'Betongskruv 6x80 50 st  99,00', 'Schroevendraaier 4x100  5,95', 'Bitset schroeven 25 st  9,95',
  'Houtdraadbout M8x80 10 st  6,95', 'Moer M10  0,35', 'Islagsmutter M8 20 st  49,00', 'Bricka M10 DIN 125 100 st  39,00', 'Slotbout M10x125 10 st  12,95', 'Slotbout M10x120  2,95',
  'Regel 45x45 6-pak 2,4 m  29,95', 'Regel 45x45x2400 bunt 6 st 2 bunt  480,00', 'Regel 45x95  30,75/m', 'Trall 28x120 14,4 m2  2498,00', 'Trall 28x120 3,6 m2  698,00', 'Rabat 2 pak 22x145x3000  99,00', 'Regel 45x95 C24 4200 3 129,15', 'Balksko 45x95  29,00', 'Regelfäste 45x95 10 st  99,00',
  'Mineralull träregelskiva 45 mm 3 paket 540,00', 'Mineralull regelskiva 45x560x870 3 st  540,00', 'Kätting förzinkad 3 mm 5 m 145,00', 'Kabelschoen 2,5mm  4,95', 'Hänglås 50 mm  129,00', 'Rep 10 mm 5 m  75,00', 'Scharnier 89 mm 2 st  7,95',
  'Plywood 1200x2500 2 st  798,00', 'Plywood 18x1220x2440  699,00', 'MDF plint 12x58x2400  5,95', 'OSB 11x1200x2400 2 st  398,00', 'Limfog ek 18x400x1200  599,00', 'Werkblad eiken laminaat 27x635x2020  79,00', 'Gipsskiva 13x900x2500 1 pall  3999,00',
  'Hänglås 40 mm 2 st  198,00',
  'Schroef 4x40 T20  7,99', 'Assortiment schroeven 300 st  14,95', 'Schroevenset 4x40 en 4x50 200 st  14,95', 'Trallskruv 4,8x55 250 st  149,00', 'Plåtskruv 4,2x25 100 st  49,00', 'Spånskruv 4x40 250+50 st  79,00', 'Schroef 4x40 200 st 10% gratis 20 st  7,99', 'Träskruv 4x40 200 st 3 79,00',
  'Slotbout M10x120 set 4 st + moer  9,95', 'Slangklem M8 10 st  4,95', 'Regel 45x95 3,0/3,6 m 5 st  500,00', 'Regel 45x95 2400-4800 mm  100,00', 'Lamellbalk 45x95x2400  100,00', 'Gebruikte balk 45x95 ca 2,4 m  5,00', 'Regel 45x95 rest 1,13 m  20,00',
  'Trall 28x120 pall 50 m  1100,00', 'Trall komposit 28x145x3600 4 st  996,00', 'Zaagblad 30x190 hout 24T  29,95', 'Plywood 12 mm 1,5 m2  199,00', 'Plywood 12x1200x2500 6 m2  798,00', 'Gipsskiva brand 15x900x2500  199,00', 'Spånskiva golv 22x600x1820  149,00',
  'Lasyr 2,5-3 l  229,00', 'Lasyr 3 l 10 m2 2 burkar  458,00', 'Golvlack 1 l  199,00', 'Houtolie 1 l + 250 ml gratis  19,95', 'Aluminium trall 28x145x3600  500,00', 'Plastic plank 28x145x3000  39,95', 'Lijmklem 300 mm houtlijm  9,95',
  'Trall lärk 28x120x3600 4 st  600,00', 'Vlonderplank bangkirai 28x145x3000 2 st  99,00 EUR', 'Limträbalk 45x145x3600  400,00', 'Schroef 4x40 (200)  7,99', 'Schroef 4x40 à 200 stuks 3 dozen  23,97', 'Moer M8 + ring 10 st  2,95', 'Regel 45x95 C24 2x4200 mm  258,30',
  'Trälim  59,00', 'Houtlijm 750 ml  7,95', 'Lasyrpensel 50 mm  49,00', 'Beitskwast 2,5 l  4,95', 'Beits dekkend 2,5 l  49,95', 'Lasyr  229,00', 'Houtolie binnen 1 l  19,95', 'Schuurschijf 150 mm K80 5 st  4,95', 'Schuurpapier K80 5 vel  3,95', 'Schuurschijf 125 mm K80  4,95',
];

const read = (text) => parseReceipt(text, cat).lines;
for (const [kind, list] of Object.entries(SURE)) test(`lines that are clear: ${kind}`, () => {
  const wrong = list.flatMap(([line, want]) => { const l = read(line), is = l.map((x) => `${x.sure ? '' : `unsure (${x.why}) `}${x.items[0] ? sign(x.items[0]) : 'nothing'}`).join(' + '); return is === want ? [] : [`${line}\n  is ${is}, should be ${want}`]; });
  assert.deepEqual(wrong, []);
});
test('lines with a doubt are never sure', () => {
  assert.deepEqual(DOUBT.flatMap((line) => read(line).filter((x) => x.sure).map((x) => `${line} → ${sign(x.items[0])}`)), []);
});
test('a price for each, also with the total behind it', () => {
  for (const s of ['129,15/st', '129,15 kr/st', '129,15/st  387,45', 'à 129,15', 'x 129,15/st  387,45']) assert.equal(read(`Regel 45x95 C24 4200 3 st ${s}`)[0].items[0].price, 387.45, s);
});

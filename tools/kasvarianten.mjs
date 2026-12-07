// Overzicht van een tunnelkas in alle varianten met prijzen, als markdown.
//   node tools/kasvarianten.mjs [lengte] [breedte] > docs/tunnelkas-<lengte>x<breedte>.md
import { zoek, draai, standaardParams } from './lib.mjs';

const [lengte = 10550, breedte = 5000] = process.argv.slice(2).map(Number);
const SITE = 'https://bvweerd.github.io/Bouwtekeningen/configurator/';
const kr = (x) => `${Math.round(x).toLocaleString('nl-NL')} kr`;
const VORM = { tunnelkas: 'rond', 'tunnelkas-gotisch': 'gotisch' };
const WINTER = { vegen: 'sneeuw vegen', staan: 'sneeuw blijft liggen' };
const NORM = { ec: 'Eurocode', b15: 'EN 13031-1 B15', b5: 'EN 13031-1 B5' };

function reken(id, extra) {
  const o = zoek(id), std = standaardParams(o), p = { ...std, lengte, breedte, ...extra };
  const x = draai(o, p);
  if (x.exceptie) throw x.exceptie;
  const m = x.model, r = x.r, info = (k) => m.info.find((i) => i.label === k)?.waarde ?? '';
  const bogen = info('Bogen').match(/^(\d+) ladderbogen om de (\d+) mm, (\d+) mm hoog/);
  const fouten = m.meldingen.filter((mm) => mm.type === 'fout');
  const aangepast = m.aanpassingen ?? [];
  const url = `${SITE}#${id}?${Object.entries(p).filter(([k, v]) => k !== 'vorm' && String(v) !== String(std[k])).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
  return {
    p, url, kosten: r.kosten, gewicht: r.gewicht,
    n: bogen ? +bogen[1] : '?', hoh: bogen ? +bogen[2] : '?', h: bogen ? +bogen[3] : '?',
    lagen: /verlijmd/.test(info('Bogen')) ? 2 : 1,
    systeem: info('Steunrij') ? 'steunrijen' : info('Dwarslat') ? (/dubbel/.test(info('Dwarslat')) ? 'dubbele dwarslat' : 'dwarslat') : 'vrij',
    sterkte: (info('Sterkte boog').match(/^(ruim \(> 300 %\)|\d+ %)/) ?? ['?'])[0],
    opm: [...fouten.map((f) => `**haalt het niet**: ${f.tekst.split('.')[0]}`), ...aangepast.map((a) => `aangepast: ${a.split(';')[0]}`)].join('; '),
  };
}

const uit = [];
const regel = (s = '') => uit.push(s);
regel(`# Tunnelkas ${lengte} × ${breedte} mm: varianten en prijzen`);
regel();
regel(`Gegenereerd met \`node tools/kasvarianten.mjs ${lengte} ${breedte}\` (${new Date().toISOString().slice(0, 10)}). Prijzen in Zweedse kronen`);
regel('uit de catalogus (`catalogus/*.yaml`), inclusief hout, bevestiging, bekleding, beton en afwerking; exclusief gereedschap en');
regel('arbeid. Alle andere instellingen staan op de standaard van het ontwerp (douglas, kasfolie met oprolbare zijwanden, poeren,');
regel('boogafstand automatisch, minimale sterkte 100 %). Klik op de prijs om de variant in de configurator te openen;');
regel('**vet** = de goedkoopste variant per rekenbasis.');
regel();
regel('- **Vorm**: rond (halve cirkel) of gotisch (spitse boog, hoger in het midden).');
regel('- **Winter**: sneeuw vegen (de boog draagt ± 10 cm sneeuw) of sneeuw blijft liggen (volle sneeuwlast, Zweden sk 2,5 kN/m²).');
regel('- **Rekenbasis**: Eurocode (50 jaar, als een gebouw), EN 13031-1 B15 (kas, 15 jaar) of B5 (tijdelijke tunnel, 5 jaar).');
regel('- **Latten**: verlijmd waar nodig (twee lagen als dat minder bogen geeft) of één laag (geen lijm, meer bogen).');
regel('- **Dwarslat**: een lat op ± 2 m in elke boog (stijver: minder bogen; plantentouwen eraan) of vrije ruimte.');
regel('- **Systeem**: vrij, dwarslat, dubbele dwarslat (met bouten) of steunrijen (palen onder de bogen) – kiest de configurator.');
regel();

for (const id of Object.keys(VORM)) for (const winter of Object.keys(WINTER)) {
  regel(`## ${VORM[id] === 'rond' ? 'Rond' : 'Gotisch'}, ${WINTER[winter]}`);
  regel();
  regel('| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Opmerking |');
  regel('|---|---|---|---:|---:|---:|---|---:|---:|---:|---|');
  const rijen = [];
  for (const norm of Object.keys(NORM)) for (const latten of ['verlijmd', 'enkel']) for (const trekband of ['nee', 'ja']) rijen.push({ norm, latten, trekband, v: reken(id, { winter, norm, latten, trekband }) });
  // goedkoopste per rekenbasis vet
  const min = (norm) => Math.min(...rijen.filter((x) => x.norm === norm).map((x) => x.v.kosten.totaal));
  for (const { norm, latten, trekband, v } of rijen) {
    const vet = v.kosten.totaal === min(norm) ? '**' : '';
    regel(`| ${NORM[norm]} | ${latten === 'enkel' ? 'één laag' : 'waar nodig'} → ${v.lagen === 2 ? '2 lagen' : '1 laag'} | ${trekband} | ${v.n} | ${v.hoh} | ${v.h} | ${v.systeem} | ${v.sterkte} | ${kr(v.kosten.hout)} | ${vet}[${kr(v.kosten.totaal)}](${v.url})${vet} | ${v.opm} |`);
  }
  regel();
}

regel('## Opties (meerprijs t.o.v. de standaard van elk ontwerp)');
regel();
const opties = [
  ['bekleding', 'pc', 'polycarbonaat kanaalplaat 10 mm i.p.v. kasfolie'],
  ['zijwand', 'vast', 'vaste zijwanden i.p.v. oprolbaar'],
  ['oprollen', 'motor', 'oprollen met motoren (230 V, thermostaat)'],
  ['fundering', 'band', 'betonband rondom i.p.v. poeren'],
  ['materiaal', 'tryck', 'geïmpregneerd vuren i.p.v. douglas'],
  ['materiaal', 'gran', 'onbehandeld vuren i.p.v. douglas'],
  ['sterkte', 125, 'minimale sterkte 125 %'],
  ['sterkte', 85, 'minimale sterkte 85 % (onder de norm, eigen risico)'],
];
regel('| Optie | Rond: totaal | Rond: verschil | Gotisch: totaal | Gotisch: verschil |');
regel('|---|---:|---:|---:|---:|');
const basis = Object.fromEntries(Object.keys(VORM).map((id) => [id, reken(id, {})]));
regel(`| standaard (${Object.keys(VORM).map((id) => `${VORM[id]}: ${WINTER[basis[id].p.winter]}, ${basis[id].n} bogen`).join('; ')}) | [${kr(basis.tunnelkas.kosten.totaal)}](${basis.tunnelkas.url}) | – | [${kr(basis['tunnelkas-gotisch'].kosten.totaal)}](${basis['tunnelkas-gotisch'].url}) | – |`);
for (const [k, w, tekst] of opties) {
  const cel = Object.keys(VORM).map((id) => {
    const v = reken(id, { [k]: w }), d = v.kosten.totaal - basis[id].kosten.totaal;
    return `[${kr(v.kosten.totaal)}](${v.url}) | ${d >= 0 ? '+' : '−'}${kr(Math.abs(d))}`;
  });
  regel(`| ${tekst} | ${cel.join(' | ')} |`);
}
regel();
regel('Combinaties tellen ongeveer op (de motor vraagt oprolbare zijwanden met folie). Prijzen zijn indicatief: bouwmarktprijzen');
regel('wisselen, en zaagverlies en restlengtes zitten in de houtprijs (hele koopbare lengtes).');
process.stdout.write(uit.join('\n') + '\n');

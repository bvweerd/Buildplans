// Overzicht van een tunnelkas in alle varianten met prijzen (en de houtskeletkas zo dicht mogelijk bij die maat), als
// markdown, met de prijs per m² vloer.
//   node tools/kasvarianten.mjs [lengte] [breedte] > docs/tunnelkas-<lengte>x<breedte>.md
import { zoek, draai, standaardParams } from './lib.mjs';

const [lengte = 10550, breedte = 5000] = process.argv.slice(2).map(Number);
const SITE = 'https://bvweerd.github.io/Bouwtekeningen/configurator/';
const kr = (x) => `${Math.round(x).toLocaleString('nl-NL')} kr`;
const perM2 = (v) => kr(v.kosten.totaal / v.m2);
const VORM = { tunnelkas: 'rond', 'tunnelkas-gotisch': 'gotisch' };
const WINTER = { vegen: 'sneeuw vegen', staan: 'sneeuw blijft liggen' };
const NORM = { ec: 'Eurocode', b15: 'EN 13031-1 B15', b5: 'EN 13031-1 B5' };

function reken(id, extra, maat = { lengte, breedte }) {
  const o = zoek(id), std = standaardParams(o), p = { ...std, ...maat, ...extra };
  const x = draai(o, p);
  if (x.exceptie) throw x.exceptie;
  const m = x.model, r = x.r, info = (k) => m.info.find((i) => i.label === k)?.waarde ?? '';
  const bogen = info('Bogen').match(/^(\d+) ladderbogen om de (\d+) mm, (\d+) mm hoog/);
  const fouten = m.meldingen.filter((mm) => mm.type === 'fout');
  const aangepast = m.aanpassingen ?? [];
  const url = `${SITE}#${id}?${Object.entries(p).filter(([k, v]) => k !== 'vorm' && String(v) !== String(std[k])).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
  return {
    p, url, kosten: r.kosten, gewicht: r.gewicht, m2: (p.lengte * p.breedte) / 1e6, info,
    n: bogen ? +bogen[1] : '?', hoh: bogen ? +bogen[2] : '?', h: bogen ? +bogen[3] : '?',
    lagen: /verlijmd/.test(info('Bogen')) ? 2 : 1,
    systeem: info('Steunrij') ? 'steunrijen' : info('Dwarslat') ? (/dubbel/.test(info('Dwarslat')) ? 'dubbele dwarslat' : 'dwarslat') : 'vrij',
    sterkte: (info('Sterkte boog').match(/^(ruim \(> 300 %\)|\d+ %)/) ?? ['?'])[0],
    opm: [...fouten.map((f) => `**haalt het niet**: ${f.tekst.split('.')[0]}`), ...aangepast.map((a) => `aangepast: ${a.split(';')[0]}`)].join('; '),
  };
}

const uit = [];
const regel = (s = '') => uit.push(s);
regel(`# Tunnelkas ${lengte} × ${breedte} mm: varianten en prijzen (met de houtskeletkas ter vergelijking)`);
regel();
regel(`Gegenereerd met \`node tools/kasvarianten.mjs ${lengte} ${breedte}\` (${new Date().toISOString().slice(0, 10)}). Prijzen in Zweedse kronen`);
regel('uit de catalogus (`catalogus/*.yaml`), inclusief hout, bevestiging, bekleding, beton en afwerking; exclusief gereedschap en');
regel('arbeid. Alle andere instellingen staan op de standaard van het ontwerp (douglas, kasfolie met oprolbare zijwanden, poeren,');
regel('boogafstand automatisch, minimale sterkte 100 %). Klik op de prijs om de variant in de configurator te openen;');
regel('**vet** = de goedkoopste variant per rekenbasis. Per m² = totaal gedeeld door de buitenmaat (lengte × breedte) van de vloer.');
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
  regel('| Rekenbasis | Latten: keuze → gekozen | Dwarslat | Bogen | h.o.h. | Hoogte boog | Systeem | Sterkte | Hout | Totaal | Per m² vloer | Opmerking |');
  regel('|---|---|---|---:|---:|---:|---|---:|---:|---:|---:|---|');
  const rijen = [];
  for (const norm of Object.keys(NORM)) for (const latten of ['verlijmd', 'enkel']) for (const trekband of ['nee', 'ja']) rijen.push({ norm, latten, trekband, v: reken(id, { winter, norm, latten, trekband }) });
  // goedkoopste per rekenbasis vet
  const min = (norm) => Math.min(...rijen.filter((x) => x.norm === norm).map((x) => x.v.kosten.totaal));
  for (const { norm, latten, trekband, v } of rijen) {
    const vet = v.kosten.totaal === min(norm) ? '**' : '';
    regel(`| ${NORM[norm]} | ${latten === 'enkel' ? 'één laag' : 'waar nodig'} → ${v.lagen === 2 ? '2 lagen' : '1 laag'} | ${trekband} | ${v.n} | ${v.hoh} | ${v.h} | ${v.systeem} | ${v.sterkte} | ${kr(v.kosten.hout)} | ${vet}[${kr(v.kosten.totaal)}](${v.url})${vet} | ${perM2(v)} | ${v.opm} |`);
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
regel('| Optie | Rond: totaal | Rond: per m² | Rond: verschil | Gotisch: totaal | Gotisch: per m² | Gotisch: verschil |');
regel('|---|---:|---:|---:|---:|---:|---:|');
const basis = Object.fromEntries(Object.keys(VORM).map((id) => [id, reken(id, {})]));
regel(`| standaard (${Object.keys(VORM).map((id) => `${VORM[id]}: ${WINTER[basis[id].p.winter]}, ${basis[id].n} bogen`).join('; ')}) | [${kr(basis.tunnelkas.kosten.totaal)}](${basis.tunnelkas.url}) | ${perM2(basis.tunnelkas)} | – | [${kr(basis['tunnelkas-gotisch'].kosten.totaal)}](${basis['tunnelkas-gotisch'].url}) | ${perM2(basis['tunnelkas-gotisch'])} | – |`);
for (const [k, w, tekst] of opties) {
  const cel = Object.keys(VORM).map((id) => {
    const v = reken(id, { [k]: w }), d = v.kosten.totaal - basis[id].kosten.totaal;
    return `[${kr(v.kosten.totaal)}](${v.url}) | ${perM2(v)} | ${d >= 0 ? '+' : '−'}${kr(Math.abs(d))}`;
  });
  regel(`| ${tekst} | ${cel.join(' | ')} |`);
}
regel();
regel('Combinaties tellen ongeveer op (de motor vraagt oprolbare zijwanden met folie). Prijzen zijn indicatief: bouwmarktprijzen');
regel('wisselen, en zaagverlies en restlengtes zitten in de houtprijs (hele koopbare lengtes).');
regel();

// ================= houtskeletkas (zadeldak, kanaalplaat 16 mm) =================
const KAS = zoek('kas'), kp = (id) => KAS.parameters.find((q) => q.id === id);
const kL = kp('lengte'), kB = kp('breedte');
const kasMaat = {
  lengte: Math.min(kL.max, Math.max(kL.min, kL.min + Math.round((lengte - kL.min) / kL.stap) * kL.stap)),
  breedte: Math.min(kB.max, Math.max(kB.min, breedte)),
};
regel(`## Houtskeletkas met zadeldak (kanaalplaat 16 mm), ${kasMaat.lengte} × ${kasMaat.breedte} mm`);
regel();
regel(`Ter vergelijking: de kas met een houten frame 45 × 145 en kanaalplaat 16 mm, zo dicht mogelijk bij ${lengte} × ${breedte}`);
regel(`(lengte in hele platen van 1050, breedte max. ${kB.max}). Dakhelling 40°, sneeuw blijft liggen, douglas, deur in beide gevels,`);
regel('2 uitzetramen per dakvlak met automatische opener; verder de standaard.');
regel();
regel('- **Spanten per plaat**: automatisch, één (om de 1070, hele plaat per vak) of twee (om de 535, plaat gehalveerd).');
regel('- **Fundering**: betonpoeren onder elke stijl of een doorlopende betonband rondom.');
regel('- **Rekenbasis**: Eurocode (50 jaar) of EN 13031-1 A15 (kas met stijve bekleding, 15 jaar).');
regel();
regel('| Rekenbasis | Spanten: keuze → gekozen | Fundering | Spanten | Sterkte | Hout | Totaal | Per m² vloer | Opmerking |');
regel('|---|---|---|---|---:|---:|---:|---:|---|');
const kNorm = { ec: 'Eurocode', a15: 'EN 13031-1 A15' }, kSp = { auto: 'automatisch', 1: 'één', 2: 'twee' };
const kRijen = [];
for (const norm of Object.keys(kNorm)) for (const spanten of ['auto', '2']) for (const fundering of ['poeren', 'band']) kRijen.push({ norm, spanten, fundering, v: reken('kas', { norm, spanten, fundering }, kasMaat) });
const kMin = (norm) => Math.min(...kRijen.filter((x) => x.norm === norm).map((x) => x.v.kosten.totaal));
for (const { norm, spanten, fundering, v } of kRijen) {
  const sp = v.info('Spanten').match(/^(\d+) × om de (\d+) mm.*?, (45 × \d+)/), vet = v.kosten.totaal === kMin(norm) ? '**' : '';
  const sterkte = (v.info('Sterkte').match(/^(ruim \(> 300 %\)|\d+ %)/) ?? ['?'])[0];
  regel(`| ${kNorm[norm]} | ${kSp[spanten]} → ${sp && +sp[2] > 800 ? 'één' : 'twee'} | ${fundering === 'band' ? 'betonband' : 'poeren'} | ${sp ? `${sp[1]} × om de ${sp[2]}, ${sp[3]}` : '?'} | ${sterkte} | ${kr(v.kosten.hout)} | ${vet}[${kr(v.kosten.totaal)}](${v.url})${vet} | ${perM2(v)} | ${v.opm} |`);
}
regel();
regel('| Optie | Totaal | Per m² vloer | Verschil |');
regel('|---|---:|---:|---:|');
const kBasis = reken('kas', {}, kasMaat);
regel(`| standaard (Eurocode, spanten automatisch, poeren) | [${kr(kBasis.kosten.totaal)}](${kBasis.url}) | ${perM2(kBasis)} | – |`);
for (const [k, w, tekst] of [['materiaal', 'tryck', 'geïmpregneerd vuren i.p.v. douglas'], ['deuren', 'een', 'deur in één kopgevel'], ['ramen', 0, 'geen uitzetramen'], ['opener', 'stormhaak', 'stormhaken i.p.v. automatische openers'], ['dakhelling', 30, 'dakhelling 30° i.p.v. 40° (meer sneeuw op het dak: spanten om de 535)']]) {
  const v = reken('kas', { [k]: w }, kasMaat), d = v.kosten.totaal - kBasis.kosten.totaal;
  regel(`| ${tekst} | [${kr(v.kosten.totaal)}](${v.url}) | ${perM2(v)} | ${d >= 0 ? '+' : '−'}${kr(Math.abs(d))} |`);
}
process.stdout.write(uit.join('\n') + '\n');

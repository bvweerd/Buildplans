// Werktijd-schatting en verkoopprijs-suggestie (hobbymatig).
// Tijden zijn vuistregels voor één persoon met afkortzaag, accuboor en
// schuurmachine; pas ze aan na je eerste eigen bouwervaringen.
import { houtDelen } from '../kern/model.js';


export const STANDAARD_VERKOOP = { uurtarief: 150, opslag: 15, slijtage: 15, efficientie: 100 };

const MIN = {
  opzet: 30,          // materiaal halen uit schuur, opstellen, opruimen
  aftekenen: 1.5,     // per onderdeel
  haaksesnede: 1,     // per snede
  schuinesnede: 3,    // per snede (instellen + proefsnede)
  rippen: 4,          // per meter in de lengte zagen
  bout: 6,            // boren Ø11, inkloppen, aandraaien
  schroef: 0.8,       // incl. voorboren waar nodig
  pocket: 1.5,        // pocket-gat boren + schroef
  lijm: 1,            // per verbinding
  schurenPerM2: 15,   // K80 + K120, randen afronden
  afwerkenPerM2PerLaag: 8,
  montageToeslag: 0.2, // 20 % extra voor passen, haaks zetten, klemmen
};

export function schatUren(res) {
  let m = MIN.opzet;
  const regels = [];
  const add = (label, min) => { if (min > 0.5) regels.push({ label, min }); m += min; };
  const delen = houtDelen(res.model);
  const sneden = delen.reduce((t, d) => t + (Math.abs(d.hoekA) > 0.05 ? 0 : 1) + (Math.abs(d.hoekB) > 0.05 ? 0 : 1), 0);
  const schuin = delen.reduce((t, d) => t + (Math.abs(d.hoekA) > 0.05 ? 1 : 0) + (Math.abs(d.hoekB) > 0.05 ? 1 : 0), 0);
  add(`Aftekenen ${delen.length} onderdelen`, delen.length * MIN.aftekenen);
  add(`Zagen: ${sneden} haakse + ${schuin} schuine sneden`, sneden * MIN.haaksesnede + schuin * MIN.schuinesnede);
  const bev = res.model.bevestiging;
  const nb = bev.filter((b) => b.soort === 'bout').length;
  const np = bev.filter((b) => b.type === 'snedskruv').length;
  const ns = bev.length - nb - np;
  add(`${nb} bouten`, nb * MIN.bout);
  add(`${ns} schroeven`, ns * MIN.schroef);
  add(`${np} pocket holes`, np * MIN.pocket);
  add('Lijmen', Math.min(res.model.lijm ?? 0, 40) * MIN.lijm);
  const ripM = delen.reduce((t, d) => t + (d.rip ? (d.lengte / 1000) * (d.ripSneden ?? 1) : 0), 0);
  add(`Rippen ${ripM.toFixed(1).replace('.', ',')} m op de tafelzaag`, ripM * MIN.rippen);
  for (const x of res.model.extraTijd ?? []) add(x.label, x.min);
  const montage = (m - MIN.opzet) * MIN.montageToeslag;
  add('Passen, klemmen, haaks zetten', montage);
  const m2 = res.afwerking.m2;
  add(`Schuren ${m2.toFixed(1).replace('.', ',')} m²`, m2 * MIN.schurenPerM2);
  const afw = res.cat.afw.afwerkingen[res.params.afwerking];
  if (afw && res.params.afwerking !== 'geen') add(`Afwerken ${afw.lagen} lagen`, m2 * afw.lagen * MIN.afwerkenPerM2PerLaag);
  regels.unshift({ label: 'Opzetten en opruimen', min: MIN.opzet });
  return { minuten: m, uren: m / 60, regels };
}

const afronden = (x, op = 50) => Math.ceil(x / op) * op;

export function maakVerkoop(res, inst = STANDAARD_VERKOOP) {
  const i = { ...STANDAARD_VERKOOP, ...inst };
  const tijd = schatUren(res);
  const uren = tijd.uren * (100 / Math.max(25, i.efficientie));
  const materiaal = res.kosten.totaal;
  const opslag = materiaal * (i.opslag / 100);
  const slijtage = uren * i.slijtage;
  const arbeid = uren * i.uurtarief;
  const kostprijs = materiaal + opslag + slijtage;
  return {
    instellingen: i, tijd, uren,
    materiaal, opslag, slijtage, arbeid, kostprijs,
    minimum: afronden(kostprijs),
    advies: afronden(kostprijs + arbeid),
    markt: res.ontwerp.marktprijs ?? null,
  };
}

// Koppelt een ontwerp + parameters aan model, lijsten, controle en kosten.
import { Bouwer, alleVormen } from './kern/model.js';
import { grenzen } from './kern/geo.js';
import { maakStuklijst, maakZaagplan, maakBevestigingslijst, maakAfwerking, maakKosten, parseVoorraad } from './analyse/lijsten.js';
import { controleer, lijmnaden } from './analyse/controle.js';
import { verdubbelSchroeven, verbergSchroeven } from './analyse/correcties.js';
import { gewicht, toetsKantelen, toetsScharnieren } from './analyse/stabiliteit.js';
import { maakVerkoop } from './analyse/verkoop.js';

export function standaardParams(ontwerp) {
  return Object.fromEntries(ontwerp.parameters.map((p) => [p.id, p.standaard]));
}

/**
 * @param {import('./typen').Ontwerp} ontwerp
 * @param {Record<string, any>} params   instellingen (ontbrekende krijgen de standaardwaarde)
 * @param {import('./kern/catalogus.js').Catalogus} cat
 * @param {object} [opties]
 * @param {string} [opties.voorraad]  tekst met eigen reststukken, bv. "45x95 1200, 800"
 * @param {any} [opties.verkoop]   {uurtarief, opslag, slijtage, efficientie} (zie analyse/verkoop.js)
 */
export function bereken(ontwerp, params, cat, opties = {}) {
  const p = { ...standaardParams(ontwerp), ...params };
  const b = new Bouwer(cat, {
    groepen: ontwerp.groepen(p),
    bevMat: p.bevMat ?? ontwerp.bevMat?.(p) ?? 'rvs_a2',
    buiten: !!ontwerp.buiten,
  });
  try {
    ontwerp.bouw(p, b);
  } catch (e) {
    b.melding('fout', `Ontwerp kon niet worden opgebouwd: ${e.message}`, 'opbouw.exceptie');
    console.error(e);
  }
  b.sluitOpbouw();
  b.verdubbeld = verdubbelSchroeven(b);                // regel: min. 2 schroeven per kruising bij brede planken (vangnet)
  b.verborgen = verbergSchroeven(b);                   // regel: geen schroefkoppen in zichtvlakken
  b.leidSamenstellingenAf();                           // deeltekeningen, na de correcties (met hun schroeven)
  b.lijmnaden = lijmnaden(b);                          // voor de tekeningen
  const stuklijst = maakStuklijst(b.delen);
  const zaagplan = maakZaagplan(stuklijst, cat, parseVoorraad(opties.voorraad));
  for (const s of zaagplan.secties) for (const pl of s.planken) if (pl.te_lang) b.melding('fout', `Stuk ${s.doorsnede} past niet in een koopbare lengte.`, 'materiaal.zaaglengte');
  const bevestiging = maakBevestigingslijst(b.bevestiging, cat, { lijm: b.lijm ?? 0, buiten: ontwerp.buiten, overig: b.overig });
  const afwerking = maakAfwerking(b.delen, cat, p.afwerking);
  const kosten = maakKosten({ zaagplan, bevestiging, afwerking });
  const res = { ontwerp, params: p, cat, model: b, stuklijst, zaagplan, bevestiging, afwerking, kosten, grenzen: grenzen(alleVormen(b).filter((d) => !d.gat)) };
  res.gewicht = gewicht(b);
  if (b.delen.length) b.infoRegel('Gewicht', `ca. ${Math.round(res.gewicht)} kg`);
  toetsKantelen(b, res.gewicht);
  toetsScharnieren(b);
  res.controle = controleer(res);
  for (const m of res.controle.meldingen) b.melding(m.type, m.tekst, m.code);
  res.verkoop = maakVerkoop(res, opties.verkoop);
  return res;
}

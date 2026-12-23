// Building permit messages for outbuildings in Sweden: Plan- och bygglagen (2010:900) chapter 9 sections 4, 5 and 34,
// as amended by Lag (2025:974) from 1 December 2025 (friggebod and attefallshus no longer exist as separate rules).
// Source: Boverket, PBL kunskapsbanken, "Bygglov för nybyggnad av komplementbyggnad", read 2026-12-22.

/** Limits without a permit: footprint (m²), ridge height (mm) and footprint of all such buildings together (m²). */
export const PERMIT_FREE = {
  plan: { area: 30, ridge: 4000, total: 45 },             // inside a detailed plan (detaljplan)
  outside: { area: 50, ridge: 4500, total: 65 },
};

/** Adds the permit messages for a building of `m2` with its ridge at `ridge` mm above the ground. */
export function meldVergunning(b, { m2 = 0, ridge = 0, aanbouw = false } = {}) {
  const { plan, outside } = PERMIT_FREE;
  if (m2 > outside.area || ridge > outside.ridge) b.melding('let op', 'Zweden: groter dan 50 m² of hoger dan 4,5 m tot de nok – hiervoor is een bouwvergunning (bygglov) nodig.', 'permit.required');
  else if (m2 > plan.area || ridge > plan.ridge) b.melding('let op', 'Zweden: groter dan 30 m² of hoger dan 4,0 m tot de nok – binnen een detaljplan is een bouwvergunning (bygglov) nodig.', 'permit.plan');
  if (aanbouw) b.melding('info', 'Vergunning in Zweden: vast aan het huis telt het als aanbouw (tillbyggnad): samen met eerdere aanbouwen tot 30 m² zonder bygglov, niet hoger dan de nok van het huis. Dichter dan 4,5 m bij de grens alleen met schriftelijke toestemming van de buren. Vraag het na bij je kommun.', 'permit.info');
  else b.melding('info', 'Vergunning in Zweden (sinds 1 december 2025): een bijgebouw (komplementbyggnad) mag zonder bygglov tot 30 m² en 4,0 m nokhoogte binnen een detaljplan (samen met andere bijgebouwen 45 m²), daarbuiten tot 50 m² en 4,5 m (samen 65 m²). Dichter dan 4,5 m bij de grens alleen met schriftelijke toestemming van de buren; in waardevolle gebieden gelden strengere regels. Vraag het na bij je kommun. Nederland: doe de vergunningcheck in het Omgevingsloket.', 'permit.info');
}

// Building permit messages for outbuildings in Sweden: Plan- och bygglagen (2010:900) chapter 9 sections 4, 5 and 34,
// as amended by Lag (2025:974) from 1 December 2025 (friggebod and attefallshus no longer exist as separate rules).
// Source: Boverket, PBL kunskapsbanken, "Bygglov för nybyggnad av komplementbyggnad", read 2026-12-22.

/** Limits without a permit: footprint (m²), ridge height (mm) and footprint of all such buildings together (m²). */
export const PERMIT_FREE = {
  plan: { area: 30, ridge: 4000, total: 45 },             // inside a detailed plan (detaljplan)
  outside: { area: 50, ridge: 4500, total: 65 },
};

/** Adds the permit messages for a building of `m2` with its ridge at `ridge` mm above the ground. */
export function reportPermit(b, { m2 = 0, ridge = 0, extension = false } = {}) {
  const { plan, outside } = PERMIT_FREE;
  if (m2 > outside.area || ridge > outside.ridge) b.message('warning', 'Sweden: larger than 50 m² or higher than 4.5 m to the ridge – this needs a building permit (bygglov).', 'permit.required');
  else if (m2 > plan.area || ridge > plan.ridge) b.message('warning', 'Sweden: larger than 30 m² or higher than 4.0 m to the ridge – inside a detailed plan (detaljplan) a building permit (bygglov) is needed.', 'permit.plan');
  if (extension) b.message('info', 'Permit in Sweden: fixed to the house it counts as an extension (tillbyggnad): together with earlier extensions up to 30 m² without a building permit (bygglov), not higher than the ridge of the house. Closer than 4.5 m to the boundary only with the neighbours\' written consent. Ask your municipality.', 'permit.info');
  else b.message('info', 'Permit in Sweden (since 1 December 2025): an outbuilding (komplementbyggnad) needs no building permit (bygglov) up to 30 m² and 4.0 m ridge height inside a detailed plan (together with other outbuildings 45 m²), outside it up to 50 m² and 4.5 m (together 65 m²). Closer than 4.5 m to the boundary only with the neighbours\' written consent; stricter rules apply in areas of special value. Ask your municipality. Netherlands: do the permit check in the Omgevingsloket.', 'permit.info');
}

/** Preliminary design of a large structure: shown at every setting. */
export function reportPreliminary(b) {
  b.message('warning', 'Preliminary design: foundation, load-bearing structure and permit need have to be checked by a structural engineer and by the municipality. This is not a drawing to submit or to build from unchecked.', 'preliminary');
}

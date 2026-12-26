// Which settings come first: every parameter of a design belongs to one of four steps, and the technical ones (with a
// default that suits nearly everyone) wait under "More options". Pure (no DOM), so tests can check all designs.

/** @typedef {import('../types').ParameterDef} ParameterDef */

/** The steps in order (headings: settingsForm.js). */
const STEPS = ['size', 'layout', 'timber', 'load'];

/** Settings a buyer can leave at the default: joints, gaps, sheet kinds, design basis, small options. */
const TECHNICAL = new Set(['fixMat', 'topGap', 'topRipping', 'topDowels', 'topDirection', 'topSheet', 'connection', 'gap', 'personKg', 'sheet',
  'underside', 'plinth', 'groove', 'joistDistance', 'beamDistance', 'fall', 'insulation', 'trusses', 'norm', 'strength', 'laths', 'archSpacing',
  'tieRod', 'rebate', 'filling', 'dripFlashing', 'fillerStrip', 'liner', 'coverEdge', 'coverPart', 'edge', 'opener', 'showBottles', 'projection',
  'pane', 'mattress', 'legHeight']);

const LOAD = new Set(['snow', 'wind', 'winter', 'norm', 'strength', 'foundation', 'archSpacing', 'laths', 'tieRod', 'personKg', 'floorLoad', 'houseRoof', 'site']);
const TIMBER_GROUPS = new Set(['Material', 'Finish', 'Base']);
const TIMBER_IDS = /^top(Type|Section|Sheet|Gap|Ripping|Dowels|Direction)$/;
/** Groups whose name says nothing more than the step: no heading of their own. */
const PLAIN = new Set(['Dimensions', 'Material', 'Finish', 'Load', 'Options', 'Layout', 'Construction', 'Version']);

/** @param {ParameterDef} p */
export function stepOf(p) {
  if (LOAD.has(p.id) && !(p.id === 'laths' && p.type === 'number')) return 'load';
  if (TIMBER_GROUPS.has(p.group) || TIMBER_IDS.test(p.id)) return 'timber';
  if (p.type === 'number' && p.unit === 'mm') return 'size';
  if (['Dimensions', 'Bench', 'Frame'].includes(p.group) && p.type !== 'tick' && !isPictureChoice(p)) return 'size';
  return 'layout';
}

/** @param {ParameterDef} p */
export const isTechnical = (p) => TECHNICAL.has(p.id);

/** A choice between shapes (not between sections or sizes): worth a picture per option. @param {ParameterDef} p */
export const isPictureChoice = (p) => p.type === 'choice' && p.options.length >= 2 && p.options.length <= 4
  && !p.options.some((/** @type {any} */ o) => /\d\s*(×|mm|cm)/.test(o.label)) && !TIMBER_GROUPS.has(p.group) && !TIMBER_IDS.test(p.id) && !LOAD.has(p.id) && !isTechnical(p);

/**
 * The settings of a design per step, important ones first.
 * @param {ParameterDef[]} parameters
 * @returns {{ id: string, main: ParameterDef[], more: ParameterDef[] }[]}  steps without settings are left out
 */
export function bySteps(parameters) {
  return STEPS.map((id) => {
    const own = parameters.filter((p) => stepOf(p) === id);
    const more = own.filter(isTechnical);
    // a step with only technical settings, or with a single one: nothing to hide
    return more.length === own.length || more.length === 1 && own.length <= 3 ? { id, main: own, more: [] }
      : { id, main: own.filter((p) => !isTechnical(p)), more };
  }).filter((s) => s.main.length);
}

/** Heading above a run of settings of the same group; '' when the step says enough. @param {ParameterDef} p */
export const subHeading = (p) => (PLAIN.has(p.group) ? '' : p.group);

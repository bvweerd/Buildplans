// The handles of furniture: one choice for every cabinet and drawer. Steel is the default (a bar handle; on ledged doors a black one),
// or a wooden bar, or a turned knob. They all sit on screws through the front from behind, so nothing shows outside.
import { add, mul, norm } from '../core/geo.js';

const WOOD = '#c9a267';

/** Choice of handles; `steel`: what the steel one is called here. Last in the list of parameters. @returns {import('../types').ParameterDef} */
export const handleParameter = (steel = 'Stainless steel bar', extra = {}) => ({ id: 'pulls', label: 'Handles', group: 'Material', type: 'choice', defaultValue: 'steel',
  options: [{ value: 'steel', label: steel }, { value: 'wood', label: 'Wooden bar' }, { value: 'knob', label: 'Wooden knob' }], ...extra });

/**
 * A handle of the chosen kind (b.pulls, from the parameter `pulls`).
 * pos, n, as: as in b.hardware; long: 320 instead of 160 between the screws; pair: a wide drawer or flap, gets two knobs;
 * steel: what the steel version has different (id, size, label, explanation).
 * @param {any} b @param {{ pos: number[], n: number[], as: number[], long?: boolean, pair?: boolean, steel?: Record<string, any> }} o
 */
export function pull(b, { pos, n, as, long = false, pair = false, steel = {} }) {
  const cc = long ? 320 : 160;
  if (b.pulls === 'knob') {
    for (const s of pair ? [-1, 1] : [0]) b.hardware({ id: 'woodKnob', pos: add(pos, mul(norm(as), s * 200)), n, as, size: [40, 40, 2], colour: WOOD, label: 'wooden knob', explanation: 'screw from behind' });
  } else if (b.pulls === 'wood') b.hardware({ id: long ? 'woodHandle320' : 'woodHandle', pos, n, as, size: [cc + 40, 20, 2], colour: WOOD, label: `wooden handle ${cc}`, explanation: 'two screws from behind' });
  else b.hardware({ id: long ? 'barHandle320' : 'barHandle', pos, n, as, size: [cc + 20, 12, 30], label: `handle ${cc}`, ...steel });
}

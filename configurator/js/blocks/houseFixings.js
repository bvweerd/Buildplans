// Screws and bolts that go from these parts into the house itself. The house is not in the model, so they are drawn as
// holes with a label; here they come on the shopping list, counted from those labels.
/** @type {[RegExp, string][]} */
const KINDS = [
  [/^frame bolt M10 × 180/, 'houseBolt10'],
  [/^(?:wall: )?(?:structural )?screw 6 × (\d+)/, 'houseScrew6'],
  [/^(?:wall: )?(?:structural )?screw 5 × (\d+)/, 'houseScrew5'],
  [/^(?:wall: )?(?:structural |wall )?screw 8 × (\d+)/, 'houseScrew8'],
  [/^(?:wall|frame) screw 10 × (\d+)/, 'houseScrew10'],
  [/^frame screw 7\.5 × (\d+)/, 'frameScrew75'],
  [/^carriage bolt M8 × (\d+) through the hinge/, 'hingeBolt8'],
  [/^wood screw 4\.5 × (\d+), black/, 'houseScrewBlack'],
];

/** Call after the last part: one article per kind, with the number of every length in the explanation. */
export function orderHouseFixings(b) {
  for (const [re, id] of KINDS) {
    const per = new Map();
    for (const h of b.holes) {
      const m = re.exec(h.label ?? '');
      if (m) per.set(m[1] ?? '180', (per.get(m[1] ?? '180') ?? 0) + 1);
    }
    if (per.size) b.article(id, [...per.values()].reduce((s, n) => s + n, 0), [...per].map(([l, n]) => `${n} pieces, ${l} mm long`).join('; '));
  }
}

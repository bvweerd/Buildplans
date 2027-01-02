// The design in augmented reality: in true size in the room or the garden, or as a model on the table. Laying it down and the panel over
// the camera are common/ar.js and common/arstage.js, loaded only where a device can do it.

/** Where what lies below zero is in the ground (posts, footings); elsewhere it hangs below the height it is measured from. */
const OUTSIDE = new Set(['Decks, fences & paths', 'Garden furniture', 'Kitchen garden', 'Outbuildings', 'Play', 'Seasonal & decoration', 'Yard & outdoor living']), DEEP = -600;
/** Indoors, but made flush with or past the edge of a floor: that floor is at zero. */
const IN_FLOOR = new Set(['cellarHatch', 'innerRailing']);

/** What is laid down: the meshes and where the ground is; what hangs on a wall keeps its height above the floor. @param {any} res the result on screen @param {any[]} items */
export function thingOf(res, items) {
  const { min, max } = res.limits, buried = min[2] < -1 && (OUTSIDE.has(res.design.category) || IN_FLOOR.has(res.design.id) || min[2] <= DEEP), ground = buried || min[2] > 0 ? 0 : min[2];
  return { items, box: { min, max }, ground, ...(buried ? { low: 0 } : {}) };
}

/** @param {HTMLButtonElement} button @param {{ viewer: any, tell: (text: string) => void }} o */
export async function offerModel(button, { viewer, tell }) {
  if (!(/** @type {any} */ (navigator).xr || document.createElement('a').relList?.supports?.('ar'))) return;
  const { offerAr } = await import('./common/arstage.js');
  await offerAr(button, {
    thing: () => (viewer.final ? thingOf(viewer.final, viewer.shown()) : null), tell,
    exporter: async () => (await import('three/addons/exporters/USDZExporter.js')).USDZExporter, icon: 'icons/icon-192.png', name: 'buildplan',
  });
}

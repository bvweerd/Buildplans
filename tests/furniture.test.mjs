// Screws pass beside the dowels of a glued joint (tools/dowels.mjs), and no opening of the learning tower lets a body through but not a head.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designs, runDesign } from '../tools/lib.mjs';
import { screwsInDowels } from '../tools/dowels.mjs';

const DOWELLED = ['recyclingCabinet', 'broomCabinet', 'pantryCabinet', 'keyCabinet', 'bathroomCabinet', 'litterBoxCabinet', 'chargingStation', 'partsCabinet', 'headboard', 'consoleTable', 'dropLeafTable', 'daybed', 'displayCabinet', 'windowSeat', 'breakfastNook', 'aquariumStand', 'musicStand', 'exteriorDoor', 'guestHouse', 'saunaHouse', 'tinyHouse', 'workshopBuilding'];

for (const id of DOWELLED) test(`${id}: no screw runs into a dowel`, () => {
  assert.deepEqual(screwsInDowels(runDesign(designs.find((d) => d.id === id), {}).model).map((e) => `${e.label} × ${e.dowel} at ${e.at}`), []);
});

test('learningTower: no opening between 89 and 230 mm at any height of the platform', () => {
  const tower = designs.find((d) => d.id === 'learningTower');
  for (let platform = 300; platform <= 500; platform += 50) {
    const { messages, model } = runDesign(tower, { platform });
    assert.ok(JSON.stringify(model.info).includes('a small body cannot slip through'));
    assert.deepEqual(messages.filter((m) => /small body slips through/.test(m.text)).map((m) => m.text), [], `platform ${platform}`);
  }
});

// Register of all designs.
// New design: a file with one design exports it as default; a file with more designs (a family or bundle) exports `designs`, a list.
// Register the file below. `category` is always on the design itself and decides the group in the gallery and in the
// design dialog (sorted by name within a group there). Every design also gets its search words (app/searchWords.js).
// After a change: npm run register (the page reads list.js and loads a design when it is asked for; only tools and tests load this file). Helpers that a file also exports can never end up in the register by accident.
import picnicTable from './picnicTable.js';
import sideTable from './sideTable.js';
import workbench from './workbench.js';
import planter from './planter.js';
import wineRack from './wineRack.js';
import wallWineRack from './wallWineRack.js';
import foldingSawhorse from './foldingSawhorse.js';
import gardenBench from './gardenBench.js';
import loungeBench from './loungeBench.js';
import { cornerLoungeBench } from './cornerBench.js';
import tvUnit from './tvUnit.js';
import coffeeTableFlap from './coffeeTableFlap.js';
import { designs as diningChairs } from './diningChairs.js';
import { designs as firewoodRacks } from './firewoodRack.js';
import { designs as homeFurniture } from './homeFurniture.js';
import swingBench from './swingBench.js';
import swingPergola from './swingPergola.js';
import plungeTub from './plungeTub.js';
import kubb from './kubb.js';
import tableFootball from './tableFootball.js';
import { designs as gardenAndPlay } from './gardenAndPlay.js';
import sunLounger from './sunLounger.js';
import bunkBed from './bunkBed.js';
import { designs as innerStairs } from './innerStairs.js';
import stairGate from './stairGate.js';
import partitionWall from './partitionWall.js';
import slidingDoor from './slidingDoor.js';
import wainscoting from './wainscoting.js';
import timberFloor from './timberFloor.js';
import eavesCupboard from './eavesCupboard.js';
import treeBench from './treeBench.js';
import skiStand from './skiStand.js';
import foldingPicnicTable from './foldingPicnic.js';
import clothesRack from './clothesRack.js';
import { designs as beds } from './bedFrame.js';
import { designs as tables } from './tables.js';
import { designs as chairs } from './chairs.js';
import { designs as frames } from './windowFrame.js';
import { designs as cabinets } from './cabinets.js';
import { designs as indoor } from './indoorFurniture.js';
import { designs as kitchenCabinets } from './kitchenCabinets.js';
import { designs as chests } from './chests.js';
import { designs as racks } from './racks.js';
import { designs as deckings } from './decking.js';
import { designs as workshop } from './workshop.js';
import { designs as workshopTools } from './workshopTools.js';
import { designs as wall } from './wall.js';
import { designs as gardenStorage } from './gardenStorage.js';
import { designs as pergolas } from './pergola.js';
import { designs as animals } from './animals.js';
import { designs as kidsAndAnimals } from './kidsAndAnimals.js';
import sandpit from './sandpit.js';
import { designs as farmAnimals } from './farmAnimals.js';
import compostBin from './compostBin.js';
import { designs as kitchenGarden } from './kitchenGarden/index.js';
import { designs as henHouse } from './henHouse/index.js';
import { designs as storageShed } from './storageShed.js';
import gardenHouse from './gardenHouse.js';
import { designs as terraces } from './terrace.js';
import { designs as fences } from './fence.js';
import doorCanopy from './doorCanopy.js';
import { designs as carport } from './carport/index.js';
import machineShed from './machineShed.js';
import outhouse from './outhouse.js';
import entrancePorch from './entrancePorch.js';
import gardenPavilion from './gardenPavilion.js';
import saunaHouse from './saunaHouse.js';
import { designs as greenhouse } from './greenhouse/index.js';
import { designs as polytunnel } from './polytunnel/index.js';
import { designs as largeBuildings } from './largeBuildings/index.js';
import { designs as kitchen } from './kitchen.js';
import { designs as smallTables } from './smallTables.js';
import palletBench from './palletBench.js';
import binStore from './binStore.js';
import coldFrame from './coldFrame.js';
import heatPumpCover from './heatPumpCover.js';
import mowerGarage from './mowerGarage.js';
import mailboxStand from './mailboxStand.js';
import batBox from './batBox.js';
import hedgehogHouse from './hedgehogHouse.js';
import duckHouse from './duckHouse.js';
import dogBed from './dogBed.js';
import chickenRun from './chickenRun.js';
import beeShelter from './beeShelter.js';
import outdoorCatHouse from './outdoorCatHouse.js';
import palletRack from './palletRack.js';
import sawbuck from './sawbuck.js';
import { designs as fieldFences } from './fieldFences.js';
import { designs as footways } from './footways.js';
import leanToShelter from './leanToShelter.js';
import { designs as sauna } from './sauna.js';
import { designs as decorations } from './decorations.js';
import { designs as variants } from './variants.js';
import { designs as yard } from './yard/index.js';
import { designs as children } from './children/index.js';
import { designs as waterYard } from './waterYard/index.js';
import { designs as houseParts } from './houseParts/index.js';
import windowSeat from './windowSeat.js';
import breakfastNook from './breakfastNook.js';
import underBedDrawer from './underBedDrawer.js';
import daybed from './daybed.js';
import consoleTable from './consoleTable.js';
import tiltShoeCabinet from './tiltShoeCabinet.js';
import dropLeafTable from './dropLeafTable.js';
import extendingTable from './extendingTable.js';
import displayCabinet from './displayCabinet.js';
import nestOfTables from './nestOfTables.js';
import sofaBed from './sofaBed.js';
import chessTable from './chessTable.js';

import broomCabinet from './broomCabinet.js';
import pantryCabinet from './pantryCabinet.js';
import recyclingCabinet from './recyclingCabinet.js';
import laundryHamper from './laundryHamper.js';
import foldingClothesHorse from './foldingClothesHorse.js';
import keyCabinet from './keyCabinet.js';
import monitorRiser from './monitorRiser.js';
import { designs as cheese } from './cheese/index.js';
import { designs as household } from './household/index.js';
import { designs as music } from './music/index.js';
import { designs as terrace } from './terrace/index.js';
import { designs as homestead } from './homestead/index.js';
import { roundTables } from './roundTables/index.js';
import { designs as workshopFitting } from './workshop/index.js';
import { designs as steel } from './steel/index.js';
import { designs as outdoorPlay } from './outdoorPlay/index.js';
import { gardenPosts } from './gardenPosts.js';
import strawberryPlanter from './strawberryPlanter.js';
import gardenKneeler from './gardenKneeler.js';
import parasolPlanter from './parasolPlanter.js';
import { riding } from './riding.js';
import { designs as groundwork } from './groundwork/index.js';

import { CATEGORIES } from './categories.js';
export { CATEGORIES };
import { designs as wildlifeBoxes } from './wildlifeBoxes.js';
import { raisedDogFeeder } from './dogFeeder.js';
import { designs as worktopHelpers } from './worktopHelpers.js';

/** @type {import('../types').Design[]} */
export const designs = [
  workbench,
  ...workshopTools,
  picnicTable, foldingPicnicTable, gardenBench, loungeBench, cornerLoungeBench, sunLounger, treeBench, skiStand, ...frames,
  ...gardenAndPlay,
  swingBench, swingPergola, plungeTub, tableFootball, kubb, planter,
  ...kidsAndAnimals,
  sideTable, tvUnit, coffeeTableFlap,
  ...homeFurniture,
  wineRack, wallWineRack, foldingSawhorse,
  ...innerStairs, stairGate, partitionWall, slidingDoor, wainscoting, timberFloor, eavesCupboard,
  ...tables, ...diningChairs, ...firewoodRacks, ...chairs,
  ...farmAnimals,
  ...cabinets,
  machineShed, outhouse, entrancePorch, gardenPavilion, saunaHouse,
  ...kitchenCabinets,
  ...indoor,
  ...chests,
  ...kitchenGarden,
  ...racks, clothesRack,
  sawbuck, ...fieldFences, ...footways, leanToShelter,
  ...beds, bunkBed, ...deckings, ...workshop, ...wall,
  ...largeBuildings,
  ...terraces, ...fences, doorCanopy,
  gardenStorage[0], gardenStorage[1], pergolas[0], animals[0], sandpit, compostBin, ...henHouse, pergolas[1], animals[1], gardenStorage[2], ...storageShed, gardenHouse, ...carport, ...greenhouse, ...polytunnel, ...kitchen, ...smallTables, palletBench, palletRack, binStore, ...sauna, ...decorations, ...variants,
  coldFrame, heatPumpCover, mowerGarage, mailboxStand, ...yard, ...children, ...houseParts, ...waterYard,
  windowSeat, breakfastNook, underBedDrawer, daybed, consoleTable, tiltShoeCabinet, dropLeafTable,
  extendingTable, displayCabinet, nestOfTables, sofaBed, chessTable,
  batBox, hedgehogHouse, duckHouse, chickenRun, beeShelter, outdoorCatHouse, dogBed,
  recyclingCabinet, broomCabinet, pantryCabinet, laundryHamper, foldingClothesHorse, keyCabinet, monitorRiser,
  ...cheese,
  ...homestead,
  ...household, ...music, ...terrace,
  ...workshopFitting,
  ...roundTables,
  ...steel,
  ...outdoorPlay,
  ...gardenPosts, strawberryPlanter, parasolPlanter, gardenKneeler, ...riding, ...groundwork,
  ...wildlifeBoxes, raisedDogFeeder, ...worktopHelpers,
];

/** Checks on loading whether every design has the fields the rest of the app expects. */
export function verifyRegister(list) {
  const errors = [], seen = new Set();
  for (const [i, o] of list.entries()) {
    const who = o?.id ?? `#${i}`;
    if (!o || typeof o.id !== 'string' || !o.id) { errors.push(`${who}: no id`); continue; }
    if (seen.has(o.id)) errors.push(`${who}: id occurs twice`);
    seen.add(o.id);
    if (typeof o.name !== 'string') errors.push(`${who}: no name`);
    if (!CATEGORIES.includes(o.category)) errors.push(`${who}: unknown category ${JSON.stringify(o.category)}`);
    if (!Array.isArray(o.parameters)) errors.push(`${who}: no parameters`);
    if (typeof o.build !== 'function') errors.push(`${who}: no build(p, b)`);
    if (typeof o.groups !== 'function') errors.push(`${who}: no groups(p)`);
    for (const q of o.parameters ?? []) if (!q.id || !q.type || q.defaultValue === undefined) errors.push(`${who}: parameter ${q.id ?? '?'} lacks id, type or default`);
  }
  if (errors.length) throw new Error(`The register of designs is wrong:
${errors.join('\n')}`);
}
verifyRegister(designs);

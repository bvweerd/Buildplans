// Designs for somebody who can weld: a steel frame with timber where you touch it.
import { weldedTables } from './tables.js';
import { weldedBookcase } from './bookcase.js';
import { armRack, machineStand, weldingTable, welderCart } from './workshop.js';
import { fireBasket, grillTripod } from './fire.js';
import { bootScraper, plantSupports, steelHayRack, steelPlanter, steelRoseArch, weldedFirewoodRack } from './garden.js';
import { steelFarmGate, steelGardenGate } from './gates.js';
import { steelCart } from './cart.js';
import logSplitter from './logSplitter/index.js';
import { steelRailingDesign, steelStairs, steelVerandaPosts } from './building.js';

export const designs = [...weldedTables, weldedBookcase, weldingTable, machineStand, armRack, welderCart, fireBasket, grillTripod,
  weldedFirewoodRack, steelRoseArch, plantSupports, steelPlanter, bootScraper, steelHayRack,
  steelGardenGate, steelFarmGate, steelCart, logSplitter, steelStairs, steelRailingDesign, steelVerandaPosts];

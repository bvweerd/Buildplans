// Parts of the house that carry nothing of it: doors, shutters, hatches, insect screens, a ceiling, a wall panel, and a ramp to the door.
import accessRamp from './accessRamp.js';
import garageDoors from './garageDoors.js';
import windowShutters from './windowShutters.js';
import cellarHatch from './cellarHatch.js';
import ceilingBoards from './ceilingBoards.js';
import slatWall from './slatWall.js';
import understairsCupboard from './understairsCupboard.js';
import { designs as insectScreens } from './insectScreens.js';
import loftHatch from './loftHatch.js';

export const designs = [accessRamp, garageDoors, windowShutters, cellarHatch, ceilingBoards, slatWall, understairsCupboard, loftHatch, ...insectScreens];

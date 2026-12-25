// T-399: the model player's steps now live in the game (src/config/championGate.js modelSteps), so the gate and the
// automatic matches read the same kits. islandSteps(chapter, after): chapter from 0, as in stream L's kits.mjs.
import { modelSteps } from "../../../../src/config/championGate.js";
export const islandSteps = (chapter, after) => modelSteps(chapter + 1, after);

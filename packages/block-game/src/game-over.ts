import type { GameState } from './game-state.js';
import { shapeFitsAnywhere } from './shape-fit.js';

export function anySlotShapeFits(state: Pick<GameState, 'cells' | 'slots'>): boolean {
  return state.slots.some((shapeId) => shapeId !== null && shapeFitsAnywhere(state, shapeId));
}

export function isGameOver(state: Pick<GameState, 'cells' | 'slots'>): boolean {
  return !anySlotShapeFits(state);
}

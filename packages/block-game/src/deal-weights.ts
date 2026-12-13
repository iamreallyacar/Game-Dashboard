import type { BlockShape } from './shape-catalogue.js';

export const WEIGHT_RAMP_PLACEMENTS = 200;

export function dealWeightOf(
  shape: Pick<BlockShape, 'startingWeight' | 'lateWeight'>,
  shapesPlaced: number,
): number {
  const rampStep = Math.min(shapesPlaced, WEIGHT_RAMP_PLACEMENTS);
  return shape.startingWeight * (WEIGHT_RAMP_PLACEMENTS - rampStep) + shape.lateWeight * rampStep;
}

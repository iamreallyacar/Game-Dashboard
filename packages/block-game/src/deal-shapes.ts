import { drawWeightedItem, type RandomDraw, type RandomState } from '@local/seeded-random';
import { dealWeightOf } from './deal-weights.js';
import { canPlaceWholeHand } from './fair-hand.js';
import type { BoardGrid, ShapeSlots } from './game-state.js';
import { SHAPE_CATALOGUE, type ShapeId } from './shape-catalogue.js';

export const MAX_FAIR_HAND_TRIES = 30;

export function drawShapeId(randomState: RandomState, shapesPlaced: number): RandomDraw<ShapeId> {
  const draw = drawWeightedItem(randomState, SHAPE_CATALOGUE, (shape) =>
    dealWeightOf(shape, shapesPlaced),
  );
  return { value: draw.value.id, randomState: draw.randomState };
}

type DrawnHand = readonly [ShapeId, ShapeId, ShapeId];

function drawHand(randomState: RandomState, shapesPlaced: number): RandomDraw<DrawnHand> {
  const first = drawShapeId(randomState, shapesPlaced);
  const second = drawShapeId(first.randomState, shapesPlaced);
  const third = drawShapeId(second.randomState, shapesPlaced);
  return { value: [first.value, second.value, third.value], randomState: third.randomState };
}

export function dealHand(
  randomState: RandomState,
  shapesPlaced: number,
  board: BoardGrid,
): RandomDraw<ShapeSlots> {
  let currentState = randomState;
  for (let attempt = 0; attempt < MAX_FAIR_HAND_TRIES; attempt++) {
    const hand = drawHand(currentState, shapesPlaced);
    currentState = hand.randomState;
    if (canPlaceWholeHand(board, hand.value)) {
      return hand;
    }
  }
  return { value: ['single', 'single', 'single'], randomState: currentState };
}

import type { BlockShape } from '@local/block-game';

export function describeShape(shape: BlockShape): string {
  const blocks = shape.cells.length === 1 ? '1 block' : `${String(shape.cells.length)} blocks`;
  return `${blocks}, ${String(shape.width)} wide, ${String(shape.height)} tall`;
}

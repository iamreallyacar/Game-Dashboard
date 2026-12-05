import { getShape } from '@local/block-game';
import { describe, expect, it } from 'vitest';
import { describeShape } from '../../../apps/web/src/games/block-game/describe-shape.js';

describe('describe-shape', () => {
  it('describe-shape_describes_a_shapes_block_count_and_size_for_an_accessible_name', () => {
    expect(describeShape(getShape('single'))).toBe('1 block, 1 wide, 1 tall');
    expect(describeShape(getShape('l-wide-top-foot-left'))).toBe('4 blocks, 3 wide, 2 tall');
    expect(describeShape(getShape('line-5-vertical'))).toBe('5 blocks, 1 wide, 5 tall');
  });
});

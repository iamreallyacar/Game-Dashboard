// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import BlockGameShape from '../../apps/web/src/games/block-game/BlockGameShape.svelte';

afterEach(cleanup);

describe('games/block-game/BlockGameShape.svelte', () => {
  it('BlockGameShape_draws_only_the_shapes_own_blocks_at_its_fixed_colour', () => {
    const { container } = render(BlockGameShape, {
      props: { shapeId: 'square-2', cellSize: '20px', gap: '1px' },
    });
    const blocks = [...container.querySelectorAll('.block')];
    expect(blocks).toHaveLength(4);
    const colours = blocks.map((block) => (block as HTMLElement).style.background);
    expect(colours.every((colour) => colour !== '')).toBe(true);
    expect(new Set(colours).size).toBe(1);
    expect(container.querySelector('.shape')?.getAttribute('aria-hidden')).toBe('true');
  });
});

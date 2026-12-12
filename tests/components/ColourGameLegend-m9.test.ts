// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ColourId } from '@local/colour-game';
import ColourGameLegend from '../../apps/web/src/games/colour-game/ColourGameLegend.svelte';

const EXPECTED: Readonly<
  Record<
    'easy' | 'normal' | 'hard',
    readonly { readonly id: ColourId; readonly name: string; readonly symbol: string }[]
  >
> = {
  easy: [
    { id: 'red', name: 'Red', symbol: '●' },
    { id: 'blue', name: 'Blue', symbol: '▲' },
    { id: 'green', name: 'Green', symbol: '■' },
  ],
  normal: [
    { id: 'red', name: 'Red', symbol: '●' },
    { id: 'blue', name: 'Blue', symbol: '▲' },
    { id: 'green', name: 'Green', symbol: '■' },
    { id: 'yellow', name: 'Yellow', symbol: '★' },
  ],
  hard: [
    { id: 'red', name: 'Red', symbol: '●' },
    { id: 'blue', name: 'Blue', symbol: '▲' },
    { id: 'green', name: 'Green', symbol: '■' },
    { id: 'yellow', name: 'Yellow', symbol: '★' },
    { id: 'purple', name: 'Purple', symbol: '◆' },
  ],
};

afterEach(cleanup);

describe('games/colour-game/ColourGameLegend.svelte', () => {
  it('ColourGameLegend_lists_exactly_the_colours_in_play_with_their_symbols_and_names_for_each_preset', () => {
    for (const preset of ['easy', 'normal', 'hard'] as const) {
      render(ColourGameLegend, {
        props: { colours: EXPECTED[preset].map((colour) => colour.id) },
      });
      const items = screen.getAllByRole('listitem').map((item) => item.textContent);
      expect(items, preset).toHaveLength(EXPECTED[preset].length);
      for (const colour of EXPECTED[preset]) {
        expect(
          items.some((text) => text.includes(colour.name) && text.includes(colour.symbol)),
          `${preset} must show ${colour.name} ${colour.symbol}`,
        ).toBe(true);
      }
      cleanup();
    }
  });
});

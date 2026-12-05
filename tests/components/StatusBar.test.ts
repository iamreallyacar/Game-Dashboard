// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import StatusBar from '../../apps/web/src/components/StatusBar.svelte';

afterEach(cleanup);

describe('components/StatusBar.svelte', () => {
  it('StatusBar_shows_each_labelled_value_in_order_during_play', () => {
    const { container } = render(StatusBar, {
      props: {
        fields: [
          { label: 'Score', value: '120' },
          { label: 'Stage', value: '3' },
          { label: 'Difficulty', value: 'Normal' },
        ],
      },
    });
    expect([...container.querySelectorAll('dt')].map((term) => term.textContent)).toEqual([
      'Score',
      'Stage',
      'Difficulty',
    ]);
    expect([...container.querySelectorAll('dd')].map((value) => value.textContent)).toEqual([
      '120',
      '3',
      'Normal',
    ]);
    expect(screen.getByText('120', { exact: true })).toBeTruthy();
  });
});

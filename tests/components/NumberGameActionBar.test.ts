// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NumberGameActionBar from '../../apps/web/src/games/number-game/NumberGameActionBar.svelte';

interface ActionBarProps {
  readonly addNumbersLeft: number;
  readonly hintsLeft: number | 'unlimited';
  readonly hintsAllowed: boolean;
  readonly hintShown: boolean;
  readonly onAddNumbers: () => void;
  readonly onHint: () => void;
}

function renderBar(overrides: Partial<ActionBarProps> = {}) {
  return render(NumberGameActionBar, {
    props: {
      addNumbersLeft: 5,
      hintsLeft: 3,
      hintsAllowed: true,
      hintShown: false,
      onAddNumbers: vi.fn(),
      onHint: vi.fn(),
      ...overrides,
    },
  });
}

afterEach(cleanup);

describe('games/number-game/NumberGameActionBar.svelte', () => {
  it('NumberGameActionBar_shows_the_add_numbers_uses_and_disables_it_at_zero', () => {
    renderBar({ addNumbersLeft: 5 });
    expect(screen.getByRole('button', { name: /^Add Numbers \(5 left\)$/ })).toBeTruthy();
    cleanup();
    renderBar({ addNumbersLeft: 0 });
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Add Numbers \(0 left\)$/ }).disabled,
    ).toBe(true);
  });

  it('NumberGameActionBar_shows_unlimited_hints_on_easy_hides_hint_on_hard_and_disables_it_while_shown_or_at_zero', () => {
    renderBar({ hintsLeft: 'unlimited' });
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Hint \(unlimited\)$/ }).disabled,
    ).toBe(false);
    cleanup();

    renderBar({ hintsAllowed: false });
    expect(screen.queryByRole('button', { name: /^Hint/ })).toBeNull();
    cleanup();

    renderBar({ hintShown: true });
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Hint \(3 left\)$/ }).disabled,
    ).toBe(true);
    cleanup();

    renderBar({ hintsLeft: 0 });
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Hint \(0 left\)$/ }).disabled,
    ).toBe(true);
  });
});

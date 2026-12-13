import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import NumberGameActionBar from '../../apps/web/src/games/number-game/NumberGameActionBar.svelte';

interface ActionBarProps {
  readonly addNumbersLeft: number;
  readonly reshuffleLeft: number;
  readonly hintsLeft: number | 'unlimited';
  readonly hintsAllowed: boolean;
  readonly hintShown: boolean;
  readonly onAddNumbers: () => void;
  readonly onReshuffle: () => void;
  readonly onHint: () => void;
}

function renderBar(overrides: Partial<ActionBarProps> = {}) {
  const props: ActionBarProps = {
    addNumbersLeft: 5,
    reshuffleLeft: 1,
    hintsLeft: 3,
    hintsAllowed: true,
    hintShown: false,
    onAddNumbers: vi.fn(),
    onReshuffle: vi.fn(),
    onHint: vi.fn(),
    ...overrides,
  };
  return { props, ...render(NumberGameActionBar, { props }) };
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

  it('NumberGameActionBar_shows_reshuffle_with_its_one_use_and_note_calls_back_and_disables_it_once_spent', async () => {
    const first = renderBar({ reshuffleLeft: 1 });
    const available = screen.getByRole<HTMLButtonElement>('button', {
      name: /^Reshuffle \(1 left\)$/,
    });
    expect(available.disabled).toBe(false);
    expect(screen.getByText('(once per round)')).toBeTruthy();
    await fireEvent.click(available);
    expect(first.props.onReshuffle).toHaveBeenCalledTimes(1);
    cleanup();

    renderBar({ reshuffleLeft: 0 });
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Reshuffle \(0 left\)$/ }).disabled,
    ).toBe(true);
    expect(screen.getByText('(once per round)')).toBeTruthy();
  });

  it('NumberGameActionBar_marks_add_numbers_and_hint_as_resetting_each_stage_and_hides_the_hint_note_on_hard', () => {
    renderBar({ hintsLeft: 3, hintsAllowed: true });
    expect(screen.getAllByText('(resets each stage)')).toHaveLength(2);
    expect(screen.getByText('(once per round)')).toBeTruthy();
    cleanup();

    renderBar({ hintsLeft: 'unlimited', hintsAllowed: true });
    expect(screen.getAllByText('(resets each stage)')).toHaveLength(2);
    cleanup();

    renderBar({ hintsAllowed: false, hintsLeft: 0 });
    expect(screen.queryByRole('button', { name: /^Hint/ })).toBeNull();
    expect(screen.getAllByText('(resets each stage)')).toHaveLength(1);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Add Numbers \(5 left\)$/ }).disabled,
    ).toBe(false);
  });

  it('NumberGameActionBar_still_disables_add_numbers_at_zero_and_hint_while_shown_or_at_zero', () => {
    renderBar({ addNumbersLeft: 0 });
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: /^Add Numbers \(0 left\)$/ }).disabled,
    ).toBe(true);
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

// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ColourGameOptionsForm from '../../apps/web/src/games/colour-game/ColourGameOptionsForm.svelte';

afterEach(cleanup);

describe('games/colour-game/ColourGameOptionsForm.svelte', () => {
  it('ColourGameOptionsForm_offers_three_presets_with_their_colour_counts_and_chooses_normal_first', () => {
    render(ColourGameOptionsForm, { props: { onSubmit: vi.fn() } });
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /Easy/ }).checked).toBe(false);
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /Normal/ }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /Hard/ }).checked).toBe(false);
    expect(screen.getByText('3 colours')).toBeTruthy();
    expect(screen.getByText('4 colours')).toBeTruthy();
    expect(screen.getByText('5 colours')).toBeTruthy();
  });

  it('ColourGameOptionsForm_shows_the_chosen_preset_colours_by_name_and_submits_that_preset', async () => {
    const onSubmit = vi.fn();
    render(ColourGameOptionsForm, { props: { onSubmit } });

    await fireEvent.click(screen.getByRole('radio', { name: /Easy/ }));
    for (const name of ['Red', 'Blue', 'Green']) {
      expect(screen.getByText(name)).toBeTruthy();
    }
    expect(screen.queryByText('Yellow')).toBeNull();
    expect(screen.queryByText('Purple')).toBeNull();

    await fireEvent.click(screen.getByRole('radio', { name: /Hard/ }));
    for (const name of ['Red', 'Blue', 'Green', 'Yellow', 'Purple']) {
      expect(screen.getByText(name)).toBeTruthy();
    }

    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(onSubmit).toHaveBeenCalledWith({ difficulty: 'hard' });
  });
});

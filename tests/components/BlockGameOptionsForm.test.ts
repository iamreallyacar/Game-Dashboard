// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BlockGameOptionsForm from '../../apps/web/src/games/block-game/BlockGameOptionsForm.svelte';

afterEach(cleanup);

describe('games/block-game/BlockGameOptionsForm.svelte', () => {
  it('BlockGameOptionsForm_submits_an_empty_options_object_and_shows_no_game_options', async () => {
    const onSubmit = vi.fn();
    const { container } = render(BlockGameOptionsForm, { props: { onSubmit } });
    expect(container.querySelectorAll('input, select, textarea, fieldset')).toHaveLength(0);
    await fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(onSubmit).toHaveBeenCalledWith({});
  });
});

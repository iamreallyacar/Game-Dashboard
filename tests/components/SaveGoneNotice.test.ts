// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import SaveGoneNotice from '../../apps/web/src/components/SaveGoneNotice.svelte';

afterEach(cleanup);

describe('components/SaveGoneNotice.svelte', () => {
  it('components_SaveGoneNotice_shows_the_message_and_safe_links_without_a_reload', () => {
    render(SaveGoneNotice, {
      props: { gameId: 'number-game', message: 'The game has ended or was deleted.' },
    });
    expect(screen.getByText('The game has ended or was deleted.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

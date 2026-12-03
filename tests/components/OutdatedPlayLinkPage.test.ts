// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import OutdatedPlayLinkPage from '../../apps/web/src/pages/OutdatedPlayLinkPage.svelte';
import { numberGameBrowserModule } from '../../apps/web/src/games/number-game/number-game-module.js';

afterEach(cleanup);

describe('pages/OutdatedPlayLinkPage.svelte', () => {
  it('pages_OutdatedPlayLinkPage_explains_the_link_and_offers_the_safe_pages', () => {
    render(OutdatedPlayLinkPage, { props: { game: numberGameBrowserModule } });
    expect(screen.getByRole('heading', { name: /link no longer opens a game/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

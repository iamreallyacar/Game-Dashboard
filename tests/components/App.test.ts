// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../../apps/web/src/App.svelte';

function stubFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) => {
      if (path.endsWith('/slots')) {
        return Promise.resolve(Response.json({ slots: [] }));
      }
      if (path.includes('/high-scores')) {
        return Promise.resolve(Response.json({ highScores: [] }));
      }
      if (path.startsWith('/api/players')) {
        return Promise.resolve(Response.json({ playerIds: [] }));
      }
      return Promise.resolve(
        Response.json({ error: 'not-found', message: 'Missing' }, { status: 404 }),
      );
    }),
  );
}

function openPath(path: string): void {
  window.history.replaceState(null, '', path);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('App.svelte', () => {
  it('App_renders_the_persistent_dashboard_header_and_has_no_sign_in_ui', () => {
    stubFetch();
    openPath('/');
    render(App);
    const header = screen.getByRole('link', { name: 'Game Dashboard' });
    expect(header.getAttribute('href')).toBe('/');
    expect(screen.getByRole('heading', { name: 'Number Game' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Block Game' })).toBeTruthy();
    expect(screen.queryByText(/password/i)).toBeNull();
    expect(screen.queryByText(/sign in/i)).toBeNull();
  });

  it('App_routes_dashboard_game_compatibility_and_not_found_pages', async () => {
    stubFetch();
    for (const [path, heading] of [
      ['/games/number-game', 'Number Game'],
      ['/games/number-game/load', 'Number Game'],
      ['/games/block-game', 'Block Game'],
    ] as const) {
      openPath(path);
      render(App);
      expect(await screen.findByRole('heading', { name: heading, level: 1 })).toBeTruthy();
      cleanup();
    }
    for (const path of ['/unknown/path', '/games/unknown-game']) {
      openPath(path);
      render(App);
      expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeTruthy();
      cleanup();
    }
  });
});

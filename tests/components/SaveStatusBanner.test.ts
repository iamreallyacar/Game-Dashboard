// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SaveStatusBanner from '../../apps/web/src/components/SaveStatusBanner.svelte';

afterEach(cleanup);

describe('components/SaveStatusBanner.svelte', () => {
  it('components_SaveStatusBanner_renders_nothing_while_saved_or_saving', () => {
    for (const status of [{ kind: 'saved' }, { kind: 'saving' }] as const) {
      render(SaveStatusBanner, { props: { status, gameId: 'number-game', onReload: vi.fn() } });
      expect(screen.queryByRole('alert')).toBeNull();
      cleanup();
    }
  });

  it('components_SaveStatusBanner_shows_the_retry_notice_without_a_reload', () => {
    render(SaveStatusBanner, {
      props: {
        status: { kind: 'retrying', message: 'network down' },
        gameId: 'number-game',
        onReload: vi.fn(),
      },
    });
    expect(screen.getByText(/Your last move could not be saved: network down/)).toBeTruthy();
    expect(screen.getByText(/Trying again. Keep this page open/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
  });

  it('components_SaveStatusBanner_shows_the_opened_elsewhere_notice_and_actions', () => {
    const onReload = vi.fn();
    render(SaveStatusBanner, {
      props: { status: { kind: 'opened-elsewhere' }, gameId: 'number-game', onReload },
    });
    expect(screen.getByText(/opened on another device/)).toBeTruthy();
    screen.getByRole('button', { name: 'Continue here' }).click();
    expect(onReload).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/');
  });

  it('components_SaveStatusBanner_shows_the_save_gone_notice_without_a_reload', () => {
    render(SaveStatusBanner, {
      props: { status: { kind: 'save-gone' }, gameId: 'number-game', onReload: vi.fn() },
    });
    expect(screen.getByText(/ended or was replaced/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Save Slots' }).getAttribute('href')).toBe(
      '/games/number-game',
    );
    expect(screen.queryByRole('button', { name: /reload/i })).toBeNull();
  });

  it('components_SaveStatusBanner_shows_the_out_of_sync_notice_and_reload_action', () => {
    const onReload = vi.fn();
    render(SaveStatusBanner, {
      props: {
        status: { kind: 'out-of-sync', message: 'Move refused' },
        gameId: 'number-game',
        onReload,
      },
    });
    expect(screen.getByText(/did not accept the last move: Move refused/)).toBeTruthy();
    screen.getByRole('button', { name: 'Reload game' }).click();
    expect(onReload).toHaveBeenCalled();
  });
});

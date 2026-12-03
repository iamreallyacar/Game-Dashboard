// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../apps/web/src/pages/DashboardPage.svelte', () => ({
  default: () => {
    throw new Error('child render failed');
  },
}));

import App from '../../apps/web/src/App.svelte';

afterEach(cleanup);

describe('App.svelte error boundary', () => {
  it('App_catches_a_child_render_error_and_offers_try_again_and_dashboard', async () => {
    window.history.replaceState(null, '', '/');
    render(App);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Something went wrong');
    expect(alert.textContent).toContain('child render failed');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeTruthy();
  });
});

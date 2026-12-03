// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import NotFoundPage from '../../apps/web/src/pages/NotFoundPage.svelte';

afterEach(cleanup);

describe('pages/NotFoundPage.svelte', () => {
  it('pages_NotFoundPage_renders_the_not_found_heading_and_dashboard_link', () => {
    render(NotFoundPage);
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /dashboard/i }).getAttribute('href')).toBe('/');
  });
});

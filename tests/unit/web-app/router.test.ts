// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { navigate, startRouter } from '../../../apps/web/src/routing/router.js';

function clickLink(href: string, init: MouseEventInit = {}): MouseEvent {
  const link = document.createElement('a');
  link.href = href;
  document.body.append(link);
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  link.dispatchEvent(event);
  link.remove();
  return event;
}

describe('routing/router', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    window.scrollTo = vi.fn();
    document.body.replaceChildren();
  });

  it('routing_router_intercepts_plain_same_origin_links_and_navigates', () => {
    const listener = vi.fn();
    const stop = startRouter(listener);
    const event = clickLink('/games/number-game');
    expect(event.defaultPrevented).toBe(true);
    expect(listener).toHaveBeenCalledWith('/games/number-game');
    expect(window.location.pathname).toBe('/games/number-game');
    stop();
  });

  it('routing_router_ignores_modified_external_and_download_links', () => {
    const listener = vi.fn();
    const stop = startRouter(listener);
    for (const click of [
      () => clickLink('/games/number-game', { ctrlKey: true }),
      () => clickLink('/games/number-game', { metaKey: true }),
      () => clickLink('/games/number-game', { shiftKey: true }),
      () => clickLink('/games/number-game', { altKey: true }),
      () => clickLink('/games/number-game', { button: 1 }),
      () => clickLink('https://example.com/games/number-game'),
    ]) {
      const event = click();
      expect(event.defaultPrevented).toBe(false);
    }
    const target = document.createElement('a');
    target.href = '/games/number-game';
    target.target = '_blank';
    document.body.append(target);
    const targetEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    target.dispatchEvent(targetEvent);
    expect(targetEvent.defaultPrevented).toBe(false);
    const download = document.createElement('a');
    download.href = '/games/number-game';
    download.setAttribute('download', '');
    document.body.append(download);
    const downloadEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    download.dispatchEvent(downloadEvent);
    expect(downloadEvent.defaultPrevented).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    stop();
  });

  it('routing_router_responds_to_popstate_and_updates_history_in_navigate', () => {
    const listener = vi.fn();
    const stop = startRouter(listener);
    navigate('/games/block-game');
    expect(listener).toHaveBeenCalledWith('/games/block-game');
    expect(window.location.pathname).toBe('/games/block-game');
    navigate('/games/block-game');
    expect(listener).toHaveBeenCalledTimes(2);
    window.history.replaceState(null, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(listener).toHaveBeenLastCalledWith('/');
    stop();
  });

  it('routing_router_cleans_up_global_listeners_on_stop', () => {
    const listener = vi.fn();
    const stop = startRouter(listener);
    stop();
    clickLink('/games/number-game');
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(listener).not.toHaveBeenCalled();
  });
});

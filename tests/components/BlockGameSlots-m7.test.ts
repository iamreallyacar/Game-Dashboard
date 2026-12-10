// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShapeSlots } from '@local/block-game';
import BlockGameSlots from '../../apps/web/src/games/block-game/BlockGameSlots.svelte';
import { isPastTapWobble, TAP_WOBBLE_PX } from '../../apps/web/src/games/block-game/tap-wobble.js';

const SLOTS: ShapeSlots = ['single', 'square-2', 'line-3-horizontal'];

function renderSlots() {
  const onSelect = vi.fn();
  const onPickUp = vi.fn();
  render(BlockGameSlots, {
    props: {
      slots: SLOTS,
      slotFits: [true, true, false],
      draggedSlotIndex: null,
      returnedSlotIndex: null,
      selectedSlotIndex: null,
      disabled: false,
      reducedMotion: false,
      onSelect,
      onPickUp,
    },
  });
  return { onSelect };
}

function firstSlotButton(): HTMLElement {
  const [button] = screen.getAllByRole('button', { name: /^Slot \d+:/ });
  if (button === undefined) {
    throw new Error('The slot list must show a button');
  }
  return button;
}

afterEach(cleanup);

describe('tap-wobble (SYS-20)', () => {
  it('tap-wobble_treats_a_move_of_at_most_the_wobble_limit_as_a_tap_and_a_larger_move_on_either_axis_as_a_drag', () => {
    expect(TAP_WOBBLE_PX).toBe(8);
    expect(isPastTapWobble({ x: 10, y: 20 }, { x: 10, y: 20 })).toBe(false);
    expect(isPastTapWobble({ x: 10, y: 20 }, { x: 10 + TAP_WOBBLE_PX, y: 20 })).toBe(false);
    expect(isPastTapWobble({ x: 10, y: 20 }, { x: 10, y: 20 + TAP_WOBBLE_PX })).toBe(false);
    expect(isPastTapWobble({ x: 10, y: 20 }, { x: 10 + TAP_WOBBLE_PX + 1, y: 20 })).toBe(true);
    expect(isPastTapWobble({ x: 10, y: 20 }, { x: 10, y: 20 + TAP_WOBBLE_PX + 1 })).toBe(true);
    expect(
      isPastTapWobble({ x: 10, y: 20 }, { x: 10 + TAP_WOBBLE_PX + 1, y: 20 + TAP_WOBBLE_PX + 1 }),
    ).toBe(true);
  });
});

describe('games/block-game/BlockGameSlots.svelte M7 (SYS-20)', () => {
  it('BlockGameSlots_selects_a_slot_once_on_a_wobbly_press_and_release_even_when_a_click_follows', async () => {
    const { onSelect } = renderSlots();
    const slot = firstSlotButton();
    await fireEvent.pointerDown(slot, {
      pointerId: 1,
      button: 0,
      pointerType: 'mouse',
      clientX: 100,
      clientY: 100,
    });
    await fireEvent.pointerMove(window, { pointerId: 1, clientX: 103, clientY: 102 });
    await fireEvent.pointerUp(window, { pointerId: 1, clientX: 103, clientY: 102 });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(0);
    await fireEvent.click(slot);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('BlockGameSlots_selects_nothing_when_a_press_that_moved_beyond_the_wobble_releases_or_sends_its_click', async () => {
    const { onSelect } = renderSlots();
    const slot = firstSlotButton();
    await fireEvent.pointerDown(slot, {
      pointerId: 1,
      button: 0,
      pointerType: 'mouse',
      clientX: 100,
      clientY: 100,
    });
    await fireEvent.pointerMove(window, {
      pointerId: 1,
      clientX: 100 + TAP_WOBBLE_PX + 1,
      clientY: 100,
    });
    await fireEvent.pointerUp(window, {
      pointerId: 1,
      clientX: 100 + TAP_WOBBLE_PX + 1,
      clientY: 100,
    });
    await fireEvent.click(slot);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('BlockGameSlots_gives_each_slot_one_label_source_and_carries_no_debug_select_handler', () => {
    renderSlots();
    const list = screen.getByRole('list', { name: 'Shapes to place' });
    expect(list.hasAttribute('data-select-handler')).toBe(false);

    const items = [...document.querySelectorAll('li.slot')];
    const buttons = screen.getAllByRole('button', { name: /^Slot \d+:/ });
    expect(items).toHaveLength(buttons.length);
    for (const [index, item] of items.entries()) {
      const label = item.getAttribute('aria-label');
      const button = buttons[index];
      expect(label).not.toBeNull();
      expect(item.id).not.toBe('');
      expect(button?.getAttribute('aria-labelledby')).toBe(item.id);
      expect(button?.hasAttribute('aria-label')).toBe(false);
      expect(button?.getAttribute('aria-label')).toBeNull();
    }
  });
});

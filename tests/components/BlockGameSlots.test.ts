import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShapeSlots } from '@local/block-game';
import BlockGameSlots from '../../apps/web/src/games/block-game/BlockGameSlots.svelte';
import { isPastTapWobble, TAP_WOBBLE_PX } from '../../apps/web/src/games/block-game/drop-target.js';

const SLOTS: ShapeSlots = ['single', 'square-2', 'line-3-horizontal'];
const ONE_EMPTY: ShapeSlots = [null, 'single', 'single'];

function renderSlots(
  overrides: {
    readonly slots?: ShapeSlots;
    readonly selectedSlotIndex?: number | null;
    readonly returnedSlotIndex?: number | null;
    readonly disabled?: boolean;
    readonly reducedMotion?: boolean;
  } = {},
) {
  const onSelect = vi.fn();
  const onPickUp = vi.fn();
  render(BlockGameSlots, {
    props: {
      slots: overrides.slots ?? SLOTS,
      slotFits: [true, true, false],
      draggedSlotIndex: null,
      returnedSlotIndex: overrides.returnedSlotIndex ?? null,
      selectedSlotIndex: overrides.selectedSlotIndex ?? null,
      disabled: overrides.disabled ?? false,
      reducedMotion: overrides.reducedMotion ?? false,
      onSelect,
      onPickUp,
    },
  });
  return { onSelect, onPickUp };
}

function firstSlotButton(): HTMLElement {
  const [button] = screen.getAllByRole('button', { name: /^Slot \d+:/ });
  if (button === undefined) {
    throw new Error('The slot list must show a button');
  }
  return button;
}

afterEach(cleanup);

describe('tap-wobble', () => {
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

describe('games/block-game/BlockGameSlots.svelte', () => {
  it('BlockGameSlots_renders_occupied_slots_as_pressed_aware_buttons_with_slot_numbers_and_shape_descriptions_and_marks_the_selected_returned_and_no_fit_slots', () => {
    renderSlots({ selectedSlotIndex: 1, returnedSlotIndex: 2 });
    const first = screen.getByRole('button', {
      name: 'Slot 1: 1 block, 1 wide, 1 tall, drag it onto the board',
    });
    const second = screen.getByRole('button', { name: /^Slot 2:/ });
    const third = screen.getByRole('button', {
      name: 'Slot 3: 3 blocks, 3 wide, 1 tall, fits nowhere yet',
    });
    expect(first.getAttribute('aria-pressed')).toBe('false');
    expect(second.getAttribute('aria-pressed')).toBe('true');
    expect(third.classList.contains('returned')).toBe(true);
    expect(third.classList.contains('no-fit')).toBe(true);
  });

  it('BlockGameSlots_keeps_an_empty_slot_activatable_with_its_refusal_and_selects_by_mouse_or_touch_press_and_release', async () => {
    const { onSelect, onPickUp } = renderSlots({ slots: ONE_EMPTY });
    const emptySlot = screen.getByRole('button', { name: 'Slot 1: empty' });
    await fireEvent.click(emptySlot);
    expect(onSelect).toHaveBeenCalledWith(0);

    await fireEvent.pointerDown(emptySlot, { pointerId: 3, button: 0, pointerType: 'touch' });
    await fireEvent.pointerUp(window, { pointerId: 3, button: 0, pointerType: 'touch' });
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(0);
    expect(onPickUp).not.toHaveBeenCalled();

    const filledSlot = screen.getByRole('button', {
      name: 'Slot 2: 1 block, 1 wide, 1 tall, drag it onto the board',
    });
    await fireEvent.pointerDown(filledSlot, { pointerId: 1, button: 0, pointerType: 'mouse' });
    await fireEvent.pointerUp(window, { pointerId: 1, button: 0, pointerType: 'mouse' });
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenLastCalledWith(1);

    await fireEvent.pointerDown(filledSlot, { pointerId: 2, button: 0, pointerType: 'touch' });
    await fireEvent.pointerUp(window, { pointerId: 2, button: 0, pointerType: 'touch' });
    expect(onSelect).toHaveBeenCalledTimes(4);
    expect(onSelect).toHaveBeenLastCalledWith(1);
  });

  it('BlockGameSlots_selects_with_Enter_or_Space', async () => {
    const { onSelect } = renderSlots();
    const slot = screen.getByRole('button', {
      name: 'Slot 1: 1 block, 1 wide, 1 tall, drag it onto the board',
    });
    await fireEvent.keyDown(slot, { key: 'Enter' });
    await fireEvent.keyDown(slot, { key: ' ' });
    expect(onSelect).toHaveBeenCalledWith(0);
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('BlockGameSlots_shakes_the_returned_slot_under_normal_motion_and_gives_it_a_static_error_border_under_reduced_motion', () => {
    renderSlots({ returnedSlotIndex: 1 });
    const normalSlot = screen.getByRole('button', {
      name: 'Slot 2: 4 blocks, 2 wide, 2 tall, drag it onto the board',
    });
    expect(normalSlot.classList.contains('returned')).toBe(true);
    expect(normalSlot.classList.contains('static-error')).toBe(false);
    cleanup();

    renderSlots({ returnedSlotIndex: 1, reducedMotion: true });
    const reducedSlot = screen.getByRole('button', {
      name: 'Slot 2: 4 blocks, 2 wide, 2 tall, drag it onto the board',
    });
    expect(reducedSlot.classList.contains('returned')).toBe(true);
    expect(reducedSlot.classList.contains('static-error')).toBe(true);
  });

  it('BlockGameSlots_disables_every_slot_at_game_over_so_no_drag_or_selection_starts', async () => {
    const { onSelect, onPickUp } = renderSlots({ disabled: true });
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
      await fireEvent.click(button);
      await fireEvent.pointerDown(button, { pointerId: 1, button: 0, pointerType: 'mouse' });
    }
    expect(onSelect).not.toHaveBeenCalled();
    expect(onPickUp).not.toHaveBeenCalled();
  });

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

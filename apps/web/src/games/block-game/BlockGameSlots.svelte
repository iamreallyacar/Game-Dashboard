<script lang="ts">
  import { getShape, type ShapeId, type ShapeSlots } from '@local/block-game';
  import { onDestroy } from 'svelte';
  import BlockGameShape from './BlockGameShape.svelte';
  import { describeShape } from './describe-shape.js';
  import { isPastTapWobble } from './tap-wobble.js';
  import type { ScreenPoint } from './drop-target.js';

  interface Props {
    readonly slots: ShapeSlots;
    readonly slotFits: readonly boolean[];
    readonly draggedSlotIndex: number | null;
    readonly returnedSlotIndex: number | null;
    readonly selectedSlotIndex: number | null;
    readonly disabled: boolean;
    readonly reducedMotion: boolean;
    readonly onSelect: (slotIndex: number) => void;
    readonly onPickUp: (slotIndex: number, event: PointerEvent) => void;
  }

  const SLOT_ROOM = 'min(5rem, 100cqw - 1rem)';
  const SLOT_GAP_PX = 2;
  const LARGEST_CELL_SIZE = '1.3rem';
  const {
    slots,
    slotFits,
    draggedSlotIndex,
    returnedSlotIndex,
    selectedSlotIndex,
    disabled,
    reducedMotion,
    onSelect,
    onPickUp,
  }: Props = $props();

  interface SlotPress {
    readonly slotIndex: number;
    readonly pointerId: number;
    readonly pointerStart: ScreenPoint;
    readonly isDrag: boolean;
  }

  let press: SlotPress | null = null;
  let clickHandledByPress = false;
  let clickResetTimer: ReturnType<typeof setTimeout> | null = null;

  onDestroy(() => {
    if (clickResetTimer !== null) {
      clearTimeout(clickResetTimer);
    }
  });

  function describeSlot(slotIndex: number): string {
    const shapeId = slots[slotIndex];
    if (shapeId === undefined) {
      throw new RangeError(`There is no slot ${String(slotIndex)}`);
    }
    if (shapeId === null) {
      return `Slot ${String(slotIndex + 1)}: empty`;
    }
    const fitNote = slotFits[slotIndex] === true ? 'drag it onto the board' : 'fits nowhere yet';
    const description = `Slot ${String(slotIndex + 1)}: ${describeShape(getShape(shapeId))}, ${fitNote}`;
    return selectedSlotIndex === slotIndex
      ? `${description}, selected, choose a destination cell`
      : description;
  }

  function cellSizeFor(shapeId: ShapeId): string {
    const shape = getShape(shapeId);
    const longestSide = Math.max(shape.width, shape.height);
    const gapsPx = (longestSide - 1) * SLOT_GAP_PX;
    return `min(${LARGEST_CELL_SIZE}, calc((${SLOT_ROOM} - ${String(gapsPx)}px) / ${String(longestSide)}))`;
  }

  function handlePointerDown(slotIndex: number, event: PointerEvent): void {
    clickHandledByPress = false;
    if (disabled || slots[slotIndex] === null || draggedSlotIndex !== null || event.button !== 0) {
      return;
    }
    const target = event.currentTarget;
    if (target instanceof HTMLElement && typeof target.setPointerCapture === 'function') {
      target.setPointerCapture(event.pointerId);
    }
    press = {
      slotIndex,
      pointerId: event.pointerId,
      pointerStart: { x: event.clientX, y: event.clientY },
      isDrag: false,
    };
    onPickUp(slotIndex, event);
  }

  function handleWindowPointerMove(event: PointerEvent): void {
    if (event.pointerId !== press?.pointerId) {
      return;
    }
    press = {
      ...press,
      isDrag:
        press.isDrag ||
        isPastTapWobble(press.pointerStart, {
          x: event.clientX,
          y: event.clientY,
        }),
    };
  }

  function handleWindowPointerUp(event: PointerEvent): void {
    if (event.pointerId !== press?.pointerId) {
      return;
    }
    const { slotIndex, isDrag } = press;
    press = null;
    clickHandledByPress = true;
    if (clickResetTimer !== null) {
      clearTimeout(clickResetTimer);
    }
    clickResetTimer = setTimeout(() => {
      clickResetTimer = null;
      clickHandledByPress = false;
    }, 0);
    if (!isDrag) {
      onSelect(slotIndex);
    }
  }

  function handleWindowPointerCancel(event: PointerEvent): void {
    if (press?.pointerId === event.pointerId) {
      press = null;
    }
  }

  function handleClick(slotIndex: number): void {
    if (disabled) {
      return;
    }
    if (clickHandledByPress) {
      clickHandledByPress = false;
      return;
    }
    onSelect(slotIndex);
  }

  function handleKeyDown(slotIndex: number, event: KeyboardEvent): void {
    if (disabled || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    event.preventDefault();
    onSelect(slotIndex);
  }
</script>

<svelte:window
  onpointermove={handleWindowPointerMove}
  onpointerup={handleWindowPointerUp}
  onpointercancel={handleWindowPointerCancel}
/>

<ul
  class="slots"
  aria-label="Shapes to place"
  data-disabled={disabled}
  data-reduced-motion={reducedMotion}
>
  {#each slots as shapeId, slotIndex (slotIndex)}
    <li
      id={`slot-label-${String(slotIndex + 1)}`}
      class="slot"
      class:empty={shapeId === null}
      class:no-fit={shapeId !== null && slotFits[slotIndex] !== true}
      class:dragged={draggedSlotIndex === slotIndex}
      class:returned={returnedSlotIndex === slotIndex}
      class:selected={selectedSlotIndex === slotIndex}
      class:static-error={returnedSlotIndex === slotIndex && reducedMotion}
      aria-label={describeSlot(slotIndex)}
      onpointerdown={(event) => {
        handlePointerDown(slotIndex, event);
      }}
    >
      <button
        type="button"
        class="slot-button"
        class:empty={shapeId === null}
        class:no-fit={shapeId !== null && slotFits[slotIndex] !== true}
        class:dragged={draggedSlotIndex === slotIndex}
        class:returned={returnedSlotIndex === slotIndex}
        class:selected={selectedSlotIndex === slotIndex}
        class:static-error={returnedSlotIndex === slotIndex && reducedMotion}
        aria-labelledby={`slot-label-${String(slotIndex + 1)}`}
        aria-pressed={selectedSlotIndex === slotIndex}
        {disabled}
        onclick={() => {
          handleClick(slotIndex);
        }}
        onkeydown={(event) => {
          handleKeyDown(slotIndex, event);
        }}
        oncontextmenu={(event) => {
          // A long press on touch would otherwise open a menu in the middle of a drag.
          event.preventDefault();
        }}
      >
        {#if shapeId !== null}
          <span class="slot-shape">
            <BlockGameShape
              {shapeId}
              cellSize={cellSizeFor(shapeId)}
              gap={`${String(SLOT_GAP_PX)}px`}
            />
          </span>
        {/if}
      </button>
    </li>
  {/each}
</ul>

<style>
  .slots {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
    width: min(100%, 30rem);
    margin: 0 auto;
    padding: 0;
    list-style: none;
  }

  .slot {
    height: 6rem;
    container-type: inline-size;
    border: 1px solid var(--color-border);
    border-radius: 10px;
    background: var(--color-surface);
  }

  .slot-button {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-touch-callout: none;
  }

  .slot-button.empty {
    cursor: default;
  }

  .slot-button:disabled {
    cursor: default;
  }

  .slot.no-fit,
  .slot-button.no-fit {
    border-style: dashed;
  }

  .slot.no-fit .slot-shape,
  .slot-button.no-fit .slot-shape {
    opacity: 0.35;
    filter: grayscale(0.6);
  }

  .slot.dragged .slot-shape,
  .slot-button.dragged .slot-shape {
    visibility: hidden;
  }

  .slot.returned,
  .slot-button.returned {
    animation: shake 0.4s ease-in-out;
    border-color: var(--color-error);
  }

  .slot.selected,
  .slot-button.selected {
    outline: 3px solid var(--color-hint-border);
    outline-offset: -3px;
  }

  .slot-button.static-error {
    border: 2px solid var(--color-error);
  }

  .slot.returned.static-error,
  .slot-button.returned.static-error {
    animation: none;
  }

  @keyframes shake {
    0%,
    100% {
      translate: 0;
    }
    25% {
      translate: -4px;
    }
    75% {
      translate: 4px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .slot.returned,
    .slot-button.returned {
      animation: none;
    }
  }
</style>

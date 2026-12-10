<script lang="ts">
  import { getShape, type ShapeId, type ShapeSlots } from '@local/block-game';
  import { onDestroy } from 'svelte';
  import BlockGameShape from './BlockGameShape.svelte';
  import { describeShape } from './describe-shape.js';
  import { isPastTapWobble } from './tap-wobble.js';
  import type { ScreenPoint } from './drop-target.js';

  interface Props {
    readonly slots: ShapeSlots;
    /** For each slot, whether its shape fits anywhere on the board right now. */
    readonly slotFits: readonly boolean[];
    /** The slot whose shape is being dragged, which is drawn empty while it is away. */
    readonly draggedSlotIndex: number | null;
    /** The slot whose shape just came back from a drop where it did not fit, which shakes briefly. */
    readonly returnedSlotIndex: number | null;
    /** The slot chosen for a two-selection placement, or null when none is chosen (SYS-20). */
    readonly selectedSlotIndex: number | null;
    /** True at game over, so no drag or selection starts (SYS-22). */
    readonly disabled: boolean;
    /** Whether the device asks for reduced motion (SYS-24). */
    readonly reducedMotion: boolean;
    readonly onSelect: (slotIndex: number) => void;
    readonly onPickUp: (slotIndex: number, event: PointerEvent) => void;
  }

  // The room a shape gets inside a slot on each axis, whichever is smaller: the row height or the
  // slot width. The slot is a size container, so 100cqw is the slot width.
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
  // A click follows the pointer release of a mouse press, so it must not select a second time.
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

  /** Shrinks a cell so the longest side of the shape fits the room of a slot. */
  function cellSizeFor(shapeId: ShapeId): string {
    const shape = getShape(shapeId);
    const longestSide = Math.max(shape.width, shape.height);
    const gapsPx = (longestSide - 1) * SLOT_GAP_PX;
    return `min(${LARGEST_CELL_SIZE}, calc((${SLOT_ROOM} - ${String(gapsPx)}px) / ${String(longestSide)}))`;
  }

  function handlePointerDown(slotIndex: number, event: PointerEvent): void {
    // A click belongs to the press that just started, so an older release cannot swallow it.
    clickHandledByPress = false;
    // Only the main mouse button, a finger, or a pen tip picks a shape up.
    if (disabled || slots[slotIndex] === null || draggedSlotIndex !== null || event.button !== 0) {
      return;
    }
    // Keeps every later event of this pointer coming here, even once it is over the board.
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
    // A press that wobbles past the tap limit is a drag, so the play screen answers its release.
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
    // A click follows a mouse release, so it must never select a second time or undo a drag.
    clickHandledByPress = true;
    if (clickResetTimer !== null) {
      clearTimeout(clickResetTimer);
    }
    // A release without a following click must not swallow a later screen-reader activation.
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
    // Keeps the browser from also turning the key press into a click.
    event.preventDefault();
    onSelect(slotIndex);
  }
</script>

<svelte:window
  onpointermove={handleWindowPointerMove}
  onpointerup={handleWindowPointerUp}
  onpointercancel={handleWindowPointerCancel}
/>

<!-- The three shapes waiting to be placed sit under the board. -->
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
    /* Without these, a drag on touch would scroll the page or select text. */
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

  /* A shape that fits nowhere is faded and drawn dashed, so the hint does not rely on colour. */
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

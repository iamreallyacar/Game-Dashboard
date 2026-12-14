<script lang="ts">
  import { getShape, type ShapeId, type ShapeSlots } from '@local/block-game';
  import { onDestroy } from 'svelte';
  import PointsPopUp from '../../components/PointsPopUp.svelte';
  import BlockGameShape from './BlockGameShape.svelte';
  import { describeShape, type SlotCurseEffect } from './block-game-ui.js';
  import { isPastTapWobble } from './drop-target.js';
  import type { ScreenPoint } from './drop-target.js';

  interface Props {
    readonly slots: ShapeSlots;
    readonly slotFits: readonly boolean[];
    readonly draggedSlotIndex: number | null;
    readonly returnedSlotIndex: number | null;
    readonly selectedSlotIndex: number | null;
    readonly slotCurses?: readonly SlotCurseEffect[];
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
    slotCurses = [],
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
    if (disabled || draggedSlotIndex !== null || event.button !== 0) {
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
    if (slots[slotIndex] !== null) {
      onPickUp(slotIndex, event);
    }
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
    if (disabled || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) {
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

<ul class="slots" aria-label="Shapes to place">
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
      {#each slotCurses.filter((curse) => curse.slotIndex === slotIndex) as curse (curse.id)}
        <span class="over-slot">
          <PointsPopUp curseWords={curse.words} textCellShare={0.7} riseCells={2} />
        </span>
      {/each}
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
    position: relative;
    height: 6rem;
    container-type: inline-size;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    box-shadow: var(--shadow-sm);
    transition:
      border-color var(--transition-fast),
      background-color var(--transition-fast),
      box-shadow var(--transition-fast),
      transform var(--transition-fast);
  }

  @media (hover: hover) {
    .slot:not(.empty, .no-fit, .dragged, .returned):has(.slot-button:enabled):hover {
      border-color: var(--color-accent-border);
      background: var(--color-surface-subtle);
      box-shadow: var(--shadow-md);
      transform: translateY(-1px);
    }
  }

  .slot.empty {
    border-style: dashed;
    border-color: var(--color-border-subtle);
    background: var(--color-surface-recessed);
    box-shadow: inset 0 1px 3px rgb(46 51 56 / 6%);
  }

  .over-slot {
    --cell-pitch: clamp(1.75rem, 8vw, 2.5rem);
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    z-index: 2;
    pointer-events: none;
  }

  .slot-button {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: var(--radius-lg);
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

  .slot.no-fit {
    border-style: dashed;
    background: var(--color-surface-subtle);
    box-shadow: none;
  }

  .slot.no-fit .slot-shape {
    opacity: 0.35;
    filter: grayscale(0.6);
  }

  .slot.dragged .slot-shape {
    visibility: hidden;
  }

  .slot.returned {
    animation: shake 0.4s ease-in-out;
    border-color: var(--color-error);
  }

  .slot.selected {
    background: var(--color-surface-subtle);
    outline: 3px solid var(--color-hint-border);
    outline-offset: -3px;
  }

  .slot.static-error {
    border: 2px solid var(--color-error);
  }

  .slot.returned.static-error {
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .slot.returned {
      animation: none;
    }

    .slot:not(.empty, .no-fit, .dragged, .returned):has(.slot-button:enabled):hover {
      transform: none;
    }
  }
</style>

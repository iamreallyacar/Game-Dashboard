# Seeded Random

Component: Seeded Random in `ARCHITECTURE.md`

## MODULES

- `seeded-random`: Implements the deterministic Mulberry32 generator, its state checks, and the fraction, item, weighted-item, and shuffle draws. Public.
- `index`: Re-exports the public generator functions and types from `@local/seeded-random`. Public.

## PUBLIC INTERFACE

### isRandomState

Signature: `isRandomState(value: unknown): value is RandomState`
Serves: CON-10, CON-17, SYS-10, SYS-13, SYS-14, SYS-15, SYS-41, SYS-42
Uses: None
Does: Reports whether `value` is a whole number from 0 to 4294967295 and narrows it to a generator state.
Edge cases:

- Whole number in range -> returns `true`
- Negative, fractional, above 4294967295, a numeric string, `NaN`, `null`, or `undefined` -> returns `false`

Errors:

- None

### RandomState and RandomDraw

Fields:

- `RandomState`: `number` - an unsigned 32-bit generator state from 0 to 4294967295
- `RandomDraw<Value>`: `value: Value` - the drawn value; `randomState: RandomState` - the state to use for the next draw

### createRandomState

Signature: `createRandomState(seed: number): RandomState`
Serves: CON-10, CON-11, CON-17, SYS-10, SYS-13, SYS-14, SYS-15, SYS-17, SYS-19, SYS-41, SYS-42
Uses: None
Does: Turns any safe integer seed into the generator state that starts a game's sequence.
Edge cases:

- Positive, negative, or zero safe integer -> folded into a state from 0 to 4294967295
- Same seed -> always the same starting state

Errors:

- Seed is not a safe integer -> throws `RangeError` naming the seed

### drawRandomFraction

Signature: `drawRandomFraction(randomState: RandomState): RandomDraw<number>`
Serves: CON-10, SYS-10, SYS-13, SYS-14, SYS-15, SYS-41
Uses: None
Does: Draws a number from 0 up to, but not including, 1 and returns it with the next generator state.
Edge cases:

- Same starting state -> the same fraction and next state on the browser and the server
- Repeated draws -> the next state is always a valid unsigned 32-bit whole number

Errors:

- None

### drawRandomItem

Signature: `drawRandomItem<Item>(randomState: RandomState, items: readonly Item[]): RandomDraw<Item>`
Serves: CON-10, CON-17, SYS-10, SYS-13, SYS-14, SYS-15, SYS-41, SYS-42
Uses: `drawRandomFraction`
Does: Draws one item from the list with an equal chance for each and returns it with the next generator state.
Edge cases:

- One item -> that item is always drawn
- Several items -> the chosen index comes from the fraction and the list length
- Same state and list -> the same item on the browser and the server

Errors:

- Empty list -> throws `RangeError` instead of returning a missing value

### drawWeightedItem

Signature: `drawWeightedItem<Item>(randomState: RandomState, items: readonly Item[], weightOf: (item: Item) => number): RandomDraw<Item>`
Serves: CON-11, SYS-17, SYS-19, SYS-21
Uses: `drawRandomFraction`
Does: Draws one item where its chance is its weight divided by the total of all weights, and returns it with the next generator state. The Block Game keeps using this draw, and M3 does not change it.
Edge cases:

- Whole-number weights of 1 or more -> each item's share follows its weight
- One item with weight 1 -> that item is always drawn
- Same state, list, and weights -> the same item on the browser and the server

Errors:

- A weight that is not a whole number of 1 or more -> throws `RangeError` naming the weight
- Empty list -> throws `RangeError` instead of returning a missing value

### shuffleRandomItems

Signature: `shuffleRandomItems<Item>(randomState: RandomState, items: readonly Item[]): RandomDraw<Item[]>`
Serves: CON-10, SYS-41
Uses: `drawRandomFraction`
Does: Returns a new list holding every item once in a seeded order, so the Number Game can arrange its remaining digits and both the browser and the server produce the same board.
Edge cases:

- Several items -> a Fisher-Yates shuffle driven by the generator, with no item added, dropped, or repeated
- One item -> returns that item and the same generator state
- Empty list -> returns an empty list and the same generator state
- Same state and list -> the same order on the browser and the server

Errors:

- None -> the returned order is always a permutation of the given list

## OWNED DATA

None. The generator state belongs to each game's rule package and is stored inside that game state.

## UNIT TESTS

- seeded-random: turns a safe integer seed into a stable 32-bit state, accepts an in-range state, rejects an out-of-range or fractional state, and rejects a fractional or unsafe seed
- seeded-random: draws the same fraction and next state for the same starting state
- seeded-random: draws an item from a list with the same result for the same state and rejects an empty list
- seeded-random: draws weighted items by weight, rejects a weight below 1 or a fractional weight, and rejects an empty list
- seeded-random: `shuffleRandomItems` returns every item exactly once in a seeded order, leaves the input list unchanged, and returns the same order and next state for the same state and list
- seeded-random: `shuffleRandomItems` leaves an empty list and a one-item list in place with the same state

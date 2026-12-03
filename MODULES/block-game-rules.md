# Block Game Rules

Component: Block Game Rules in `ARCHITECTURE.md`

## MODULES

- `game-id`: Exports the single game ID used by the server registry and browser registry. Public.
- `game-state`: Defines the fixed board size, cell index, shape slots, and complete stored game state. Public.
- `shape-catalogue`: Defines each fixed shape's ID, cells, size, colour, and deal weights, and looks one up by ID. Public.
- `new-game`: Creates an empty board and the first fair hand from a seed. Public.
- `place-shape`: Applies one shape placement, clears full lines, scores it, and deals the next hand when the hand is used. Public.
- `move`: Defines the placement move and dispatches it to the placement rule. Public.
- `parse-game-state`: Checks an upgraded stored game state and returns it typed or throws. Public.
- `summary`: Builds and checks the score, standard category, and lines-cleared detail used for save slots and high scores. Public.
- `stored-format-upgrades`: Holds the append-only state and summary detail upgrade lists. Public.
- `game-over`: Reports whether any shape left in the hand still fits. Public.
- `index`: Re-exports the public game rules from `@local/block-game`. Public.
- `board-cell`: Defines a block colour and an empty cell. Private.
- `board`: Builds an empty board, maps rows and columns, and finds full rows and columns. Private.
- `shape-fit`: Checks shape bounds, filled cells, and whether a shape fits anywhere. Private.
- `place-and-clear`: Fills a shape and clears every full row and column. Private.
- `scoring`: Holds placement and line-clear points. Private.
- `deal-shapes`, `deal-weights`, and `fair-hand`: Choose a hand from the catalogue by weight, move the weights, and search for a hand that can be placed in full. Private.

## PUBLIC INTERFACE

### createGame

Signature: `createGame(options: NewGameOptions): GameState`
Serves: CON-3, CON-6, SYS-3, SYS-4, SYS-28
Uses: CON-11 (seeded random draws for the first hand)
Does: Creates an empty 10 by 10 board, a first fair hand of three shapes, score 0, streak 0, no lines cleared, no shapes placed, and the generator state that follows the hand.
Edge cases:

- Any seed -> returns the same board, hand, and generator state on the browser and the server
- Empty board -> all 100 cells are null
- First hand -> three known shape IDs in the three slots, each able to be placed in full in some order

Errors:

- None -> the seed is any integer

### applyPlacement

Signature: `applyPlacement(state: GameState, slotIndex: number, topRow: number, leftColumn: number): PlacementResult`
Serves: CON-3, CON-6, SYS-5, SYS-29
Uses: CON-11 (seeded random draws when the placement finishes a hand)
Does: Takes the shape from one slot, places the top-left of its bounding box at the given board row and column, fills its cells with its colour, clears every full row and column, scores the placement, empties the slot, and deals the next hand once all three slots are empty.
Edge cases:

- Shape fits -> fills only the shape's own cells, even when its bounding box covers filled cells
- Placement clears a row, a column, or both -> every cleared line empties together and its cells count once each
- Placement that clears no line -> the streak becomes 0
- Placement that clears at least one line -> the streak rises by 1 and the line points use the new streak
- Last shape of a hand placed -> all three slots refill with a new fair hand at once
- Score -> one point per placed block plus the line points for the cleared lines

Errors:

- No shape left in the hand fits anywhere -> returns `{ accepted: false, reason: 'game-over' }`
- Slot index is not 0, 1, or 2 -> returns `slot-out-of-range`
- Slot is already empty -> returns `slot-empty`
- Shape would leave the board -> returns `out-of-bounds`
- Shape would cover a filled cell -> returns `cell-occupied`
- None of the refusals change the state

### applyMove

Signature: `applyMove(state: GameState, move: BlockGameMove): MoveResult`
Serves: CON-3, CON-6, SYS-5, SYS-29
Uses: CON-11 (random draws when the placement finishes a hand)
Does: Applies the single placement move and returns the accepted state or the placement refusal reason.
Edge cases:

- `{ type: 'place-shape', slotIndex, topRow, leftColumn }` -> applies `applyPlacement`
- A refusal -> returns the same state unchanged to the caller

Errors:

- None -> every placement refusal is returned as `{ accepted: false, reason }`

### parseGameState

Signature: `parseGameState(value: unknown): GameState`
Serves: CON-6, SYS-4, SYS-8, SYS-28, SYS-29
Uses: CON-9 (`readStoredFields`, `findUnknownField`, `isWholeNumberAtLeast`), CON-11 (`isRandomState`)
Does: Checks that an upgraded stored value has exactly the Block Game fields, a 100-cell board, a valid hand, score, streak, line count, shapes placed, and generator state, and returns it typed.
Edge cases:

- Valid saved state -> returns the typed state without copying unrelated fields
- Unknown field -> fails at the field name
- Cell count other than 100, a cell that is not null or a known colour, or a full row or column -> fails with the first problem
- Hand that is not three shape IDs or nulls, all three slots empty, or empty slot count that does not match `shapesPlaced % 3` -> fails
- Negative or fractional score, streak, lines, or shapes placed, a streak longer than shapes placed, or a random state outside 0 to 4294967295 -> fails with the first problem

Errors:

- Any invalid stored value -> throws `InvalidGameStateError` naming the first problem

### summarizeGame

Signature: `summarizeGame(state: GameState): BlockGameSummary`
Serves: CON-6, CON-3, SYS-3, SYS-4, SYS-8, SYS-9, SYS-29
Uses: None
Does: Returns the score, the single `standard` category, and details containing the number of lines cleared.
Edge cases:

- Any valid state -> returns `{ score, category: 'standard', details: { linesCleared } }`

Errors:

- None

### parseSummaryDetails

Signature: `parseSummaryDetails(value: unknown): BlockGameSummaryDetails`
Serves: CON-6, SYS-8, SYS-9, SYS-30
Uses: CON-9 (`readStoredFields`, `findUnknownField`, `isWholeNumberAtLeast`)
Does: Checks stored result details and returns them typed, accepting exactly `linesCleared`.
Edge cases:

- `linesCleared` is a whole number of 0 or more -> returns the typed details
- Extra field -> fails naming it
- Missing, negative, fractional, or string value -> fails

Errors:

- Any invalid value -> throws `InvalidSummaryDetailsError` naming the first problem

### isGameOver

Signature: `isGameOver(state: Pick<GameState, 'cells' | 'slots'>): boolean`
Serves: CON-6, SYS-9, SYS-29
Uses: None
Does: Reports whether none of the shapes left in the hand fits anywhere on the board.
Edge cases:

- At least one shape in a filled slot fits somewhere -> returns `false`
- Empty slots are skipped -> only shapes still in the hand count
- Every remaining shape fits nowhere -> returns `true`

Errors:

- None

### getShape

Signature: `getShape(id: ShapeId): BlockShape`
Serves: CON-3, CON-6, SYS-4, SYS-29
Uses: None
Does: Returns the catalogue entry for a shape ID so the browser and server can read the same cells, size, colour, and weights.
Edge cases:

- Known shape ID -> returns its fixed orientation, cells, height, width, colour, and weights
- Unknown ID -> throws, because a caller must hold a validated shape ID

Errors:

- Unknown shape ID -> throws `RangeError` naming the ID

### GAME_STATE_UPGRADES and SUMMARY_DETAILS_UPGRADES

Signature: `GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[]` and `SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[]`
Serves: CON-6, SYS-8, SYS-30
Uses: CON-9 (`StoredFormatUpgrade`)
Does: Holds the append-only upgrade steps for stored game states and summary details, applied in order before the value is checked.
Edge cases:

- Both lists are currently empty -> format version 1 is the current version for both
- A future change appends one step and raises the current version, leaving shipped values readable

Errors:

- A future upgrade that receives a value it cannot convert -> throws, and the server reports the stored value as broken

### BLOCK_GAME_ID, BLOCK_GAME_CATEGORY, and BLOCK_GAME_CATEGORIES

Fields:

- `BLOCK_GAME_ID`: `'block-game'` - the game ID used in URLs and both registries
- `BLOCK_GAME_CATEGORY`: `'standard'` - the one category every Block Game result uses
- `BLOCK_GAME_CATEGORIES`: `readonly ['standard']` - category order for filtering and personal bests

### NewGameOptions

Fields:

- `seed`: `number` - any integer chosen by the caller so the rules contain no hidden randomness

### GameState, BoardGrid, ShapeSlots, and CellIndex

Fields:

- `GameState`: `cells: readonly BoardCell[]`, `slots: ShapeSlots`, `score: number`, `streak: number`, `linesCleared: number`, `shapesPlaced: number`, and `randomState: RandomState`
- `RandomState`: `number` - the whole number from 0 to 4294967295 that seeds the shared generator (CON-11)
- `BoardGrid`: `cells: readonly BoardCell[]` - 100 cells in reading order
- `ShapeSlots`: `readonly [ShapeId | null, ShapeId | null, ShapeId | null]`
- `CellIndex`: `number` - position in reading order starting at 0

### BlockGameMove, MoveResult, and PlacementResult

Fields:

- `BlockGameMove`: `{ type: 'place-shape'; slotIndex: number; topRow: number; leftColumn: number }`
- `MoveResult`: `{ accepted: true; state: GameState } | { accepted: false; reason: MoveRefusal }`
- `PlacementResult`: `{ accepted: true; state: GameState; placedCellIndexes: readonly CellIndex[]; clearedRows: readonly number[]; clearedColumns: readonly number[]; clearedCellIndexes: readonly CellIndex[]; pointsEarned: number } | { accepted: false; reason: PlacementRefusal }`
- `PlacementRefusal`: `'game-over' | 'slot-out-of-range' | 'slot-empty' | 'out-of-bounds' | 'cell-occupied'`
- `MoveRefusal`: `PlacementRefusal` - the same refusal reasons for the move dispatcher

### BlockGameSummary and BlockGameSummaryDetails

Fields:

- `BlockGameSummary`: `score: number`, `category: string`, and `details: BlockGameSummaryDetails`
- `BlockGameSummaryDetails`: `linesCleared: number`

### BlockShape, ShapeId, BoardCell, and ShapeColour

Fields:

- `BlockShape`: `id: ShapeId`, `cells: readonly ShapeCell[]`, `height: number`, `width: number`, `colour: ShapeColour`, `startingWeight: number`, and `lateWeight: number`
- `ShapeCell`: `{ rowOffset: number; columnOffset: number }`
- `ShapeId`: the literal string union of every `id` in `SHAPE_CATALOGUE`, such as `single` or `square-2`; a stored ID is never renamed or removed
- `BoardCell`: `ShapeColour | null` - the colour index of a filled cell or empty
- `ShapeColour`: `0 | 1 | 2 | 3 | 4 | 5 | 6 | 7`

## OWNED DATA

### Block Game state

```ts
export interface GameState {
  readonly cells: readonly (0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | null)[];
  readonly slots: readonly [ShapeId | null, ShapeId | null, ShapeId | null];
  readonly score: number;
  readonly streak: number;
  readonly linesCleared: number;
  readonly shapesPlaced: number;
  readonly randomState: RandomState;
}
```

Holds the whole Block Game save as plain JSON: the 10 by 10 board, the three shape slots, score, streak, cleared lines, shapes placed, and the seeded generator state (`SYS-3`, `SYS-4`, `SYS-5`, `SYS-29`).

### Shape catalogue

```ts
export const SHAPE_CATALOGUE: readonly BlockShape[];
export const SHAPE_IDS: readonly ShapeId[];
```

Holds every shape orientation the game can deal, with its fixed cells, size, colour, and start and late deal weights. An ID stored in a saved hand is never renamed or removed (`SYS-4`, `SYS-29`).

### Block Game result details

```ts
export type BlockGameSummaryDetails = {
  readonly linesCleared: number;
};
```

Holds the one fact shown beside a Block Game result and stored with its high score (`SYS-8`, `SYS-9`, `SYS-30`).

### Stored format versions

```ts
export const GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[];
export const SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[];
// Current version = list length + 1
```

Holds the append-only upgrade chain for saved states and result details, so an older record is upgraded before checking and a newer one is reported as broken (`SYS-8`, `SYS-30`).

## UNIT TESTS

- new-game: creates an empty 10 by 10 board, a first hand of three known shapes that can be placed in full, zero score, streak, lines, and shapes placed, and the generator state for the seed; the same seed gives the same hand
- parse-game-state: accepts a valid saved state with 100 cells, a three-shape hand, non-negative counters, a streak no longer than shapes placed, matching empty slots, and a valid random state
- parse-game-state: rejects an unknown field, a wrong cell count, a bad colour, a full line, an invalid hand, all-empty slots, mismatched empty slots, bad counters, and an invalid random state
- place-shape: places the first shape of a hand, fills only its own cells with its fixed colour, empties its slot, raises the score by one per placed block, and keeps the other two shapes
- place-shape: deals a new fair hand once the third shape is placed and refuses a slot index outside 0 to 2, an empty slot, a placement outside the board, a placement on a filled cell, and a placement after game over without changing the state
- move: applies a placement move through the placement rule and returns the accepted state or the refusal reason
- summary: returns score, the `standard` category, and `linesCleared`, and parseSummaryDetails accepts exact details while rejecting an extra field, a negative value, or a non-whole value
- shape-catalogue: returns a known shape with its fixed cells, size, colour, and weights and throws `RangeError` for an unknown ID
- game-over: returns false while any remaining shape fits and true when every remaining shape fits nowhere, skipping empty slots
- stored-format-upgrades: exposes empty upgrade lists so format version 1 is current for both saved states and result details

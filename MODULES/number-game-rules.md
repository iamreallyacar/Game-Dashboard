# Number Game Rules

Component: Number Game Rules in `ARCHITECTURE.md`

## MODULES

- `game-id`: Exports the single game ID used by the server registry and browser registry. Public.
- `game-state`: Defines the fixed board width, cell index, and the complete stored game state, including the one Reshuffle use. Public.
- `difficulty`: Defines the difficulty IDs, their Add Numbers, hint, and opening pair presets, and the difficulty check. Public.
- `new-game`: Creates a first stage from a difficulty and seed, with one Reshuffle use. Public.
- `match`: Applies a baseline match of two numbered cells and returns the new state or a refusal reason. Public.
- `move`: Defines every move, including Reshuffle, and dispatches it to its rule. Public.
- `reshuffle-arrangement`: Arranges the digits still on the board in reading order and puts the required pairs with line of sight in place. Private.
- `reshuffle`: Spends the one Reshuffle use and returns the rearranged state or a refusal. Public.
- `parse-game-state`: Checks an upgraded stored game state and returns it typed or throws. Public.
- `summary`: Builds and checks the score, category, and detail fields used for save slots and high scores. Public.
- `stored-format-upgrades`: Holds the append-only state and summary detail upgrade lists, including the state step that gives an older save its Reshuffle use. Public.
- `find-pair`: Finds valid pairs and exposes the stuck and game over checks used when a move ends a game or suggests an action. Public.
- `cell`: Defines a digit and an empty cell. Public.
- `board`: Reads rows and columns, counts numbers, pads the last row, and removes empty rows. Public.
- `pair`: Decides whether two digits pair. Private.
- `line-of-sight`: Checks row, column, diagonal, and reading-order paths without wrapping. Private.
- `scoring`: Holds match, empty-row, and stage-clear points. Private.
- `stage-clear`: Adds the stage bonus, advances the stage, and fills the next board while leaving Reshuffle as it was. Private.
- `stage-board`: Builds clearable starting boards with the right number of opening pairs. Private.
- `solution-plan`, `planned-pair-digits`, `added-numbers-candidate`, and `clear-search`: Support the starting board and Add Numbers searches. Private.
- `add-numbers`: Counts and places new digits after the last number, keeps every pair group even, and spends one use. Public.
- `hint`: Finds a pair with line of sight and spends one hint only when a pair exists. Public.
- `index`: Re-exports the public game rules from `@local/number-game`. Public.

## PUBLIC INTERFACE

### createGame

Signature: `createGame(options: NewGameOptions): GameState`
Serves: CON-2, CON-5, SYS-3, SYS-4, SYS-28
Uses: CON-10 (seeded random draws for the starting board)
Does: Creates stage 1 for the chosen difficulty from `options.seed`, with the preset's Add Numbers uses and hints, one Reshuffle use, an opening board of 10 wide rows, and the generator state that follows it.
Edge cases:

- Easy -> 8 Add Numbers uses, unlimited hints, 1 Reshuffle use, and a 5 to 6 open pair starting board
- Normal -> 5 Add Numbers uses, 3 hints, 1 Reshuffle use, and a 3 to 4 open pair starting board
- Hard -> 3 Add Numbers uses, no hints, 1 Reshuffle use, and a 1 to 2 open pair starting board
- Same seed and difficulty -> same board and generator state on the browser and the server

Errors:

- Difficulty is not a known ID -> the TypeScript type prevents the call; at the server boundary the options schema returns `invalid-options`

### applyMatch

Signature: `applyMatch(state: GameState, firstIndex: CellIndex, secondIndex: CellIndex): MatchResult`
Serves: CON-2, CON-5, SYS-5, SYS-11, SYS-12, SYS-15, SYS-29
Uses: CON-8 (stored field and whole-number checks through state parsing), CON-10 (draws for the next stage board when the board empties)
Does: Checks that two cells hold a pair with line of sight, clears them, removes rows that became fully empty, adds the pair and row points, and advances the stage when the board empties.
Edge cases:

- Valid pair in a row, column, diagonal, or across a reading-order edge -> clears both cells
- Clearing the last two numbers -> adds the stage bonus, advances the stage, fills the next board, restores the preset's Add Numbers uses and hints, and leaves Reshuffle as it was
- A fully empty row -> removed, and the rows below move up
- A partly filled row -> keeps every remaining number in its column

Errors:

- Non-integer or out-of-board index -> returns `{ accepted: false, reason: 'cell-out-of-range' }`
- Same cell selected twice -> returns `same-cell`
- Either cell is empty -> returns `empty-cell`
- Digits do not pair -> returns `not-a-pair`
- Another number blocks the path -> returns `no-line-of-sight`
- None of the refusals change the state

### applyAddNumbers

Signature: `applyAddNumbers(state: GameState): AddNumbersResult`
Serves: CON-2, CON-5, SYS-5, SYS-13, SYS-15, SYS-29
Uses: CON-10 (draws the digits to add)
Does: Spends one Add Numbers use and places new digits in reading order right after the last number on the board, using only digits still on the board, keeps every pair group even, and adds one more digit when that is needed to make the groups even.
Edge cases:

- Uses remain -> adds half the remaining numbers rounded up, at least 10, plus 1 when the count and the odd pair groups leave an odd number, and returns the new state with one fewer use
- The first digit when more digits are added than the count of odd pair groups -> pairs with the last number on the board, so the new run opens with a match
- The last row is partly filled -> pads it to 10 cells before adding the new digits
- A board with 20 numbers or fewer -> calls the result a small board, tries 8 draws, and keeps the one that can be cleared or that leaves the fewest numbers
- A board with more than 20 numbers -> builds one draw from the generator state
- No uses remain -> returns `{ accepted: false, reason: 'no-uses-left' }` without changing the state

Errors:

- The board has no numbers -> throws `Error`, because a cleared board must advance the stage instead

### applyReshuffle

Signature: `applyReshuffle(state: GameState): ReshuffleResult`
Serves: CON-2, CON-5, SYS-5, SYS-15, SYS-29, SYS-41
Uses: CON-10 (`shuffleRandomItems` for the Reshuffle arrangement)
Does: Spends the one Reshuffle use and rearranges the digits still on the board in reading order from row 1 column 1, with no empty cells between them, while keeping every digit count, the score, the stage, and the pair rules unchanged.
Edge cases:

- One use remains and the board holds numbers -> returns the rearranged state with `reshuffleLeft: 0`, and at least the smaller of 3 and the largest number of non-overlapping pairs the digits can form has line of sight
- 16 numbers remain -> fills row 1 columns 1 to 10 and row 2 columns 1 to 6, then pads the last row to 10 cells
- 4 numbers remain -> fills row 1 columns 1 to 4; 2 numbers remain -> fills row 1 columns 1 and 2
- The remaining digits can form no pair -> keeps every digit and requires no pair, so the board still holds the same numbers
- A pair already has line of sight -> rearranges the numbers and clears no pair, because Reshuffle is not a match
- Same state and generator state -> the same rearranged board and next generator state on the browser and the server
- No use remains -> returns `{ accepted: false, reason: 'no-uses-left' }` without changing the state

Errors:

- The board has no numbers -> throws `Error`, because a cleared board must advance the stage instead

### applyHint

Signature: `applyHint(state: GameState): HintResult`
Serves: CON-2, CON-5, SYS-14, SYS-29
Uses: None
Does: Finds the first pair with line of sight in reading order and returns it with one hint spent only when that pair exists.
Edge cases:

- Hints remain -> returns the highlighted pair and one fewer hint
- Easy with unlimited hints -> returns the pair and keeps `unlimited`
- No hints remain -> returns `{ accepted: false, reason: 'no-hints-left' }` without changing the state
- No pair exists -> returns `{ accepted: false, reason: 'no-pair-available' }` and spends no hint

Errors:

- None -> every refusal is returned as `{ accepted: false, reason }`

### isStuck

Signature: `isStuck(state: GameState): boolean`
Serves: CON-2, SYS-15, SYS-41
Uses: None
Does: Reports whether no pair has line of sight while Add Numbers or Reshuffle still has a use, so the play screen can name the remaining action.
Edge cases:

- A pair exists -> returns `false`
- No pair exists but Add Numbers or Reshuffle still has a use -> returns `true`
- No pair exists and both actions are used up -> returns `false`, because `isGameOver` is true instead

Errors:

- None

### BOARD_WIDTH, rowOf, and columnOf

Signature: `BOARD_WIDTH = 10`, `rowOf(index: CellIndex, width: number): number`, and `columnOf(index: CellIndex, width: number): number`
Serves: CON-2, SYS-10
Uses: None
Does: Names the fixed board width and converts a reading-order cell index into its zero-based row or column for drawing and effect placement.
Edge cases:

- First cell of the board (`index 0`) -> row 0 and column 0
- Last cell of a complete row (`index 9` with width 10) -> row 0 and column 9
- First cell of the second row (`index 10` with width 10) -> row 1 and column 0

Errors:

- None

### applyMove

Signature: `applyMove(state: GameState, move: NumberGameMove): MoveResult`
Serves: CON-2, CON-5, SYS-5, SYS-29, SYS-41
Uses: CON-10 (random draws for Add Numbers and Reshuffle moves when those variants are used)
Does: Applies one move variant with its own rule and returns the accepted state or the rule's refusal reason.
Edge cases:

- `{ type: 'match', firstIndex, secondIndex }` -> applies `applyMatch`
- `{ type: 'add-numbers' }` -> applies the Add Numbers rule
- `{ type: 'hint' }` -> applies the hint rule
- `{ type: 'reshuffle' }` -> applies the Reshuffle rule
- A refusal -> returns the same state unchanged to the caller

Errors:

- None -> every rule refusal is returned as `{ accepted: false, reason }`

### parseGameState

Signature: `parseGameState(value: unknown): GameState`
Serves: CON-5, SYS-4, SYS-8, SYS-28, SYS-29, SYS-41
Uses: CON-8 (`readStoredFields`, `findUnknownField`, `isWholeNumberAtLeast`), CON-10 (`isRandomState`)
Does: Checks that an upgraded stored value has exactly the Number Game fields, a valid board, score, stage, difficulty, remaining Add Numbers uses, hints, the one Reshuffle use, and generator state, and returns it typed.
Edge cases:

- Valid saved state -> returns the typed state without copying unrelated fields
- Unknown field -> fails at the field name
- Cells that are not digits or null, a length that is not whole rows of 10, or a fully empty row -> fails with the first problem
- Negative or fractional score, stage below 1, wrong difficulty, uses above the preset, hints above the preset or not `unlimited` on Easy, or a random state that is not a whole number from 0 to 4294967295 -> fails with the first problem
- `reshuffleLeft` below 0, above 1, fractional, or missing -> fails naming `reshuffleLeft`

Errors:

- Any invalid stored value -> throws `InvalidGameStateError` naming the first problem

### summarizeGame

Signature: `summarizeGame(state: GameState): NumberGameSummary`
Serves: CON-5, CON-2, SYS-3, SYS-4, SYS-8, SYS-9, SYS-29
Uses: None
Does: Returns the score, the difficulty as the category, and details containing the stage and difficulty.
Edge cases:

- Any valid state -> returns `{ score, category: difficulty, details: { stage, difficulty } }`

Errors:

- None

### parseSummaryDetails

Signature: `parseSummaryDetails(value: unknown): NumberGameSummaryDetails`
Serves: CON-5, SYS-8, SYS-9, SYS-30
Uses: CON-8 (`readStoredFields`, `findUnknownField`, `isWholeNumberAtLeast`)
Does: Checks stored result details and returns them typed, accepting exactly `stage` and `difficulty`.
Edge cases:

- `stage` is a whole number of 1 or more and `difficulty` is `easy`, `normal`, or `hard` -> returns the typed details
- Extra field -> fails naming it
- `stage` below 1, fractional, or a string -> fails
- Unknown difficulty -> fails

Errors:

- Any invalid value -> throws `InvalidSummaryDetailsError` naming the first problem

### isGameOver

Signature: `isGameOver(state: GameState): boolean`
Serves: CON-5, SYS-9, SYS-15, SYS-29, SYS-41
Uses: None
Does: Reports whether no pair has line of sight and both Add Numbers and Reshuffle are used up.
Edge cases:

- A valid pair exists -> returns `false`
- No pair exists but Add Numbers or Reshuffle still has a use -> returns `false`
- No pair exists and both actions are used up -> returns `true`

Errors:

- None

### GAME_STATE_UPGRADES and SUMMARY_DETAILS_UPGRADES

Signature: `GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[]` and `SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[]`
Serves: CON-5, SYS-8, SYS-30, SYS-41
Uses: CON-8 (`StoredFormatUpgrade`, `readStoredFields`)
Does: Holds the append-only upgrade steps for stored game states and summary details, applied in order before the value is checked. The state list gains a step that gives a save written before Reshuffle existed one Reshuffle use.
Edge cases:

- Version 1 value with width 10 -> removes the stored width, adds `reshuffleLeft: 1`, and yields the current shape
- Version 2 value without a Reshuffle use -> adds `reshuffleLeft: 1` and keeps its board, score, stage, Add Numbers uses, and hints unchanged
- Version 1 value with another width -> cannot be upgraded, so the value is reported as broken
- Value with no stored width -> cannot be upgraded when the width field is required by that step
- Summary details -> keep the existing width-only upgrade chain, because no Reshuffle fact is stored with a result

Errors:

- An upgrade that receives a non-object or an unsupported width -> throws, and the server reports the stored value as broken

### NUMBER_GAME_ID

Signature: `NUMBER_GAME_ID = 'number-game'`
Serves: CON-2, CON-5, SYS-3, SYS-9
Uses: None
Does: Names the game in its URL, server registry entry, and browser registry entry.
Edge cases:

- Used by the server registry, browser registry, and every game URL -> all three use the same `number-game` string

Errors:

- None

### DIFFICULTY_IDS, DIFFICULTY_PRESETS, DifficultyId, and HintAllowance

Fields:

- `DIFFICULTY_IDS`: `readonly ['easy', 'normal', 'hard']` - category order and options
- `DIFFICULTY_PRESETS`: per difficulty `addNumbersUsesPerStage`, `hintsPerStage`, `startingOpenPairsRange`, and `startingBoardChainChance`
- `DifficultyId`: `'easy' | 'normal' | 'hard'`
- `HintAllowance`: `number | 'unlimited'`

### Cell and Digit

Fields:

- `Digit`: `1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9`
- `Cell`: `Digit | null` - a numbered cell or an empty cell

### GameState and CellIndex

Fields:

- `GameState`: `cells: readonly Cell[]`, `score: number`, `stage: number`, `difficulty: DifficultyId`, `addNumbersLeft: number`, `hintsLeft: HintAllowance`, `reshuffleLeft: number` (0 or 1), and `randomState: RandomState`
- `CellIndex`: `number` - position in reading order starting at 0

### NumberGameMove, MoveResult, and MatchResult

Fields:

- `NumberGameMove`: `{ type: 'match'; firstIndex: CellIndex; secondIndex: CellIndex } | { type: 'add-numbers' } | { type: 'hint' } | { type: 'reshuffle' }`
- `MoveResult`: `{ accepted: true; state: GameState } | { accepted: false; reason: MoveRefusal }`
- `MatchResult`: `{ accepted: true; state: GameState; removedRowCount: number; stageCleared: boolean } | { accepted: false; reason: MatchRefusal }`
- `MatchRefusal`: `'cell-out-of-range' | 'same-cell' | 'empty-cell' | 'not-a-pair' | 'no-line-of-sight'`
- `MoveRefusal`: `MatchRefusal | 'no-uses-left' | 'no-hints-left' | 'no-pair-available'`

### NewGameOptions

Fields:

- `difficulty`: `DifficultyId` - the chosen preset
- `seed`: `number` - the caller's seed, turned into the first generator state

### CellPair, AddNumbersResult, ReshuffleResult, and HintResult

Fields:

- `CellPair`: `firstIndex: CellIndex` and `secondIndex: CellIndex` - one visible pair in reading order
- `AddNumbersResult`: `{ accepted: true; state: GameState; addedCount: number } | { accepted: false; reason: 'no-uses-left' }`
- `ReshuffleResult`: `{ accepted: true; state: GameState } | { accepted: false; reason: 'no-uses-left' }`
- `HintResult`: `{ accepted: true; state: GameState; pair: CellPair } | { accepted: false; reason: 'no-hints-left' | 'no-pair-available' }`

### NumberGameSummary and NumberGameSummaryDetails

Fields:

- `NumberGameSummary`: `score: number`, `category: DifficultyId`, and `details: NumberGameSummaryDetails`
- `NumberGameSummaryDetails`: `stage: number` and `difficulty: DifficultyId`

## OWNED DATA

### Number Game state

```ts
export interface GameState {
  readonly cells: readonly (1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | null)[];
  readonly score: number;
  readonly stage: number;
  readonly difficulty: 'easy' | 'normal' | 'hard';
  readonly addNumbersLeft: number;
  readonly hintsLeft: number | 'unlimited';
  readonly reshuffleLeft: number;
  readonly randomState: number;
}
```

Holds the whole Number Game save as plain JSON: the 10-wide board, score, stage, difficulty, remaining Add Numbers uses, hints, the one Reshuffle use for the round, and the seeded generator state (`SYS-3`, `SYS-4`, `SYS-5`, `SYS-29`, `SYS-41`).

### Number Game result details

```ts
export type NumberGameSummaryDetails = {
  readonly stage: number;
  readonly difficulty: 'easy' | 'normal' | 'hard';
};
```

Holds the two facts shown beside a Number Game result and stored with its high score (`SYS-8`, `SYS-9`, `SYS-30`).

### Stored format versions

```ts
export const GAME_STATE_UPGRADES: readonly StoredFormatUpgrade[];
export const SUMMARY_DETAILS_UPGRADES: readonly StoredFormatUpgrade[];
// Current version = list length + 1
```

Holds the append-only upgrade chain for saved states and result details, so an older record is upgraded before checking and a newer one is reported as broken (`SYS-8`, `SYS-30`).

## UNIT TESTS

- new-game: creates stage 1 with a 10-wide board, the preset's Add Numbers uses and hints, 1 Reshuffle use, difficulty, score 0, and the generator state for the seed; the same seed gives the same board
- parse-game-state: accepts a valid saved state with digits, empty cells, whole-row length, known difficulty, allowed uses and hints, a Reshuffle use of 0 or 1, and a valid random state
- parse-game-state: rejects an unknown field, a non-digit cell, a length that is not whole rows of 10, an empty row, bad score or stage, wrong difficulty, too many uses or hints, a missing or out-of-range Reshuffle use, and an invalid random state
- match: clears a valid pair in a row, column, diagonal, and reading-order edge with line of sight
- match: refuses an out-of-range index, same cell, empty cell, non-pair, and blocked path without changing the state, and removes a fully empty row while leaving a partly filled row in place
- move: dispatches match, add-numbers, hint, and reshuffle moves to their rules and returns the accepted state or refusal reason
- summary: returns score, difficulty as the category, and stage and difficulty details, and parseSummaryDetails accepts exact details while rejecting a bad stage, unknown difficulty, and extra field
- stored-format-upgrades: upgrades a version 1 state with width 10 through both state steps, upgrades a version 2 state to 1 Reshuffle use while keeping its board, score, stage, Add Numbers uses, and hints, upgrades result details with width 10, and reports another width or a non-object as broken
- find-pair: returns false while a pair exists, true when no pair exists and Add Numbers or Reshuffle remains, and false when both actions are spent because the game is over
- board: reads rows and columns from a reading-order index, counts the numbers on the board, lists the digits still present, pads a part row, and removes only fully empty rows
- pair: pairs equal digits and digits that add up to 10, lists partners, and finds the pair groups with an odd count
- line-of-sight: finds pairs across a row, a column, a diagonal, and the reading-order edge, stops at the board edge, and refuses when another number blocks the path
- scoring: awards 10 for a pair, 50 for each removed empty row, and 500 multiplied by the cleared stage for a stage clear
- add-numbers: spends one use, adds the counted number of digits after the last number using only digits still on the board, pads the last row, leaves every pair group even, and is deterministic for the same seed
- add-numbers: adds at least 10 digits, adds half the remaining numbers rounded up when that is more, and adds one more digit when an odd pair group needs it
- add-numbers: makes the first added digit pair with the last number on the board when the added count is larger than the count of odd pair groups
- add-numbers: leaves at least one pair with line of sight after the press on a stuck board, and refuses with `no-uses-left` without changing the board or throws when the board has no numbers
- hint: returns a visible pair with one hint spent, keeps unlimited hints on Easy, refuses with no hints or no pair without spending a hint
- stage-clear: adds 500 times the cleared stage, advances the stage, fills a new clearable board, resets the preset's Add Numbers uses and hints, leaves Reshuffle as it was, and throws while numbers remain
- stage-board: starts a clearable board with the difficulty's opening pair count and gives the same board and generator state for the same seed
- find-pair: returns the first visible pair in reading order, lists every visible pair, and distinguishes stuck from game over
- reshuffle-arrangement: keeps every digit count, fills the board in reading order from row 1 column 1 with no empty cells between numbers, and pads the last row to 10 cells
- reshuffle-arrangement: gives the 16-number example rows 1 and 2, the 4-number and 2-number examples their reading-order cells, and at least the required pairs with line of sight
- reshuffle-arrangement: places at least the smaller of 3 and the largest number of non-overlapping pairs into line of sight, and requires no pair when the remaining digits cannot pair
- reshuffle-arrangement: returns the same board and next generator state for the same starting state and seed
- reshuffle: spends the one use, keeps the digit counts, score, stage, and pair rules, clears no pair, and returns the arranged board
- reshuffle: refuses with `no-uses-left` without changing the state and throws when the board has no numbers
